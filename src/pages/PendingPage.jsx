import { Clock } from 'lucide-react';
import { OrderList } from '../components/OrderList';

export function PendingPage() {
  return (
    <OrderList
      pageStatus="pending"
      title="Pending Orders"
      subtitle="New orders waiting for verification or processing"
      icon={Clock}
    />
  );
}
