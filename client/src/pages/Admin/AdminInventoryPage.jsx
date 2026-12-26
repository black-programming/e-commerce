import { useCallback, useEffect, useState } from 'react';
import { Pagination } from '../../components/common/Pagination';
import { SearchBar } from '../../components/common/SearchBar';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { Modal } from '../../components/ui/Modal';
import { Select } from '../../components/ui/Select';
import { useStore } from '../../context/StoreContext';
import { AdminLayout } from '../../layouts/AdminLayout';
import {
  adjustInventory,
  getInventory,
  getInventoryHistory,
} from '../../services/productService';

export function AdminInventoryPage() {
  const { showToast } = useStore();
  const [items, setItems] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ q: '', stockStatus: 'all', page: 1 });

  const [adjustTarget, setAdjustTarget] = useState(null);
  const [adjustForm, setAdjustForm] = useState({
    stockQuantity: '0',
    lowStockThreshold: '5',
    type: 'RESTOCK',
    reason: '',
  });
  const [adjustError, setAdjustError] = useState('');

  const [historyData, setHistoryData] = useState(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  const loadInventory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getInventory({
        q: filters.q || undefined,
        stockStatus: filters.stockStatus,
        page: filters.page,
        limit: 12,
      });
      setItems(res.data || []);
      setPagination(res.pagination || { page: 1, totalPages: 1 });
    } catch (err) {
      showToast(err.message || 'Unable to load inventory');
    } finally {
      setLoading(false);
    }
  }, [filters, showToast]);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  const openAdjustModal = (inv) => {
    setAdjustTarget(inv);
    setAdjustForm({
      stockQuantity: String(inv.stockQuantity),
      lowStockThreshold: String(inv.lowStockThreshold),
      type: 'RESTOCK',
      reason: '',
    });
    setAdjustError('');
  };

  const handleAdjustSubmit = async (e) => {
    e.preventDefault();
    if (!adjustTarget) return;
    setAdjustError('');
    try {
      await adjustInventory(adjustTarget.productId, {
        stockQuantity: Number(adjustForm.stockQuantity),
        lowStockThreshold: Number(adjustForm.lowStockThreshold),
        type: adjustForm.type,
        reason: adjustForm.reason.trim() || undefined,
      });
      showToast('Inventory updated');
      setAdjustTarget(null);
      loadInventory();
    } catch (err) {
      setAdjustError(err.message || 'Failed to update inventory.');
    }
  };

  const openHistoryModal = async (productId) => {
    setHistoryOpen(true);
    setHistoryData(null);
    try {
      const res = await getInventoryHistory(productId);
      setHistoryData(res.data);
    } catch (err) {
      showToast(err.message || 'Failed to load inventory history');
      setHistoryOpen(false);
    }
  };

  return (
    <AdminLayout title="Inventory Management">
      <div className="space-y-6">
        <div className="grid gap-3 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 md:grid-cols-3">
          <div className="md:col-span-2">
            <SearchBar
              value={filters.q}
              onChange={(val) => setFilters((prev) => ({ ...prev, q: val, page: 1 }))}
              placeholder="Search inventory by product title, SKU, or brand..."
            />
          </div>
          <Select
            aria-label="Filter stock status"
            value={filters.stockStatus}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, stockStatus: e.target.value, page: 1 }))
            }
            options={[
              { value: 'all', label: 'All Stock Levels' },
              { value: 'in_stock', label: 'In Stock' },
              { value: 'low_stock', label: 'Low Stock Warnings' },
              { value: 'out_of_stock', label: 'Out of Stock' },
            ]}
          />
        </div>

        {loading && !items ? (
          <LoadingSpinner label="Loading inventory..." />
        ) : (
          <div className="overflow-x-auto rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)]">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="border-b border-[var(--border-default)] bg-[var(--bg-subtle)] text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Available</th>
                  <th className="px-4 py-3">Threshold</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-default)]">
                {(items || []).map((inv) => {
                  const statusVariant =
                    inv.stockQuantity <= 0
                      ? 'danger'
                      : inv.stockQuantity <= inv.lowStockThreshold
                        ? 'warning'
                        : 'success';
                  const statusLabel =
                    inv.stockQuantity <= 0
                      ? 'Out of Stock'
                      : inv.stockQuantity <= inv.lowStockThreshold
                        ? 'Low Stock'
                        : 'Healthy';

                  return (
                    <tr key={inv.id}>
                      <td className="px-4 py-3 font-medium text-[var(--text-primary)]">
                        {inv.product?.title}
                      </td>
                      <td className="font-mono-num px-4 py-3 text-xs text-[var(--text-secondary)]">
                        {inv.product?.sku}
                      </td>
                      <td className="font-mono-num px-4 py-3 font-bold">{inv.stockQuantity}</td>
                      <td className="font-mono-num px-4 py-3 text-[var(--text-muted)]">
                        {inv.lowStockThreshold}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={statusVariant}>{statusLabel}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <Button variant="outline" size="sm" onClick={() => openAdjustModal(inv)}>
                          Adjust
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openHistoryModal(inv.productId)}
                        >
                          History
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          currentPage={pagination.page}
          totalPages={pagination.totalPages}
          onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
        />
      </div>

      {/* Adjust Stock Modal */}
      <Modal
        isOpen={Boolean(adjustTarget)}
        onClose={() => setAdjustTarget(null)}
        title={`Adjust Stock — ${adjustTarget?.product?.title || ''}`}
      >
        <form onSubmit={handleAdjustSubmit} className="space-y-4">
          {adjustError && (
            <p className="text-xs font-medium text-[var(--color-danger)]">{adjustError}</p>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="New Stock Quantity"
              type="number"
              min="0"
              required
              value={adjustForm.stockQuantity}
              onChange={(e) => setAdjustForm({ ...adjustForm, stockQuantity: e.target.value })}
            />
            <Input
              label="Low-Stock Threshold"
              type="number"
              min="0"
              required
              value={adjustForm.lowStockThreshold}
              onChange={(e) => setAdjustForm({ ...adjustForm, lowStockThreshold: e.target.value })}
            />
          </div>
          <Select
            label="Movement Type"
            value={adjustForm.type}
            onChange={(e) => setAdjustForm({ ...adjustForm, type: e.target.value })}
            options={[
              { value: 'RESTOCK', label: 'Restock' },
              { value: 'ADJUSTMENT', label: 'Manual Adjustment' },
              { value: 'CORRECTION', label: 'Inventory Correction' },
            ]}
          />
          <Input
            label="Reason / Note"
            placeholder="e.g. Received supplier shipment #402"
            value={adjustForm.reason}
            onChange={(e) => setAdjustForm({ ...adjustForm, reason: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setAdjustTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Save Stock
            </Button>
          </div>
        </form>
      </Modal>

      {/* Inventory History Modal */}
      <Modal
        isOpen={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title={`Stock History — ${historyData?.product?.title || ''}`}
        maxWidth="max-w-2xl"
      >
        {!historyData ? (
          <LoadingSpinner label="Loading movement history..." />
        ) : historyData.movements.length === 0 ? (
          <p className="py-6 text-center text-sm text-[var(--text-muted)]">
            No stock movements recorded yet.
          </p>
        ) : (
          <div className="max-h-96 overflow-y-auto divide-y divide-[var(--border-default)] text-sm">
            {historyData.movements.map((m) => (
              <div key={m.id} className="flex items-center justify-between gap-4 py-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant={m.changeAmount >= 0 ? 'success' : 'warning'}>{m.type}</Badge>
                    <span className="font-mono-num text-xs text-[var(--text-muted)]">
                      {m.previousQuantity} → {m.newQuantity}
                    </span>
                  </div>
                  {m.reason && (
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">{m.reason}</p>
                  )}
                </div>
                <div className="text-right">
                  <p className="font-mono-num font-bold">
                    {m.changeAmount > 0 ? `+${m.changeAmount}` : m.changeAmount}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {new Date(m.createdAt).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </AdminLayout>
  );
}
