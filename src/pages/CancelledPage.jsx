import { XCircle } from 'lucide-react';
import { OrderList } from '../components/OrderList';

export function CancelledPage() {
  return (
    <OrderList
      pageStatus="cancelled"
      title="Cancelled Orders"
      subtitle="Orders cancelled or rejected. Permanent deletion is enabled here."
      icon={XCircle}
    />
  );
}
