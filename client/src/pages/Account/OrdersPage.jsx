import { Badge } from '../../components/ui/Badge';
import { formatPrice } from '../../utils/formatters';
import { SAMPLE_ORDERS } from '../../utils/mockData';
import { AccountShell } from './AccountShell';

export function OrdersPage() {
  return (
    <AccountShell title="Order History">
      <div className="space-y-4">
        <h1 className="text-xl font-bold text-[var(--text-primary)]">Order History</h1>

        {SAMPLE_ORDERS.map((order) => (
          <div
            key={order.id}
            className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-default)] pb-4">
              <div>
                <p className="font-mono-num text-sm font-bold text-[var(--text-primary)]">
                  {order.id}
                </p>
                <p className="text-xs text-[var(--text-muted)]">Placed on {order.date}</p>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant={order.status === 'Delivered' ? 'success' : 'primary'}>
                  {order.status}
                </Badge>
                <span className="font-mono-num text-base font-bold text-[var(--text-primary)]">
                  {formatPrice(order.total)}
                </span>
              </div>
            </div>

            <ul className="mt-4 space-y-2 text-sm">
              {order.items.map((item) => (
                <li key={item.name} className="flex justify-between gap-4">
                  <span className="text-[var(--text-secondary)]">
                    {item.name} × {item.qty}
                  </span>
                  <span className="font-mono-num font-medium text-[var(--text-primary)]">
                    {formatPrice(item.price * item.qty)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </AccountShell>
  );
}
