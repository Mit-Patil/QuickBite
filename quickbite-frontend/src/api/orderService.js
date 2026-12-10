import { orderClient } from './axiosClient';

export function placeOrder(data) {
  return orderClient.post('/api/orders', data);
}

export function getMyOrders() {
  return orderClient.get('/api/orders');
}

export function getOrderById(id) {
  return orderClient.get(`/api/orders/${id}`);
}

export function getOrdersForRestaurant(restaurantId) {
  return orderClient.get(`/api/restaurants/${restaurantId}/orders`);
}

export function updateOrderStatus(orderId, status) {
  return orderClient.patch(`/api/orders/${orderId}/status`, { status });
}

export function cancelOrder(orderId, reason) {
  return orderClient.patch(`/api/orders/${orderId}/cancel`, { reason });
}

export const acceptOrder = (orderId) =>
  orderClient.patch(`/api/orders/${orderId}/accept`);

export const rejectOrder = (orderId, reason) =>
  orderClient.patch(`/api/orders/${orderId}/reject`, { reason });

export function runOwnerAction(key, orderId, reason) {
  switch (key) {
    case 'accept':  return acceptOrder(orderId);
    case 'reject':  return rejectOrder(orderId, reason);
    case 'cancel':  return cancelOrder(orderId, reason);
    case 'prepare': return updateOrderStatus(orderId, 'PREPARING');
    case 'ready':   return updateOrderStatus(orderId, 'READY_FOR_PICKUP');
    default:        throw new Error(`Unknown action: ${key}`);
  }
}

export function getDeliveryQuote(addressId) {
  return orderClient.get('/api/orders/delivery-quote', { params: { addressId } });
}

export function getTrackingInfo(orderId) {
  return orderClient.get(`/api/orders/${orderId}/tracking`);
}

export function getRouteInfo(orderId) {
  return orderClient.get(`/api/orders/${orderId}/route`);
}

export const getAdminOrderStats = (month) =>
  orderClient.get('/api/admin/orders/stats', { params: { month } });

export const getAdminRestaurants = ({ q, page, size }) =>
  orderClient.get('/api/admin/restaurants', { params: { q: q || undefined, page, size } });