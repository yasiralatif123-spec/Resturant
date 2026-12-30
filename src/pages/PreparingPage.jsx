import { ChefHat } from 'lucide-react';
import { OrderList } from '../components/OrderList';

export function PreparingPage() {
  return (
    <OrderList
      pageStatus="preparing"
      title="Preparing Orders"
      subtitle="Orders currently being prepared in the kitchen"
      icon={ChefHat}
    />
  );
}
