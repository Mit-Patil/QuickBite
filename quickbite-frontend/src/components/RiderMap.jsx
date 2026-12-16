import TrackingMap from './TrackingMap';
import styles from './RiderMap.module.css';

// phase: 'TO_RESTAURANT' while heading to the pickup, anything else while heading to the customer
export default function RiderMap({ restaurant, destination, position, phase, title, height = '280px' }) {
  const target = phase === 'TO_RESTAURANT' ? restaurant : destination;
  const origin = position ? `&origin=${position.lat},${position.lng}` : '';
  return (
    <div className={styles.map}>
      {title && <p className={styles.heading}>{title}</p>}
      <TrackingMap
        restaurant={restaurant}
        destination={destination}
        rider={position}
        phase={phase}
        height={height}
      />
      {target && (
        <a
          className={styles.link}
          href={`https://www.google.com/maps/dir/?api=1${origin}&destination=${target.lat},${target.lng}&travelmode=two-wheeler`}          target="_blank"
          rel="noreferrer"
        >
          Open in Google Maps
        </a>
      )}
    </div>
  );
}