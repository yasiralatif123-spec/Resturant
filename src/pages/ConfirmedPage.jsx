import { CheckCircle2 } from 'lucide-react';
import { OrderList } from '../components/OrderList';

export function ConfirmedPage() {
  return (
    <OrderList
      pageStatus="confirmed"
      title="Confirmed Orders"
      subtitle="Orders approved and ready for dispatch or fulfillment"
      icon={CheckCircle2}
    />
  );
}
