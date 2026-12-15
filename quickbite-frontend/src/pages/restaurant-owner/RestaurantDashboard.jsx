import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getMyRestaurants, setRestaurantActive } from '../../api/restaurantService';
import { cloudinaryResize } from '../../utils/image';
import ErrorMessage from '../../components/ErrorMessage';
import Button from '../../components/Button';
import styles from './RestaurantDashboard.module.css';
import ConfirmButton from '../../components/ConfirmButton';
import usePolling from '../../hooks/usePolling';

function restaurantStatus(r) {
  if (r.adminSuspended) return { label: 'Suspended', live: false };
  if (!r.isActive) return { label: 'Deactivated', live: false };
  return r.isOpen ? { label: 'Open', live: true } : { label: 'Closed', live: false };
}

function RestaurantCard({ r, onChanged }) {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = r.imageUrl && !imageFailed;
  const status = restaurantStatus(r);

  return (
    <div className={`${styles.card} ${!status.live ? styles.cardClosed : ''}`}>
      <div className={styles.media}>
        {showImage ? (
          <img
            src={cloudinaryResize(r.imageUrl, 500)}
            alt={r.name}
            loading="lazy"
            className={styles.image}
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className={styles.fallback} aria-hidden="true">{r.name.charAt(0).toUpperCase()}</div>
        )}
        <span className={status.live ? styles.openBadge : styles.closedBadge}>{status.label}</span>
      </div>

      <div className={styles.body}>
        <h3 className={styles.name}>{r.name}</h3>
        <p className={styles.meta}>{r.cuisineType || 'Multi-cuisine'} · {r.city}</p>

          <div className={styles.actions}>
            <Link to={`/restaurant/${r.id}/edit`} className={styles.actionLink}>Edit</Link>
            <Link to={`/restaurant/${r.id}/menu`} className={styles.actionLink}>Manage Menu</Link>
            <Link to={`/restaurant/${r.id}/orders`} className={styles.actionLink}>View Orders</Link>
            {r.adminSuspended ? (
              <p className={styles.statusNote}>Suspended by an admin.</p>
            ) : (
              <div className={styles.actionCell}>
                <ConfirmButton
                  label={r.isActive ? 'Deactivate' : 'Reactivate'}
                  loadingText="Saving..."
                  title={r.isActive ? 'Deactivate restaurant?' : 'Reactivate restaurant?'}
                  confirmText={r.isActive
                    ? `${r.name} will no longer be visible to customers. You can reactivate it later.`
                    : `${r.name} will be visible to customers again.`}
                  danger={r.isActive}
                  fullWidth
                  action={() => setRestaurantActive(r.id, !r.isActive)}
                  onDone={onChanged}
                />
              </div>
            )}
          </div>
      </div>
    </div>
  );
}

function RestaurantDashboard() {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  usePolling(loadRestaurants, 30000);

  async function loadRestaurants() {
    try {
      const response = await getMyRestaurants();
      setRestaurants(response.data);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (loading) return <p className={styles.loading}>Loading your restaurants...</p>;

  return (
    <div>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>My Restaurants</h1>
          <p className={styles.subtitle}>{restaurants.length} {restaurants.length === 1 ? 'restaurant' : 'restaurants'}</p>
        </div>
        <Link to="/restaurant/new">
          <Button type="button" className={styles.addButton}>+ Add New Restaurant</Button>
        </Link>
      </header>

      <ErrorMessage message={error} />

      {restaurants.length === 0 ? (
        <div className={styles.empty}>
          <p className={styles.emptyTitle}>No restaurants yet</p>
          <p className={styles.emptyText}>Add your first restaurant to start receiving orders.</p>
        </div>
      ) : (
        <div className={styles.list}>
          {restaurants.map((r) => <RestaurantCard key={r.id} r={r} onChanged={loadRestaurants} />)}
        </div>
      )}
    </div>
  );
}

export default RestaurantDashboard;