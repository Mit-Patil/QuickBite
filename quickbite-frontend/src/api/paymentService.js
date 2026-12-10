import { paymentClient } from './axiosClient';

export const createPaymentMethod = (data) =>
  paymentClient.post('/api/payments/methods', data);