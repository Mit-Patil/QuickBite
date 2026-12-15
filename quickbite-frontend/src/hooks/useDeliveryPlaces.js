import { useEffect, useState } from 'react';
import { getRouteInfo } from '../api/orderService';

const toPoint = (lat, lng) => (lat == null || lng == null ? null : { lat, lng });

// Restaurant and drop-off points of the rider's current delivery.
// They never change, so they are fetched once per order.
export default function useDeliveryPlaces(orderId) {
  const [state, setState] = useState({ orderId: null, restaurant: null, destination: null });

  useEffect(() => {
    if (!orderId) return undefined;
    let cancelled = false;
    getRouteInfo(orderId)
      .then((response) => {
        if (cancelled) return;
        const data = response.data;
        setState({
          orderId,
          restaurant: toPoint(data.restaurantLatitude, data.restaurantLongitude),
          destination: toPoint(data.deliveryLatitude, data.deliveryLongitude),
        });
      })
      .catch(() => {
        if (!cancelled) setState({ orderId, restaurant: null, destination: null });
      });
    return () => { cancelled = true; };
  }, [orderId]);

  if (!orderId) return { restaurant: null, destination: null, loading: false };
  // a result that belongs to an earlier order must not be shown for this one
  if (state.orderId !== orderId) return { restaurant: null, destination: null, loading: true };
  return { restaurant: state.restaurant, destination: state.destination, loading: false };
}