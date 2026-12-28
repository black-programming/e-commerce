import { useCallback, useEffect, useState } from 'react';
import { PlusIcon } from '../../assets/icons/Icons';
import { AddressList } from '../../components/address/AddressList';
import { AddressModal } from '../../components/address/AddressModal';
import { Button } from '../../components/ui/Button';
import { ConfirmationDialog } from '../../components/ui/ConfirmationDialog';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { useStore } from '../../context/StoreContext';
import {
  createAddress,
  deleteAddress,
  getAddresses,
  setDefaultAddress,
  updateAddress,
} from '../../services/addressService';
import { AccountShell } from './AccountShell';

export function AddressesPage() {
  const { showToast } = useStore();
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadAddresses = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getAddresses();
      setAddresses(res.data || []);
    } catch (err) {
      setError(err.message || 'Unable to load saved addresses.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

  const handleOpenAdd = () => {
    setEditingAddress(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (addr) => {
    setEditingAddress(addr);
    setModalOpen(true);
  };

  const handleSave = async (payload) => {
    setSubmitting(true);
    setError('');
    try {
      if (editingAddress) {
        await updateAddress(editingAddress.id, payload);
        showToast('Address updated');
      } else {
        await createAddress(payload);
        showToast('Address saved');
      }
      setModalOpen(false);
      setEditingAddress(null);
      await loadAddresses();
    } catch (err) {
      setError(err.message || 'Failed to save address.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSetDefault = async (addressId) => {
    try {
      await setDefaultAddress(addressId);
      showToast('Default address updated');
      await loadAddresses();
    } catch (err) {
      showToast(err.message || 'Failed to set default address');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteAddress(deleteTarget.id);
      showToast('Address deleted');
      setDeleteTarget(null);
      await loadAddresses();
    } catch (err) {
      showToast(err.message || 'Failed to delete address');
    }
  };

  return (
    <AccountShell title="Addresses">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-[var(--text-primary)]">Saved Addresses</h1>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Manage your delivery locations for faster checkout.
            </p>
          </div>
          <Button size="sm" onClick={handleOpenAdd}>
            <PlusIcon className="h-4 w-4" />
            <span>Add Address</span>
          </Button>
        </div>

        {error && (
          <div className="flex items-center justify-between gap-4 rounded-[var(--radius-md)] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
            <span>{error}</span>
            <Button variant="outline" size="sm" onClick={loadAddresses}>
              Retry
            </Button>
          </div>
        )}

        {loading ? (
          <LoadingSpinner label="Loading saved addresses..." />
        ) : (
          <AddressList
            addresses={addresses}
            onEdit={handleOpenEdit}
            onDelete={setDeleteTarget}
            onSetDefault={handleSetDefault}
            onAddNew={handleOpenAdd}
          />
        )}
      </div>

      <AddressModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingAddress(null);
        }}
        initialAddress={editingAddress}
        onSubmit={handleSave}
        submitting={submitting}
      />

      <ConfirmationDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Address"
        message={`Remove the address for "${deleteTarget?.fullName}"?`}
        confirmLabel="Delete"
      />
    </AccountShell>
  );
}
