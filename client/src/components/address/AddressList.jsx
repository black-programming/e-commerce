import { MapPinIcon } from '../../assets/icons/Icons';
import { EmptyState } from '../ui/EmptyState';
import { AddressCard } from './AddressCard';

export function AddressList({
  addresses = [],
  onEdit,
  onDelete,
  onSetDefault,
  onAddNew,
}) {
  if (addresses.length === 0) {
    return (
      <EmptyState
        icon={<MapPinIcon className="h-6 w-6" />}
        title="No saved addresses yet"
        description="Add a shipping address for faster and easier checkout."
        actionLabel={onAddNew ? 'Add Address' : undefined}
        onAction={onAddNew}
      />
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {addresses.map((addr) => (
        <AddressCard
          key={addr.id}
          address={addr}
          onEdit={onEdit}
          onDelete={onDelete}
          onSetDefault={onSetDefault}
        />
      ))}
    </div>
  );
}
