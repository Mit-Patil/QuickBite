import usePagedHistory from '../hooks/usePagedHistory';
import {
  currentMonthKey, formatRupees, formatDateTime, formatMinutes, formatPercent, shortOrderId,
} from '../utils/format';
import Input from './Input';
import Notice from './Notice';
import ErrorMessage from './ErrorMessage';
import Pagination from './Pagination';
import Tabs from './Tabs';
import Badge from './Badge';
import DataTable from './DataTable';
import StatCard, { StatGrid } from './StatCard';
import styles from './DeliveryHistory.module.css';

const TABS = [
  { key: 'DELIVERED', label: 'Delivered', count: (s) => s.deliveries, empty: 'No deliveries in this month.' },
  { key: 'CANCELLED', label: 'Cancelled', count: (s) => s.cancelled, empty: 'No cancelled deliveries in this month.' },
  { key: 'DECLINED', label: 'Declined', count: (s) => s.declined, empty: 'No declined offers in this month.' },
  { key: 'ALL', label: 'All', count: (s) => s.deliveries + s.cancelled + s.declined, empty: 'Nothing in this month.' },
];

const ROW_LABEL = {
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
  DECLINED: 'Declined',
  TIMED_OUT: 'Missed (timed out)',
};

const STATUS_VARIANT = {
  DELIVERED: 'success',
  CANCELLED: 'danger',
  DECLINED: 'warning',
  TIMED_OUT: 'neutral',
};

function details(item) {
  if (item.status === 'DELIVERED') {
    return `Earned ${formatRupees(item.earning)} · fee ${formatRupees(item.deliveryFee)}`;
  }
  if ((item.status === 'DECLINED' || item.status === 'TIMED_OUT') && item.pickupDistanceKm !== null) {
    return `${item.pickupDistanceKm} km away`;
  }
  return '—';
}

const COLUMNS = [
  { header: 'Order', render: (item) => shortOrderId(item.orderId) },
  { header: 'Restaurant', render: (item) => item.restaurantName },
  {
    header: 'Result',
    render: (item) => (
      <Badge variant={STATUS_VARIANT[item.status] ?? 'neutral'}>{ROW_LABEL[item.status] ?? item.status}</Badge>
    ),
  },
  { header: 'When', render: (item) => formatDateTime(item.eventAt) },
  { header: 'Details', render: details },
];

function DeliveryHistory({ title = 'Delivery history', fetchHistory, pageSize }) {
  const { month, page, status, data, loading, error, setMonth, setPage, setStatus } =
    usePagedHistory(fetchHistory, { pageSize });
  const summary = data?.summary;
  const activeTab = TABS.find((t) => t.key === status);

  return (
    <div>
      {title && <h1 className={styles.title}>{title}</h1>}

      <div className={styles.month}>
        <Input
          label="Month"
          name="history-month"
          type="month"
          value={month}
          max={currentMonthKey()}
          onChange={(e) => e.target.value && setMonth(e.target.value)}
        />
      </div>

      <Tabs
        tabs={TABS.map((tab) => ({
          key: tab.key,
          label: `${tab.label}${summary ? ` (${tab.count(summary)})` : ''}`,
        }))}
        active={status}
        onChange={setStatus}
        ariaLabel="Filter"
      />

      <ErrorMessage message={error} />

      {summary && (
        <StatGrid>
          <StatCard label="Deliveries" value={summary.deliveries} />
          <StatCard label="Total earning" value={formatRupees(summary.totalEarning)} tone="accent" />
          <StatCard label="Days worked" value={summary.daysWorked} />
          <StatCard label="Avg delivery time" value={formatMinutes(summary.averageMinutes)} />
          <StatCard label="Acceptance rate" value={formatPercent(summary.acceptanceRate)} />
        </StatGrid>
      )}

      {loading && !data && <p className={styles.loading}>Loading history...</p>}
      {data && !loading && data.items.length === 0 && <Notice>{activeTab.empty}</Notice>}

      {data && data.items.length > 0 && (
        <DataTable
          columns={COLUMNS}
          rows={data.items}
          rowKey={(item) => `${item.orderId}-${item.partnerId}-${item.status}`}
        />
      )}

      <Pagination page={page} totalPages={data?.totalPages ?? 0} onPageChange={setPage} disabled={loading} />
    </div>
  );
}

export default DeliveryHistory;