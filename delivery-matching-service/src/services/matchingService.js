const redis = require('../config/redis');
const {
  searchRadiusKm, deliveryEventsTopic, retryDelaySeconds, maxRetryAttempts, maxOffers, riderSharePercent, recentCancelMinutes, enforceRiderProximity, proximityRadiusMeters
} = require('../config/env');
const locationService = require('./locationService');
const retryQueue = require('./retryQueue');
const offerStore = require('./offerStore');
const deliveryRepository = require('../repositories/deliveryRepository');
const { getRestaurantLocation } = require('../clients/restaurantClient');
const { publish } = require('../kafka/producer');
const { ConflictError, ForbiddenError, ValidationError } = require('../errors/AppError');
const { changeOrderStatus, getRoute } = require('../clients/orderClient');
const { distanceMeters } = require('../utils/geo');

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ASSIGNMENT_TTL_SECONDS = 24 * 60 * 60;
const assignmentKey = (orderId) => `delivery:assignment:${orderId}`;
const cancelledKey = (orderId) => `delivery:cancelled:${orderId}`;

function publishEvent(eventType, orderId, extra = {}) {
  publish(deliveryEventsTopic, orderId, {
    eventType,
    orderId,
    occurredAt: new Date().toISOString(),
    ...extra,
  });
}

async function recordHistory(orderId, action) {
  try {
    await action();
  } catch (err) {
    console.error(`History update failed for order ${orderId}:`, err.message);
  }
}

function recordOutcome(orderId, partnerId, outcome, offer) {
  return recordHistory(orderId, () => deliveryRepository.recordOutcome({
    orderId,
    partnerId,
    outcome,
    restaurantName: offer.restaurantName,
    distanceKm: offer.distanceKm,
  }));
}

async function giveUp(orderId, attempts) {
  await retryQueue.remove(orderId);
  await offerStore.clear(orderId);
  publishEvent('NO_PARTNER_FOUND', orderId, { attempts });
  console.warn(`Giving up on order ${orderId} after ${attempts} attempts`);
}

async function scheduleRetryOrGiveUp(orderId, restaurantId, isRetry) {
  const attempts = await retryQueue.incrementAttempts(orderId);
  if (!isRetry) publishEvent('NO_PARTNER_AVAILABLE', orderId, { reason: 'NONE_NEARBY' });

  if (attempts >= maxRetryAttempts) {
    await giveUp(orderId, attempts);
  } else {
    await retryQueue.schedule(orderId, restaurantId, retryDelaySeconds);
  }
}

async function matchOrder(event, options = {}) {
  try {
    await findRider(event, options);
  } catch (err) {
    console.error(`Matching failed for order ${event.orderId}: ${err.message}`);
    await scheduleRetryOrGiveUp(event.orderId, event.restaurantId, Boolean(options.isRetry));
  }
}

async function findRider({ orderId, restaurantId }, { isRetry = false } = {}) {
  if (await redis.exists(cancelledKey(orderId))) {
    await retryQueue.remove(orderId);
    console.log(`Order ${orderId} is cancelled, not matching`);
    return;
  }

  if (await redis.exists(assignmentKey(orderId))) {
    console.log(`Order ${orderId} already assigned, skipping`);
    return;
  }

  if (await offerStore.hasOffer(orderId)) {
    console.log(`Order ${orderId} already has an offer in flight, skipping`);
    return;
  }

  const tried = await offerStore.triedPartners(orderId);
  if (tried.length >= maxOffers) {
    await giveUp(orderId, tried.length);
    return;
  }

  const { latitude, longitude, name } = await getRestaurantLocation(restaurantId);
  if (latitude == null || longitude == null) {
    console.warn(`Restaurant ${restaurantId} has no coordinates`);
    publishEvent('NO_PARTNER_AVAILABLE', orderId, { reason: 'RESTAURANT_HAS_NO_LOCATION' });
    return;
  }

  const candidates = await locationService.findNearest(latitude, longitude, searchRadiusKm, maxOffers + 1);
  const untried = candidates.filter((c) => !tried.includes(c.partnerId));
  console.log(`Order ${orderId}: ${untried.length} untried candidate(s) within ${searchRadiusKm} km`);

  for (const { partnerId, distanceKm } of untried) {
    if (!(await locationService.claimPartner(partnerId, orderId))) continue;

    const created = await offerStore.createOffer(orderId, partnerId, distanceKm, restaurantId, name, latitude, longitude);

    if (!created) {
      await locationService.releasePartner(partnerId, orderId);
      return;
    }
    console.log(`Order ${orderId} offered to partner ${partnerId} (${distanceKm} km)${isRetry ? ' [retry]' : ''}`);
    return;
  }

  console.warn(`No untried partner available for order ${orderId}${isRetry ? ' (retry)' : ''}`);
  await scheduleRetryOrGiveUp(orderId, restaurantId, isRetry);
}

