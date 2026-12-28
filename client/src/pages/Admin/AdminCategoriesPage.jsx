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
  createCategory,
  deleteCategory,
  getCategories,
  updateCategory,
} from '../../services/categoryService';

const EMPTY_FORM = { name: '', slug: '', description: '', isActive: true };

export function AdminCategoriesPage() {
  const { showToast } = useStore();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getCategories({ includeInactive: true });
      setCategories(res.data || []);
    } catch (err) {
      showToast(err.message || 'Failed to load categories');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditing(cat);
    setForm({
      name: cat.name || '',
      slug: cat.slug || '',
      description: cat.description || '',
      isActive: Boolean(cat.isActive),
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        ...(form.slug.trim() ? { slug: form.slug.trim() } : {}),
        description: form.description.trim() || undefined,
        isActive: form.isActive,
      };
      if (editing) {
        await updateCategory(editing.id, payload);
        showToast('Category updated');
      } else {
        await createCategory(payload);
        showToast('Category created');
      }
      setModalOpen(false);
      await loadCategories();
    } catch (err) {
      showToast(err.message || 'Failed to save category');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteCategory(deleteTarget.id);
      showToast('Category deleted');
      setDeleteTarget(null);
      await loadCategories();
    } catch (err) {
      showToast(err.message || 'Cannot delete category');
    }
  };

  return (
    <AdminLayout title="Categories Management">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <p className="text-sm text-[var(--text-secondary)]">
            {categories.length} {categories.length === 1 ? 'category' : 'categories'}
          </p>
          <Button size="sm" onClick={openCreate}>
            + Add Category
          </Button>
        </div>

        <div className="overflow-x-auto rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)]">
          {loading ? (
            <div className="p-8">
              <LoadingSpinner label="Loading categories..." />
            </div>
          ) : categories.length === 0 ? (
            <p className="p-8 text-center text-sm text-[var(--text-muted)]">No categories yet.</p>
          ) : (
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="border-b border-[var(--border-default)] bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Slug</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-default)]">
                {categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-[var(--bg-subtle)]/50">
                    <td className="px-4 py-3 font-medium text-[var(--text-primary)]">{cat.name}</td>
                    <td className="px-4 py-3 font-mono-num text-xs text-[var(--text-muted)]">
                      {cat.slug}
                    </td>
                    <td className="max-w-xs truncate px-4 py-3 text-xs text-[var(--text-secondary)]">
                      {cat.description || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={cat.isActive ? 'success' : 'default'}>
                        {cat.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <Button variant="outline" size="sm" onClick={() => openEdit(cat)}>
                        Edit
                      </Button>
                      <Button variant="danger" size="sm" onClick={() => setDeleteTarget(cat)}>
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
        title={editing ? 'Edit Category' : 'Add Category'}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Category Name *"
            required
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          />
          <Input
            label="Slug (optional)"
            placeholder="auto-generated if blank"
            value={form.slug}
            onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
          />
          <Input
            label="Description"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          />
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
        title="Delete Category"
        message={`Delete category "${deleteTarget?.name}"? Categories with existing products cannot be deleted.`}
        confirmLabel="Delete"
      />
    </AdminLayout>
  );
}
