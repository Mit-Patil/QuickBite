import { cancelMyOrder } from '../api/orderService';
import ConfirmButton from './ConfirmButton';

// Must match CUSTOMER_CANCELLABLE in OrderService: the restaurant has not started preparing yet.
export const canCustomerCancel = (order) => ['CONFIRMED', 'ACCEPTED'].includes(order.status);

export default function CancelOrderButton({ orderId, onCancelled }) {
  return (
    <ConfirmButton label="Cancel order"
      loadingText="Cancelling..."
      title="Cancel this order?"
      confirmText="This cannot be undone." 
      confirmLabel="Yes, cancel order" 
      danger action={() => cancelMyOrder(orderId)} 
      onDone={onCancelled}
    />
  );
}