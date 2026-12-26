import { useState } from 'react';
import { PlusIcon, TrashIcon } from '../../assets/icons/Icons';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ConfirmationDialog } from '../../components/ui/ConfirmationDialog';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { SAMPLE_ADDRESSES } from '../../utils/mockData';
import { AccountShell } from './AccountShell';

export function AddressesPage() {
  const [addresses, setAddresses] = useState(SAMPLE_ADDRESSES);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [newAddr, setNewAddr] = useState({
    label: 'Home',
    fullName: '',
    phone: '',
    line1: '',
    city: '',
    state: '',
    postalCode: '',
  });

  const handleAddAddress = (e) => {
    e.preventDefault();
    if (!newAddr.fullName || !newAddr.line1 || !newAddr.city) return;
    setAddresses((prev) => [
      ...prev,
      { ...newAddr, id: `addr-${Date.now()}`, isDefault: prev.length === 0 },
    ]);
    setNewAddr({
      label: 'Home',
      fullName: '',
      phone: '',
      line1: '',
      city: '',
      state: '',
      postalCode: '',
    });
    setModalOpen(false);
  };

  return (
    <AccountShell title="Addresses">
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-[var(--text-primary)]">Saved Addresses</h1>
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <PlusIcon className="h-4 w-4" />
            <span>Add Address</span>
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className="flex flex-col justify-between rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold tracking-wide text-[var(--color-primary)] uppercase">
                    {addr.label}
                  </span>
                  {addr.isDefault && <Badge variant="success">Default</Badge>}
                </div>
                <p className="mt-2 text-sm font-semibold text-[var(--text-primary)]">
                  {addr.fullName}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {addr.line1}, {addr.city}, {addr.state} – {addr.postalCode}
                </p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">{addr.phone}</p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[var(--border-default)] pt-3">
                {!addr.isDefault ? (
                  <button
                    type="button"
                    onClick={() =>
                      setAddresses((prev) =>
                        prev.map((a) => ({ ...a, isDefault: a.id === addr.id }))
                      )
                    }
                    className="text-xs font-medium text-[var(--color-primary)] hover:underline cursor-pointer"
                  >
                    Set as default
                  </button>
                ) : (
                  <span className="text-xs text-[var(--text-muted)]">Primary shipping</span>
                )}

                <button
                  type="button"
                  onClick={() => setDeleteTarget(addr)}
                  aria-label="Delete address"
                  className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--color-danger)] cursor-pointer"
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Add New Address">
        <form onSubmit={handleAddAddress} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Label (e.g. Home, Office)"
              value={newAddr.label}
              onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })}
            />
            <Input
              label="Full Name"
              required
              value={newAddr.fullName}
              onChange={(e) => setNewAddr({ ...newAddr, fullName: e.target.value })}
            />
          </div>
          <Input
            label="Phone"
            required
            value={newAddr.phone}
            onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })}
          />
          <Input
            label="Street Address"
            required
            value={newAddr.line1}
            onChange={(e) => setNewAddr({ ...newAddr, line1: e.target.value })}
          />
          <div className="grid gap-3 sm:grid-cols-3">
            <Input
              label="City"
              required
              value={newAddr.city}
              onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
            />
            <Input
              label="State"
              required
              value={newAddr.state}
              onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })}
            />
            <Input
              label="Postal Code"
              required
              value={newAddr.postalCode}
              onChange={(e) => setNewAddr({ ...newAddr, postalCode: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Save Address
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmationDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            setAddresses((prev) => prev.filter((a) => a.id !== deleteTarget.id));
          }
        }}
        title="Delete Address"
        message="Are you sure you want to remove this saved address?"
        confirmLabel="Delete"
      />
    </AccountShell>
  );
}
