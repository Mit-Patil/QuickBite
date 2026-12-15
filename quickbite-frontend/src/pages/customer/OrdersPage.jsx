import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getActiveOrders, getOrderHistory } from '../../api/orderService';
import { formatPrice, formatRupees, formatDateTime, shortOrderId } from '../../utils/format';
import { itemsSummary } from '../../utils/orderText';
import StatusBadge from '../../components/StatusBadge';
import ErrorMessage from '../../components/ErrorMessage';
import HistoryView from '../../components/HistoryView';
import CancelOrderButton, { canCustomerCancel } from '../../components/CancelOrderButton';
import StatCard, { StatGrid } from '../../components/StatCard';
import Panel from '../../components/Panel';
import RankList from '../../components/RankList';
import usePolling from '../../hooks/usePolling';
import styles from './OrdersPage.module.css';

const ACTIVE_REFRESH_MS = 30000;

const TABS = [
  { key: 'DELIVERED', label: 'Delivered', count: (s) => s.delivered, empty: 'No delivered orders in this month.' },
  { key: 'CANCELLED', label: 'Cancelled', count: (s) => s.cancelled, empty: 'No cancelled orders in this month.' },
  { key: 'ALL', label: 'All', count: (s) => s.delivered + s.cancelled, empty: 'No finished orders in this month.' },
];

const COLUMNS = [
  { header: 'Restaurant', render: (o) => o.restaurantName },
  { header: 'Placed', render: (o) => formatDateTime(o.placedAt) },
  { header: 'Items', render: itemsSummary },
  { header: 'Total', render: (o) => formatRupees(o.totalAmount) },
  { header: 'Status', render: (o) => <StatusBadge status={o.status} /> },
  { header: 'Details', render: (o) => <Link to={`/customer/orders/${o.id}`}>View</Link> },
];

function renderSummary(summary) {
  return (
    <>
      <StatGrid>
        <StatCard label="Orders" value={summary.placed} />
        <StatCard label="Delivered" value={summary.delivered} tone="success" />
        <StatCard label="Cancelled" value={summary.cancelled} tone="danger" />
        <StatCard label="Total spent" value={formatRupees(summary.totalSpent)} hint="delivered orders" tone="accent" />
        <StatCard label="Average order" value={formatRupees(summary.averageOrder)} />
      </StatGrid>

      {summary.favourites.length > 0 && (
        <Panel title="Favourite restaurants">
          <RankList items={summary.favourites.map((r) => ({ name: r.name, value: `${r.orders} orders` }))} />
        </Panel>
      )}
    </>
  );
}

function OrdersPage() {
  const [active, setActive] = useState([]);
  const [error, setError] = useState('');

  async function loadActive() {
    try {
      const response = await getActiveOrders();
      setActive(response.data);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  usePolling(loadActive, ACTIVE_REFRESH_MS);

  // when an order starts or finishes, the history below refetches
  const refreshKey = active.map((order) => `${order.id}:${order.status}`).join(',');

  return (
    <div>
      <header className={styles.header}>
        <h1 className={styles.title}>My Orders</h1>
        <p className={styles.subtitle}>Track current orders and revisit past ones</p>
      </header>

      <ErrorMessage message={error} />

      {active.length > 0 && (
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>In progress</h2>
          <ul className={styles.list}>
            {active.map((order) => (
              <li key={order.id} className={styles.card}>
                <Link to={`/customer/orders/${order.id}`} className={styles.cardLink}>
                  <div className={styles.info}>
                    <h3 className={styles.name}>{order.restaurantName}</h3>
                    <p className={styles.meta}>{formatDateTime(order.placedAt)}</p>
                    <p className={styles.ref}>{shortOrderId(order.id)}</p>
                  </div>
                  <div className={styles.right}>
                    <StatusBadge status={order.status} />
                    <p className={styles.amount}>₹{formatPrice(order.totalAmount)}</p>
                  </div>
                </Link>
                {canCustomerCancel(order) && (
                  <div className={styles.cardActions}>
                    <CancelOrderButton orderId={order.id} onCancelled={loadActive} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Order history</h2>
        <HistoryView
          fetchHistory={getOrderHistory}
          tabs={TABS}
          columns={COLUMNS}
          rowKey={(order) => order.id}
          renderSummary={renderSummary}
          refreshKey={refreshKey}
        />
      </section>
    </div>
  );
}

export default OrdersPage;