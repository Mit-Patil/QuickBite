import { useState } from 'react';
import useAdminStats from '../../hooks/useAdminStats';
import useUserNames from '../../hooks/useUserNames';
import StatCard from '../../components/StatCard';
import BarChart from '../../components/BarChart';
import LineChart from '../../components/LineChart';
import Button from '../../components/Button';
import ErrorMessage from '../../components/ErrorMessage';
import { currentMonthKey, formatRupees, formatMinutes, shortPartnerId } from '../../utils/format';
import Input from '../../components/Input';

const orDash = (value, format = String) => (value == null ? '—' : format(value));

function DashboardContent({ month }) {
  const { orders, deliveries, errors, loading, reload } = useAdminStats(month);
  const names = useUserNames((deliveries?.topRiders ?? []).map((rider) => rider.partnerId));

  if (loading) return <p>Loading dashboard...</p>;

  const hours = orders?.ordersByHour.map((h) => ({ label: String(h.hour), value: h.orders })) ?? [];
  const days = orders?.ordersByDay.map((d) => ({ label: d.day.slice(8), value: d.orders })) ?? [];
  const online = deliveries?.onlineByHour ?? [];

  return (
    <div>
      {errors.map((message) => <ErrorMessage key={message} message={message} />)}
      <Button type="button" onClick={reload}>Refresh</Button>

      {orders && (
        <section>
          <h2>Orders</h2>
          <StatCard label="Placed" value={orders.kpis.placed} />
          <StatCard label="Delivered" value={orders.kpis.delivered} />
          <StatCard label="Cancelled" value={orders.kpis.cancelled} hint={`${orders.kpis.cancelRate}% of placed`} />
          <StatCard label="Revenue" value={formatRupees(orders.kpis.revenue)} hint="delivered orders" />
          <StatCard label="Average order" value={formatRupees(orders.kpis.averageOrderValue)} />
          <BarChart title="Orders by hour of day" items={hours} />
          <BarChart title="Orders by day" items={days} labelEvery={5} />
          <h3>Top restaurants</h3>
          <ul>
            {orders.topRestaurants.map((r) => <li key={r.name}>{r.name} · {r.orders} orders</li>)}
          </ul>
        </section>
      )}

      {deliveries && (
        <section>
          <h2>Delivery partners</h2>
          <StatCard label="Riders online now" value={orDash(deliveries.kpis.ridersOnlineNow)} />
          <StatCard label="Riders busy now" value={orDash(deliveries.kpis.ridersBusyNow)} />
          <StatCard label="Deliveries" value={deliveries.kpis.deliveries} />
          <StatCard label="Rider earnings" value={formatRupees(deliveries.kpis.totalEarning)} />
          <StatCard label="Average delivery time" value={orDash(deliveries.kpis.averageMinutes, formatMinutes)} />
          <LineChart
            title="Riders online and busy by hour (average)"
            labels={online.map((h) => String(h.hour))}
            series={[
              { name: 'Online', color: '#f97316', values: online.map((h) => h.avgOnline) },
              { name: 'Busy', color: '#38bdf8', values: online.map((h) => h.avgBusy) },
            ]}
          />
          <h3>Top riders</h3>
          <table>
            <thead>
              <tr><th>Rider</th><th>Deliveries</th><th>Earning</th><th>Avg time</th></tr>
            </thead>
            <tbody>
              {deliveries.topRiders.map((r) => (
                <tr key={r.partnerId}>
                  <td>{names[r.partnerId] ?? shortPartnerId(r.partnerId)}</td>
                  <td>{r.deliveries}</td>
                  <td>{formatRupees(r.totalEarning)}</td>
                  <td>{orDash(r.averageMinutes, formatMinutes)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const [month, setMonth] = useState(currentMonthKey());
  return (
    <div>
      <h1>Dashboard</h1>
      <Input
        label="Month"
        name="history-month"
        type="month"
        value={month}
        onChange={(e) => e.target.value && setMonth(e.target.value)}
        />
      <DashboardContent key={month} month={month} />
    </div>
  );
}