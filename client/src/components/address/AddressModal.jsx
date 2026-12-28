import { Modal } from '../ui/Modal';
import { AddressForm } from './AddressForm';

export function AddressModal({
  isOpen,
  onClose,
  initialAddress = null,
  onSubmit,
  submitting = false,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialAddress ? 'Edit Address' : 'Add New Address'}
      maxWidth="max-w-xl"
    >
      <AddressForm
        initialAddress={initialAddress}
        onSubmit={onSubmit}
        onCancel={onClose}
        submitting={submitting}
      />
    </Modal>
  );
}
