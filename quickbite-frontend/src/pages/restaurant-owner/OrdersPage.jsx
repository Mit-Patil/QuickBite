import { useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  getActiveOrdersForRestaurant, getRestaurantOrderHistory, runOwnerAction,
} from '../../api/orderService';
import { formatPrice, formatRupees, formatDateTime, shortOrderId } from '../../utils/format';
import { itemsSummary } from '../../utils/orderText';
import { ownerActions } from '../../utils/orderStatus';
import StatusBadge from '../../components/StatusBadge';
import Button from '../../components/Button';
import ErrorMessage from '../../components/ErrorMessage';
import HistoryView from '../../components/HistoryView';
import StatCard, { StatGrid } from '../../components/StatCard';
import BarChart from '../../components/BarChart';
import Panel from '../../components/Panel';
import RankList from '../../components/RankList';
import useLiveRefresh from '../../hooks/useLiveRefresh';
import styles from './OrdersPage.module.css';
import { useDialog } from '../../components/DialogProvider';

const TABS = [
  { key: 'DELIVERED', label: 'Delivered', count: (s) => s.delivered, empty: 'No delivered orders in this month.' },
  { key: 'CANCELLED', label: 'Cancelled', count: (s) => s.cancelled, empty: 'No cancelled orders in this month.' },
  { key: 'NO_PARTNER', label: 'No partner found', count: (s) => s.noPartner, empty: 'No orders were cancelled for lack of a delivery partner.' },
  { key: 'NOT_ACCEPTED', label: 'Not accepted', count: (s) => s.notAccepted, empty: 'No orders expired without an answer.' },
  { key: 'ALL', label: 'All', count: (s) => s.delivered + s.cancelled, empty: 'No finished orders in this month.' },
];

const COLUMNS = [
  { header: 'Order', render: (o) => shortOrderId(o.id) },
  { header: 'Placed', render: (o) => formatDateTime(o.placedAt) },
  { header: 'Items', render: itemsSummary },
  { header: 'Total', render: (o) => formatRupees(o.totalAmount) },
  { header: 'Status', render: (o) => <StatusBadge status={o.status} role="owner" /> },
  { header: 'Note', render: (o) => o.cancellationReason || '—' },
];

function renderSummary(summary) {
  return (
    <>
      <StatGrid>
        <StatCard label="Received" value={summary.received} />
        <StatCard label="Delivered" value={summary.delivered} tone="success" />
        <StatCard
          label="Cancelled"
          value={summary.cancelled}
          tone="danger"
          hint={`${summary.noPartner} no partner · ${summary.notAccepted} not accepted`}
        />
        <StatCard label="Sales" value={formatRupees(summary.sales)} hint="food value of delivered orders" tone="accent" />
        <StatCard label="GST collected" value={formatRupees(summary.gst)} hint="on delivered orders, not part of your sales" />
        <StatCard label="Average order" value={formatRupees(summary.averageOrder)} />
      </StatGrid>

      <BarChart
        title="Orders per day"
        items={summary.perDay.map((d) => ({ label: d.day.slice(8), value: d.orders }))}
        labelEvery={5}
      />

      <Panel title="Top dishes">
        <RankList
          items={summary.topDishes.map((d) => ({ name: d.name, value: `${d.quantity} sold` }))}
          empty="No delivered orders this month yet."
        />
      </Panel>
    </>
  );
}

function ActiveOrderCard({ order, busy, onAction }) {
  const actions = ownerActions(order);

  return (
    <li className={styles.card}>
      <div className={styles.cardHeader}>
        <div>
          <p className={styles.ref}>{shortOrderId(order.id)}</p>
          <p className={styles.date}>{formatDateTime(order.placedAt)}</p>
        </div>
        <StatusBadge status={order.status} role="owner" />
      </div>

      <ul className={styles.itemList}>
        {order.items.map((item, i) => (
          <li key={i} className={styles.itemRow}>
            {item.quantity} × {item.itemName}
            {item.variantName && <span className={styles.muted}> ({item.variantName})</span>}
          </li>
        ))}
      </ul>

      <p className={styles.total}>Total: ₹{formatPrice(order.totalAmount)}</p>

      {order.status === 'CONFIRMED' && (
        <p className={styles.muted}>Accept within 2 minutes or the order is cancelled.</p>
      )}
      {order.status === 'ACCEPTED' && (
        <p className={styles.muted}>
          {order.deliveryPartnerId ? 'Delivery partner assigned' : 'Finding a delivery partner…'}
        </p>
      )}
      {order.status === 'READY_FOR_PICKUP' && (
        <p className={styles.muted}>Waiting for the delivery partner to pick it up.</p>
      )}
      {order.status === 'OUT_FOR_DELIVERY' && (
        <p className={styles.muted}>With the delivery partner, on the way to the customer.</p>
      )}

      {actions.length > 0 && (
        <div className={styles.actions}>
          {actions.map((action) =>
            action.danger ? (
             <Button
               key={action.key}
               type="button"
               variant="danger"
               fullWidth={false}
               disabled={busy}
               onClick={() => onAction(order, action)}
             >
               {action.label}
             </Button>
            ) : (
              <Button
                key={action.key}
                type="button"
                loading={busy}
                loadingText="Updating..."
                disabled={busy || action.disabled}
                onClick={() => onAction(order, action)}
                className={styles.actionButton}
              >
                {action.label}
              </Button>
            )
          )}
        </div>
      )}
    </li>
  );
}

function OrdersPage() {
  const { id } = useParams();
  const { prompt } = useDialog();
  const [active, setActive] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actioningId, setActioningId] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const latestLoad = useRef(0);
  

  // reloads the active list and tells the history below to refetch
  async function reload() {
    const thisLoad = ++latestLoad.current;
    try {
      const response = await getActiveOrdersForRestaurant(id);
      if (thisLoad !== latestLoad.current) return;
      setActive(response.data);
      setRefreshKey((key) => key + 1);
    } catch (err) {
      if (thisLoad === latestLoad.current) setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useLiveRefresh(reload, { restaurantId: id });

  async function handleAction(order, action) {
    let reason;
    if (action.prompt) {
      reason = await prompt({
        title: action.label,
        message: action.prompt,
        inputLabel: 'Reason',
        required: true,
        confirmLabel: action.label,
        tone: action.danger ? 'danger' : 'default',
      });
      if (!reason) return;
    }

    setError('');
    setActioningId(order.id);
    try {
      await runOwnerAction(action.key, order.id, reason);
    } catch (err) {
      setError(err.message);
    }
    await reload();
    setActioningId(null);
  }

  if (loading) return <p className={styles.loading}>Loading orders...</p>;

  return (
    <div>
      <header className={styles.header}>
        <h1 className={styles.title}>Orders</h1>
        <p className={styles.subtitle}>{active.length} active right now</p>
      </header>

      <ErrorMessage message={error} />

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Active orders</h2>
        {active.length === 0 ? (
          <div className={styles.empty}>
            <p className={styles.emptyTitle}>No active orders</p>
            <p className={styles.emptyText}>New orders will appear here as they arrive.</p>
          </div>
        ) : (
          <ul className={styles.list}>
            {active.map((order) => (
              <ActiveOrderCard
                key={order.id}
                order={order}
                busy={actioningId === order.id}
                onAction={handleAction}
              />
            ))}
          </ul>
        )}
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Order history</h2>
        <HistoryView
          fetchHistory={(query) => getRestaurantOrderHistory(id, query)}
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