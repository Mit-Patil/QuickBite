import { useState, useMemo } from 'react';
import usePolling from '../../hooks/usePolling';
import useRequestGuard from '../../hooks/useRequestGuard';
import useTripSimulator from '../../hooks/useTripSimulator';
import useLiveLocation from '../../hooks/useLiveLocation';
import usePersistentState from '../../hooks/usePersistentState';
import { useAuth } from '../../auth/AuthContext';
import {
  reportLocation, goOffline, getCurrentOffer, acceptOffer, declineOffer, getCurrentDelivery, runDeliveryAction,
} from '../../api/deliveryService';
import { partnerActions, partnerStatusText } from '../../utils/orderStatus';
import { shortOrderId } from '../../utils/format';
import { MAP_CONFIG } from '../../config/map';
import Button from '../../components/Button';
import Badge from '../../components/Badge';
import Input from '../../components/Input';
import Notice from '../../components/Notice';
import Panel from '../../components/Panel';
import Tabs from '../../components/Tabs';
import ErrorMessage from '../../components/ErrorMessage';
import styles from './DeliveryHome.module.css';
import useDeliveryPlaces from '../../hooks/useDeliveryPlaces';
import RiderMap from '../../components/RiderMap';

const IDLE_LOCATION_MS = 10000;
const ACTIVE_LOCATION_MS = 4000;
const OFFER_MS = 3000;
const DELIVERY_MS = 5000;

const DEFAULT_COORDS = { lat: '21.14012', lng: '72.87820' };
const MODES = [
  { key: 'DEMO', label: 'Demo trip' },
  { key: 'GPS', label: 'Live GPS' },
];
// manual coordinates are a developer tool, they only show in `npm run dev`
const SHOW_COORD_INPUTS = import.meta.env.DEV;

const toNumber = (value) => (String(value).trim() === '' ? NaN : Number(value));

function gpsMessage(gps, online) {
  if (!online) return { tone: '', text: 'Go online to start sharing your live location.' };
  switch (gps.status) {
    case 'active':
      return { tone: styles.gpsActive, text: `Sharing live location · accuracy ±${gps.accuracy} m` };
    case 'weak':
      return { tone: styles.gpsWarn, text: `GPS signal too weak (±${gps.accuracy} m). Move outdoors, use a phone, or switch to Demo trip.` };
    case 'denied':
      return { tone: styles.gpsError, text: 'Location permission was denied. Allow location for this site in your browser settings.' };
    case 'unsupported':
      return { tone: styles.gpsError, text: 'This browser cannot share location.' };
    case 'error':
      return { tone: styles.gpsError, text: gps.message || 'Could not read your location.' };
    default:
      return { tone: '', text: 'Waiting for a GPS fix…' };
  }
}

