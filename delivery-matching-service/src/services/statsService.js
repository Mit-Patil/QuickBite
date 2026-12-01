const deliveryRepository = require('../repositories/deliveryRepository');
const { parseMonth } = require('../utils/month');

const TOP_RIDERS = 5;
const SNAPSHOT_FRESH_MS = 3 * 60 * 1000; // the sampler runs every 60 s, so an older snapshot means it is not running

const toNumber = (value) => (value === null || value === undefined ? null : Number(value));
const round1 = (value) => (value === null || value === undefined ? null : Math.round(Number(value) * 10) / 10);

async function getStats({ month }) {
  const { monthText, range } = parseMonth(month);

  const [summary, byHour, top, snapshot] = await Promise.all([
    deliveryRepository.summarizeMonth(null, range), // null partner = every rider, the same query the history uses
    deliveryRepository.onlineByHour(range),
    deliveryRepository.topPartners(range, TOP_RIDERS),
    deliveryRepository.latestSnapshot(),
  ]);

  const fresh = snapshot && Date.now() - new Date(snapshot.taken_at).getTime() < SNAPSHOT_FRESH_MS;

  return {
    month: monthText,
    kpis: {
      deliveries: Number(summary.deliveries),
      cancelled: Number(summary.cancelled),
      declined: Number(summary.declined),
      totalEarning: toNumber(summary.total_earning),
      averageMinutes: round1(summary.avg_minutes),
      ridersOnlineNow: fresh ? snapshot.online : null,
      ridersBusyNow: fresh ? snapshot.busy : null,
    },
    onlineByHour: byHour.map((r) => ({
      hour: Number(r.hour), avgOnline: Number(r.avg_online), avgBusy: Number(r.avg_busy),
    })),
    topRiders: top.map((r) => ({
      partnerId: r.partner_id,
      deliveries: Number(r.deliveries),
      totalEarning: toNumber(r.total_earning),
      averageMinutes: round1(r.avg_minutes),
    })),
  };
}

module.exports = { getStats };