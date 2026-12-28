import { useCallback, useEffect, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ConfirmationDialog } from '../../components/ui/ConfirmationDialog';
import { Input } from '../../components/ui/Input';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { Modal } from '../../components/ui/Modal';
import { useStore } from '../../context/StoreContext';
import { AdminLayout } from '../../layouts/AdminLayout';
import {
  createAdminCoupon,
  deleteAdminCoupon,
  getAdminCoupons,
  updateAdminCoupon,
} from '../../services/adminCouponService';
import { formatPrice } from '../../utils/formatters';

function todayYmd() {
  return new Date().toISOString().slice(0, 10);
}

function futureYmd(days = 30) {
  return new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
}

const EMPTY_FORM = {
  code: '',
  discountType: 'PERCENTAGE',
  discountValue: '10',
  minOrderAmount: '0',
  maxDiscountAmount: '',
  usageLimit: '',
  startsAt: todayYmd(),
  expiresAt: futureYmd(30),
  isActive: true,
};

export function AdminCouponsPage() {
  const { showToast } = useStore();
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadCoupons = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAdminCoupons();
      setCoupons(res.data || []);
    } catch (err) {
      showToast(err.message || 'Failed to load coupons');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadCoupons();
  }, [loadCoupons]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, startsAt: todayYmd(), expiresAt: futureYmd(30) });
    setModalOpen(true);
  };

  const openEdit = (c) => {
    setEditing(c);
    setForm({
      code: c.code,
      discountType: c.discountType,
      discountValue: String(c.discountValue),
      minOrderAmount: String(c.minOrderAmount ?? 0),
      maxDiscountAmount: c.maxDiscountAmount !== null ? String(c.maxDiscountAmount) : '',
      usageLimit: c.usageLimit !== null ? String(c.usageLimit) : '',
      startsAt: new Date(c.startsAt).toISOString().slice(0, 10),
      expiresAt: new Date(c.expiresAt).toISOString().slice(0, 10),
      isActive: Boolean(c.isActive),
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        code: form.code.trim().toUpperCase(),
        discountType: form.discountType,
        discountValue: Number(form.discountValue),
        minOrderAmount: Number(form.minOrderAmount || 0),
        maxDiscountAmount: form.maxDiscountAmount ? Number(form.maxDiscountAmount) : null,
        usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
        startsAt: form.startsAt,
        expiresAt: form.expiresAt,
        isActive: form.isActive,
      };
      if (editing) {
        await updateAdminCoupon(editing.id, payload);
        showToast('Coupon updated');
      } else {
        await createAdminCoupon(payload);
        showToast('Coupon created');
      }
      setModalOpen(false);
      await loadCoupons();
    } catch (err) {
      showToast(err.message || 'Failed to save coupon');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteAdminCoupon(deleteTarget.id);
      showToast('Coupon deleted');
      setDeleteTarget(null);
      await loadCoupons();
    } catch (err) {
      showToast(err.message || 'Failed to delete coupon');
    }
  };

  return (
    <AdminLayout title="Coupons Management">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <p className="text-sm text-[var(--text-secondary)]">
            {coupons.length} {coupons.length === 1 ? 'coupon' : 'coupons'}
          </p>
          <Button size="sm" onClick={openCreate}>
            + Add Coupon
          </Button>
        </div>

        <div className="overflow-x-auto rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)]">
          {loading ? (
            <div className="p-8">
              <LoadingSpinner label="Loading coupons..." />
            </div>
          ) : coupons.length === 0 ? (
            <p className="p-8 text-center text-sm text-[var(--text-muted)]">No coupons created yet.</p>
          ) : (
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-[var(--border-default)] bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Discount</th>
                  <th className="px-4 py-3">Min Order</th>
                  <th className="px-4 py-3">Usage</th>
                  <th className="px-4 py-3">Expires</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-default)]">
                {coupons.map((c) => (
                  <tr key={c.id} className="hover:bg-[var(--bg-subtle)]/50">
                    <td className="px-4 py-3 font-mono-num font-bold">{c.code}</td>
                    <td className="px-4 py-3 font-mono-num text-xs">
                      {c.discountType === 'PERCENTAGE'
                        ? `${c.discountValue}%${c.maxDiscountAmount ? ` (max ${formatPrice(c.maxDiscountAmount)})` : ''}`
                        : formatPrice(c.discountValue)}
                    </td>
                    <td className="px-4 py-3 font-mono-num text-xs">
                      {formatPrice(c.minOrderAmount)}
                    </td>
                    <td className="px-4 py-3 font-mono-num text-xs">
                      {c.usedCount} / {c.usageLimit ?? '∞'}
                    </td>
                    <td className="px-4 py-3 font-mono-num text-xs text-[var(--text-muted)]">
                      {new Date(c.expiresAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={c.isActive ? 'success' : 'default'}>
                        {c.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <Button variant="outline" size="sm" onClick={() => openEdit(c)}>
                        Edit
                      </Button>
                      <Button variant="danger" size="sm" onClick={() => setDeleteTarget(c)}>
                        Delete
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Coupon' : 'Add Coupon'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Coupon Code *"
              required
              placeholder="WELCOME10"
              value={form.code}
              onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
            />
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Discount Type *
              </label>
              <select
                value={form.discountType}
                onChange={(e) => setForm((f) => ({ ...f, discountType: e.target.value }))}
                className="w-full rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
              >
                <option value="PERCENTAGE">Percentage (%)</option>
                <option value="FIXED">Fixed Amount (INR)</option>
              </select>
            </div>
            <Input
              label="Discount Value *"
              type="number"
              step="0.01"
              min="0.01"
              required
              value={form.discountValue}
              onChange={(e) => setForm((f) => ({ ...f, discountValue: e.target.value }))}
            />
            <Input
              label="Min Order Amount (INR)"
              type="number"
              step="0.01"
              min="0"
              value={form.minOrderAmount}
              onChange={(e) => setForm((f) => ({ ...f, minOrderAmount: e.target.value }))}
            />
            <Input
              label="Max Discount (optional)"
              type="number"
              step="0.01"
              min="0.01"
              value={form.maxDiscountAmount}
              onChange={(e) => setForm((f) => ({ ...f, maxDiscountAmount: e.target.value }))}
            />
            <Input
              label="Usage Limit (blank = unlimited)"
              type="number"
              min="1"
              value={form.usageLimit}
              onChange={(e) => setForm((f) => ({ ...f, usageLimit: e.target.value }))}
            />
            <Input
              label="Start Date *"
              type="date"
              required
              value={form.startsAt}
              onChange={(e) => setForm((f) => ({ ...f, startsAt: e.target.value }))}
            />
            <Input
              label="Expiry Date *"
              type="date"
              required
              value={form.expiresAt}
              onChange={(e) => setForm((f) => ({ ...f, expiresAt: e.target.value }))}
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
            />
            Active
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" isLoading={saving}>
              {editing ? 'Update' : 'Create'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmationDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Coupon"
        message={`Delete coupon "${deleteTarget?.code}"?`}
        confirmLabel="Delete"
      />
    </AdminLayout>
  );
}
