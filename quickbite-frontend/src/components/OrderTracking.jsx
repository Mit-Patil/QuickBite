import { useEffect, useState } from 'react';
import { getTrackingInfo } from '../api/orderService';
import useOrderTracking from '../hooks/useOrderTracking';
import { isTrackable, PHASE_LABEL } from '../utils/orderStatus';
import TrackingMap from './TrackingMap';
import styles from './OrderTracking.module.css';

const toPoint = (lat, lng) => (lat == null || lng == null ? null : { lat, lng });

function connectionLabel(available, connected) {
  if (!available) return 'Live updates off';
  return connected ? 'Live' : 'Reconnecting…';
}

function OrderTracking({ order }) {
  const enabled = isTrackable(order.status);
  const { position, state, error, available, connected } = useOrderTracking(order.id, enabled);
  const [places, setPlaces] = useState(undefined); // undefined = loading, null = unavailable

  useEffect(() => {
    setPlaces(undefined);
    if (!enabled) return undefined;
    let cancelled = false;
    getTrackingInfo(order.id)
      .then((response) => { if (!cancelled) setPlaces(response.data); })
      .catch(() => { if (!cancelled) setPlaces(null); });
    return () => { cancelled = true; };
  }, [order.id, enabled]);

  if (!enabled) return null;

  const restaurant = places ? toPoint(places.restaurantLatitude, places.restaurantLongitude) : null;
  const destination = places ? toPoint(places.deliveryLatitude, places.deliveryLongitude) : null;
  const statusClass = !available ? '' : connected ? styles.statusLive : styles.statusWait;

  let mapView = <p className={styles.note}>Loading map…</p>;
  if (places !== undefined) {
    mapView = restaurant && destination
      ? <TrackingMap restaurant={restaurant} destination={destination} rider={position} phase={position?.phase} height="100%" />
      : <p className={styles.note}>The map is not available for this order.</p>;
  }

  return (
    <section className={styles.panel}>
      <header className={styles.header}>
        <h2 className={styles.title}>Live tracking</h2>
        <span className={`${styles.status} ${statusClass}`}>
          <span className={styles.dot} aria-hidden="true" />
          {connectionLabel(available, connected)}
        </span>
      </header>

      <p className={styles.phase}>
        {position ? PHASE_LABEL[position.phase] : 'Waiting for the delivery partner’s position…'}
      </p>
      {state === 'error' && <p className={styles.error}>{error}</p>}

      <div className={styles.mapBox}>{mapView}</div>

      <ul className={styles.legend}>
        <li>🍽️ Restaurant</li>
        <li>🏠 Your address</li>
        <li>🏍️ Delivery partner</li>
      </ul>
    </section>
  );
}

export default OrderTracking;