async function getCurrentOffer(partnerId) {
  const orderId = await locationService.getBusyOrder(partnerId);
  if (!orderId) return null;
  const offer = await offerStore.getOffer(orderId);
  if (!offer || offer.partnerId !== partnerId) return null;
  return {
    orderId,
    distanceKm: offer.distanceKm,
    secondsLeft: Math.max(0, Math.round((offer.expiresAt - Date.now()) / 1000)),
    restaurantName: offer.restaurantName,
    restaurantLatitude: offer.restaurantLatitude,
    restaurantLongitude: offer.restaurantLongitude,
  };
}

async function acceptOffer(orderId, partnerId) {
  const offer = await offerStore.takeOffer(orderId, partnerId);
  if (!offer) throw new ConflictError('Offer expired, was declined, or is not yours');

  await redis.set(assignmentKey(orderId), partnerId, 'EX', ASSIGNMENT_TTL_SECONDS);

  if (await redis.exists(cancelledKey(orderId))) {
    await releaseForOrder(orderId, 'cancelled');
    return;
  }

  await retryQueue.remove(orderId);
  await offerStore.clear(orderId);
  await recordHistory(orderId, () => deliveryRepository.createAssigned({
    orderId,
    partnerId,
    restaurantId: offer.restaurantId,
    restaurantName: offer.restaurantName,
    pickupDistanceKm: offer.distanceKm,
  }));
  await recordOutcome(orderId, partnerId, 'ACCEPTED', offer);
  publishEvent('DELIVERY_ASSIGNED', orderId, { partnerId, distanceKm: offer.distanceKm });
  console.log(`Order ${orderId} -> partner ${partnerId} (offer accepted)`);
}

async function declineOffer(orderId, partnerId) {
  const offer = await offerStore.takeOffer(orderId, partnerId);
  if (!offer) throw new ConflictError('Offer expired, was already handled, or is not yours');

  await recordOutcome(orderId, partnerId, 'DECLINED', offer);

  await locationService.releasePartner(partnerId, orderId);
  console.log(`Partner ${partnerId} declined order ${orderId}`);

  matchOrder({ orderId, restaurantId: offer.restaurantId }, { isRetry: true })
    .catch((err) => console.error(`Re-match after decline failed for ${orderId}:`, err.message));
}

async function expireOffer(orderId) {
  const offer = await offerStore.takeOffer(orderId);
  if (!offer) return; 
  await recordOutcome(orderId, offer.partnerId, 'TIMED_OUT', offer);

  await locationService.releasePartner(offer.partnerId, orderId);
  console.log(`Offer for order ${orderId} to partner ${offer.partnerId} timed out`);
  await matchOrder({ orderId, restaurantId: offer.restaurantId }, { isRetry: true });
}


async function assertAssignedTo(orderId, partnerId) {
  if ((await redis.get(assignmentKey(orderId))) === partnerId) return;

  if (!UUID_PATTERN.test(orderId)) throw new ValidationError('Invalid order id');
  if (!(await deliveryRepository.isActiveFor(orderId, partnerId))) {
    throw new ForbiddenError('This is not your delivery');
  }
  await redis.set(assignmentKey(orderId), partnerId, 'EX', ASSIGNMENT_TTL_SECONDS); 
}

const STOPS = {
  restaurant: { latitude: 'restaurantLatitude', longitude: 'restaurantLongitude', label: 'restaurant' },
  customer: { latitude: 'deliveryLatitude', longitude: 'deliveryLongitude', label: 'delivery address' },
};

