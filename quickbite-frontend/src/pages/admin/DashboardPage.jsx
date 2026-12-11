import { useState } from 'react';
import useAdminStats from '../../hooks/useAdminStats';
import useUserNames from '../../hooks/useUserNames';
import StatCard, { StatGrid } from '../../components/StatCard';
import BarChart from '../../components/BarChart';
import LineChart from '../../components/LineChart';
import Panel from '../../components/Panel';
import DataTable from '../../components/DataTable';
import Button from '../../components/Button';
import ErrorMessage from '../../components/ErrorMessage';
import Input from '../../components/Input';
import { currentMonthKey, formatRupees, formatMinutes, shortPartnerId } from '../../utils/format';
import adminStyles from './Admin.module.css';
import styles from './DashboardPage.module.css';

const orDash = (value, format = String) => (value == null ? '—' : format(value));

function DashboardContent({ month }) {
  const { orders, deliveries, errors, loading, reload } = useAdminStats(month);
  const names = useUserNames((deliveries?.topRiders ?? []).map((rider) => rider.partnerId));

  if (loading) return <p className={adminStyles.meta}>Loading dashboard...</p>;

  const hours = orders?.ordersByHour.map((h) => ({ label: String(h.hour), value: h.orders })) ?? [];
  const days = orders?.ordersByDay.map((d) => ({ label: d.day.slice(8), value: d.orders })) ?? [];
  const online = deliveries?.onlineByHour ?? [];

  const riderColumns = [
    { header: 'Rider', render: (r) => names[r.partnerId] ?? shortPartnerId(r.partnerId) },
    { header: 'Deliveries', render: (r) => r.deliveries },
    { header: 'Earning', render: (r) => formatRupees(r.totalEarning) },
    { header: 'Avg time', render: (r) => orDash(r.averageMinutes, formatMinutes) },
  ];

  return (
    <div>
      {errors.map((message) => <ErrorMessage key={message} message={message} />)}

      <div className={styles.actions}>
        <Button type="button" variant="secondary" fullWidth={false} onClick={reload}>Refresh</Button>
      </div>

      {orders && (
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Orders</h2>
          <StatGrid>
            <StatCard label="Placed" value={orders.kpis.placed} />
            <StatCard label="Delivered" value={orders.kpis.delivered} tone="success" />
            <StatCard label="Cancelled" value={orders.kpis.cancelled} tone="danger" hint={`${orders.kpis.cancelRate}% of placed`} />
            <StatCard label="Payment failed" value={orders.kpis.paymentFailed} hint="declined payments" />
            <StatCard label="Revenue" value={formatRupees(orders.kpis.revenue)} hint="delivered orders" tone="accent" />
            <StatCard label="Average order" value={formatRupees(orders.kpis.averageOrderValue)} />
          </StatGrid>

          <div className={styles.charts}>
            <BarChart title="Orders by hour of day" items={hours} labelEvery={3} />
            <BarChart title="Orders by day" items={days} labelEvery={5} />
          </div>

          <Panel title="Top restaurants">
            {orders.topRestaurants.length === 0 ? (
              <p className={adminStyles.meta}>No orders this month yet.</p>
            ) : (
              <ol className={styles.rank}>
                {orders.topRestaurants.map((r, index) => (
                  <li key={`${r.name}-${index}`}>
                    <span className={styles.rankName}>{r.name}</span>
                    <span className={styles.rankValue}>{r.orders} orders</span>
                  </li>
                ))}
              </ol>
            )}
          </Panel>
        </section>
      )}

      {deliveries && (
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Delivery partners</h2>
          <StatGrid>
            <StatCard label="Riders online now" value={orDash(deliveries.kpis.ridersOnlineNow)} tone="success" />
            <StatCard label="Riders busy now" value={orDash(deliveries.kpis.ridersBusyNow)} />
            <StatCard label="Deliveries" value={deliveries.kpis.deliveries} />
            <StatCard label="Rider earnings" value={formatRupees(deliveries.kpis.totalEarning)} tone="accent" />
            <StatCard label="Average delivery time" value={orDash(deliveries.kpis.averageMinutes, formatMinutes)} />
          </StatGrid>

          <LineChart
            title="Riders online and busy by hour (average)"
            labels={online.map((h) => String(h.hour))}
            series={[
              { name: 'Online', color: '#f97316', values: online.map((h) => h.avgOnline) },
              { name: 'Busy', color: '#38bdf8', values: online.map((h) => h.avgBusy) },
            ]}
          />

          <h3 className={styles.subTitle}>Top riders</h3>
          {deliveries.topRiders.length === 0 ? (
            <p className={adminStyles.meta}>No completed deliveries this month yet.</p>
          ) : (
            <DataTable columns={riderColumns} rows={deliveries.topRiders} rowKey={(r) => r.partnerId} />
          )}
        </section>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const [month, setMonth] = useState(currentMonthKey());
  return (
    <div className={adminStyles.page}>
      <h1 className={adminStyles.title}>Dashboard</h1>
      <div className={styles.month}>
        <Input
          label="Month"
          name="dashboard-month"
          type="month"
          value={month}
          max={currentMonthKey()}
          onChange={(e) => e.target.value && setMonth(e.target.value)}
        />
      </div>
      <DashboardContent key={month} month={month} />
    </div>
  );
}