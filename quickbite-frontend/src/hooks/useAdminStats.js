import { useState } from 'react';
import usePolling from './usePolling';
import useRequestGuard from './useRequestGuard';
import { getAdminStats } from '../api/deliveryService';
import { getAdminOrderStats } from '../api/orderService';

const REFRESH_MS = 60000;

export default function useAdminStats(month) {
  const [state, setState] = useState({ orders: null, deliveries: null, errors: [], loading: true });
  const guard = useRequestGuard();

  async function load() {
    const token = guard.start();
    const [orders, deliveries] = await Promise.allSettled([getAdminOrderStats(month), getAdminStats(month)]);
    if (!guard.isCurrent(token)) return;
    setState((previous) => ({
      orders: orders.status === 'fulfilled' ? orders.value.data : previous.orders,
      deliveries: deliveries.status === 'fulfilled' ? deliveries.value.data : previous.deliveries,
      errors: [orders, deliveries].filter((r) => r.status === 'rejected').map((r) => r.reason.message),
      loading: false,
    }));
  }

  usePolling(load, REFRESH_MS);
  return { ...state, reload: load };
}