async function assertNear(orderId, partnerId, authHeader, stopName) {
  if (!enforceRiderProximity) return;

  const position = await locationService.getLastPosition(partnerId);
  if (!position) {
    throw new ConflictError('We do not have your current location. Keep this page open so it can report where you are.');
  }

  const stop = STOPS[stopName];
  const route = await getRoute(orderId, authHeader);
  const target = { lat: route[stop.latitude], lng: route[stop.longitude] };
  if (target.lat == null || target.lng == null) return; // an order from before delivery points were stored

  const meters = Math.round(distanceMeters(position, target));
  if (meters > proximityRadiusMeters) {
    throw new ConflictError(`You are about ${meters} m from the ${stop.label}. Move within ${proximityRadiusMeters} m first.`);
  }
}

async function pickUp(orderId, partnerId, authHeader) {
  await assertAssignedTo(orderId, partnerId);
  await assertNear(orderId, partnerId, authHeader, 'restaurant');
  await changeOrderStatus(orderId, 'pickup', authHeader);
  await recordHistory(orderId, () => deliveryRepository.markPickedUp(orderId));
  console.log(`Order ${orderId} picked up by partner ${partnerId}`);
}

async function deliver(orderId, partnerId, authHeader) {
  await assertAssignedTo(orderId, partnerId);
  await assertNear(orderId, partnerId, authHeader, 'customer');
  const order = await changeOrderStatus(orderId, 'deliver', authHeader);

  const deliveryFee = Number(order.deliveryFee);
  const earning = Math.round(deliveryFee * riderSharePercent) / 100;
  await recordHistory(orderId, () => deliveryRepository.markDelivered(orderId, { deliveryFee, earning }));
  await releaseForOrder(orderId, 'delivered'); 
  console.log(`Order ${orderId} delivered by partner ${partnerId} (fee ${deliveryFee}, earning ${earning})`);
  return { deliveryFee, earning };
}

async function getCurrentDelivery(partnerId) {
  const row = await deliveryRepository.findCurrentForPartner(partnerId, recentCancelMinutes);
  if (!row) return null;
  return {
    orderId: row.order_id,
    restaurantName: row.restaurant_name,
    status: row.status,
    orderStatus: row.order_status,
    pickupDistanceKm: row.pickup_distance_km === null ? null : Number(row.pickup_distance_km),
    assignedAt: row.assigned_at,
    pickedUpAt: row.picked_up_at,
    cancelledAt: row.cancelled_at,
  };
}

async function releaseForOrder(orderId, reason) {
  const partnerId = await redis.get(assignmentKey(orderId));
  if (!partnerId) return;

  const released = await locationService.releasePartner(partnerId, orderId);
  console.log(
    released
      ? `Partner ${partnerId} released (order ${orderId} ${reason})`
      : `Partner ${partnerId} not released: no longer busy with order ${orderId}`
  );
}

async function handleStatusChange({ orderId, status }) {
  if (status === 'PREPARING' || status === 'READY_FOR_PICKUP') {
    await recordHistory(orderId, () => deliveryRepository.advanceOrderStatus(orderId, status));
  }
  if (status === 'OUT_FOR_DELIVERY') {
    await recordHistory(orderId, () => deliveryRepository.markPickedUp(orderId));
  }
  if (status === 'DELIVERED') {
    await recordHistory(orderId, () => deliveryRepository.markDelivered(orderId));
    await releaseForOrder(orderId, 'delivered');
  }
}

async function handleCancellation({ orderId }) {
  await redis.set(cancelledKey(orderId), '1', 'EX', ASSIGNMENT_TTL_SECONDS);
  await retryQueue.remove(orderId);
  await recordHistory(orderId, () => deliveryRepository.markCancelled(orderId));

  const offer = await offerStore.takeOffer(orderId);
  if (offer) await locationService.releasePartner(offer.partnerId, orderId);
  await offerStore.clear(orderId);

  console.log(`Order ${orderId} cancelled: removed from retry queue and offers`);
  await releaseForOrder(orderId, 'cancelled');
}

module.exports = {
  matchOrder, handleStatusChange, handleCancellation,
  getCurrentOffer, acceptOffer, declineOffer, expireOffer,
  pickUp, deliver, getCurrentDelivery
};