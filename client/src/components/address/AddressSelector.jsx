import { MapPinIcon } from '../../assets/icons/Icons';
import { EmptyState } from '../ui/EmptyState';
import { AddressCard } from './AddressCard';

export function AddressSelector({
  addresses = [],
  selectedId,
  onSelect,
  onEdit,
  onSetDefault,
  onAddNew,
}) {
  if (addresses.length === 0) {
    return (
      <EmptyState
        icon={<MapPinIcon className="h-6 w-6" />}
        title="No delivery address found"
        description="Add a delivery address to continue checkout validation."
        actionLabel="Add New Address"
        onAction={onAddNew}
      />
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {addresses.map((addr) => (
        <AddressCard
          key={addr.id}
          address={addr}
          isSelected={selectedId === addr.id}
          onSelect={onSelect}
          onEdit={onEdit}
          onSetDefault={onSetDefault}
        />
      ))}
    </div>
  );
}