function DeliveryHome() {
  const { user } = useAuth();
  const keyFor = (name) => `qb.rider.${user?.email ?? 'unknown'}.${name}`;

  const [online, setOnline] = usePersistentState(keyFor('online'), false);
  const [mode, setMode] = usePersistentState(keyFor('mode'), 'DEMO');
  const [coords, setCoords] = usePersistentState(keyFor('coords'), DEFAULT_COORDS);
  const [available, setAvailable] = useState(null);
  const [offer, setOffer] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  const [delivery, setDelivery] = useState(null);
  const [dismissedId, setDismissedId] = useState(null);
  const [acting, setActing] = useState(false);
  const [error, setError] = useState('');
  const offerGuard = useRequestGuard();
  const deliveryGuard = useRequestGuard();
  const simulator = useTripSimulator({ delivery, coords, setCoords });

  const demo = mode === 'DEMO';
  const hasActiveDelivery = Boolean(delivery) && delivery.status !== 'CANCELLED';
  const showDelivery = Boolean(delivery)
    && !(delivery.status === 'CANCELLED' && delivery.orderId === dismissedId);

  const places = useDeliveryPlaces(hasActiveDelivery ? delivery.orderId : null);
  const toRestaurant = delivery?.orderStatus !== 'OUT_FOR_DELIVERY';

  // a stable object, so the map is not redrawn when nothing moved
  const riderPosition = useMemo(() => {
    const lat = toNumber(coords.lat);
    const lng = toNumber(coords.lng);
    return Number.isNaN(lat) || Number.isNaN(lng) ? null : { lat, lng };
  }, [coords.lat, coords.lng]);  

  const pickupPoint = useMemo(
    () => (offer?.restaurantLatitude == null || offer?.restaurantLongitude == null
      ? null
      : { lat: offer.restaurantLatitude, lng: offer.restaurantLongitude }),
    [offer?.restaurantLatitude, offer?.restaurantLongitude],
  );

  const gps = useLiveLocation({
    enabled: online && !demo,
    maxAccuracy: MAP_CONFIG.maxUsableAccuracyMeters,
    onPosition: ({ lat, lng }) => setCoords({ lat: lat.toFixed(6), lng: lng.toFixed(6) }),
  });
  // in GPS mode nothing is sent until a usable fix has arrived, so a stale position is never reported
  const reporting = online && (demo || gps.status === 'active');

  async function sendLocation() {
    const lat = toNumber(coords.lat);
    const lng = toNumber(coords.lng);
    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      setError('Enter a valid latitude and longitude');
      return;
    }
    try {
      const response = await reportLocation(lat, lng);
      setAvailable(response.data.available);
    } catch (err) {
      setError(err.message);
    }
  }

  async function refreshOffer() {
    const token = offerGuard.start();
    try {
      const response = await getCurrentOffer();
      if (!offerGuard.isCurrent(token)) return;
      const data = response.data;
      if (!data) {
        setOffer(null);
        return;
      }
      setOffer((prev) =>
        prev && prev.orderId === data.orderId
          ? prev
          : {
            orderId: data.orderId,
            distanceKm: data.distanceKm,
            endsAt: Date.now() + data.secondsLeft * 1000,
            totalSeconds: data.secondsLeft,
            restaurantName: data.restaurantName ?? null,
            restaurantLatitude: data.restaurantLatitude ?? null,
            restaurantLongitude: data.restaurantLongitude ?? null,
          }
      );
    } catch (err) {
      if (offerGuard.isCurrent(token)) setError(err.message);
    }
  }

  async function refreshDelivery() {
    const token = deliveryGuard.start();
    try {
      const response = await getCurrentDelivery();
      if (!deliveryGuard.isCurrent(token)) return;
      setDelivery(response.data || null);
    } catch (err) {
      if (deliveryGuard.isCurrent(token)) setError(err.message);
    }
  }

  async function handleToggleOnline() {
    setError('');
    if (!online) {
      setOnline(true);
      return;
    }
    setOnline(false);
    setAvailable(null);
    setOffer(null);
    offerGuard.invalidate();
    try {
      await goOffline();
    } catch (err) {
      setError(err.message);
    }
  }

  function handleModeChange(next) {
    if (next === mode) return;
    if (hasActiveDelivery) {
      setError('Finish the current delivery before changing the location source.');
      return;
    }
    setError('');
    simulator.stop();
    setMode(next);
  }

  async function handleOfferAction(kind) {
    if (!offer) return;
    const { orderId } = offer;
    setError('');
    setActing(true);
    try {
      if (kind === 'accept') await acceptOffer(orderId);
      else await declineOffer(orderId);
      offerGuard.invalidate();
      setOffer(null);
      if (kind === 'accept') refreshDelivery();
    } catch (err) {
      setError(err.message);
      refreshOffer();
    } finally {
      setActing(false);
    }
  }

  async function handleDeliveryAction(action) {
    setError('');
    setActing(true);
    try {
      await runDeliveryAction(action.key, delivery.orderId);
    } catch (err) {
      setError(err.message);
    } finally {
      setActing(false);
    }
    refreshDelivery();
  }

  const remaining = offer ? Math.max(0, Math.ceil((offer.endsAt - now) / 1000)) : 0;

  usePolling(sendLocation, hasActiveDelivery ? ACTIVE_LOCATION_MS : IDLE_LOCATION_MS, { enabled: reporting, pauseWhenHidden: false });
  usePolling(refreshOffer, OFFER_MS, { enabled: online, pauseWhenHidden: false });
  usePolling(refreshDelivery, DELIVERY_MS, { pauseWhenHidden: false });
  usePolling(() => setNow(Date.now()), 1000, { enabled: Boolean(offer) });

  const statusLabel = !online ? 'Offline' : available === false ? 'Online · busy' : 'Online · available';
  const statusVariant = !online ? 'neutral' : available === false ? 'warning' : 'success';
  const subtitle = hasActiveDelivery
    ? 'You have a delivery in progress'
    : online ? 'Waiting for delivery offers near you' : 'Go online to start receiving delivery offers';
  const gpsInfo = gpsMessage(gps, online);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Delivery partner</h1>
          <p className={styles.subtitle}>{subtitle}</p>
        </div>
        <Badge variant={statusVariant}>{statusLabel}</Badge>
      </header>

      <ErrorMessage message={error} />

      <Panel title="Your location">
        <Tabs tabs={MODES} active={mode} onChange={handleModeChange} ariaLabel="Location source" />

        {demo ? (
          <>
            <p className={styles.positionText}>
              Simulated position: {toNumber(coords.lat).toFixed(5)}, {toNumber(coords.lng).toFixed(5)}
            </p>

            {SHOW_COORD_INPUTS && (
              <div className={styles.coordRow}>
                <Input label="Latitude" name="lat" value={coords.lat} disabled={simulator.running}
                  onChange={(e) => setCoords({ ...coords, lat: e.target.value })} />
                <Input label="Longitude" name="lng" value={coords.lng} disabled={simulator.running}
                  onChange={(e) => setCoords({ ...coords, lng: e.target.value })} />
              </div>
            )}

            {hasActiveDelivery && (
              <>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={!online}
                  onClick={simulator.running ? simulator.stop : simulator.start}
                >
                  {simulator.running ? 'Stop simulation' : 'Simulate trip'}
                </Button>
                {!online && <p className={styles.positionText}>Go online to simulate the trip.</p>}
                <ErrorMessage message={simulator.error} />
              </>
            )}

            {!hasActiveDelivery && !simulator.running && (
              <div className={styles.secondaryRow}>
                <Button type="button" variant="secondary" size="sm" fullWidth={false}
                  onClick={() => setCoords(DEFAULT_COORDS)}>
                  Reset position
                </Button>
              </div>
            )}
          </>
        ) : (
          <>
            {!window.isSecureContext && (
              <Notice variant="warning">Live GPS only works on HTTPS or on localhost.</Notice>
            )}
            <p className={`${styles.gps} ${gpsInfo.tone}`}>{gpsInfo.text}</p>
          </>
        )}

        <div className={styles.toggle}>
          <Button
            type="button"
            variant={online ? 'secondary' : 'primary'}
            onClick={handleToggleOnline}
            disabled={online && (Boolean(offer) || available === false || hasActiveDelivery)}
          >
            {online ? 'Go offline' : 'Go online'}
          </Button>
        </div>
      </Panel>

      {offer && (
        <section className={styles.offer}>
          <h2 className={styles.offerTitle}>New delivery offer</h2>
          <p className={styles.offerMeta}>
            Order {shortOrderId(offer.orderId)} · {offer.distanceKm} km to pickup
          </p>
          {pickupPoint && (
            <RiderMap
              title={offer.restaurantName ? `Pickup: ${offer.restaurantName}` : 'Pickup location'}
              restaurant={pickupPoint}
              position={riderPosition}
              phase="TO_RESTAURANT"
              height="220px"
            />
          )}
          <div className={styles.countdown}>
            <div
              className={styles.countdownFill}
              style={{ width: `${offer.totalSeconds ? (remaining / offer.totalSeconds) * 100 : 0}%` }}
            />
          </div>
          <p className={styles.seconds}>{remaining}s left</p>
          <div className={styles.buttons}>
            <Button
              type="button"
              loading={acting}
              loadingText="Accepting..."
              disabled={acting || remaining === 0}
              onClick={() => handleOfferAction('accept')}
            >
              Accept
            </Button>
            <Button type="button" variant="secondary" disabled={acting} onClick={() => handleOfferAction('decline')}>
              Decline
            </Button>
          </div>
        </section>
      )}

      {showDelivery && (
        <Panel title={delivery.status === 'CANCELLED' ? 'Delivery cancelled' : 'Current delivery'}>
          <p className={styles.deliveryName}>
            Order {shortOrderId(delivery.orderId)} · {delivery.restaurantName}
          </p>
          <p className={styles.deliveryStatus}>{partnerStatusText(delivery)}</p>
          {hasActiveDelivery && (
            places.loading ? (
              <p className={styles.mapNote}>Loading map...</p>
            ) : places.restaurant && places.destination ? (
              <RiderMap
                title={toRestaurant ? 'Head to the restaurant' : 'Head to the customer'}
                restaurant={places.restaurant}
                destination={places.destination}
                position={riderPosition}
                phase={toRestaurant ? 'TO_RESTAURANT' : 'TO_CUSTOMER'}
              />
            ) : (
              <p className={styles.mapNote}>The map is not available for this delivery.</p>
            )
          )}
          <div className={styles.stack}>
            {delivery.status === 'CANCELLED' && (
              <Button type="button" variant="secondary" onClick={() => setDismissedId(delivery.orderId)}>
                Dismiss
              </Button>
            )}
            {partnerActions(delivery).map((action) => (
              <Button
                key={action.key}
                type="button"
                loading={acting}
                loadingText="Updating..."
                disabled={acting || action.disabled}
                onClick={() => handleDeliveryAction(action)}
              >
                {action.label}
              </Button>
            ))}
          </div>
        </Panel>
      )}
    </div>
  );
}

export default DeliveryHome;