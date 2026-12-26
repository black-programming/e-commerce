import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { EyeIcon, PackageIcon, PlusIcon, TrashIcon } from '../../assets/icons/Icons';
import { Pagination } from '../../components/common/Pagination';
import { SearchBar } from '../../components/common/SearchBar';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ConfirmationDialog } from '../../components/ui/ConfirmationDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { Select } from '../../components/ui/Select';
import { useStore } from '../../context/StoreContext';
import { AdminLayout } from '../../layouts/AdminLayout';
import { getCategories } from '../../services/categoryService';
import {
  deleteProduct,
  getProducts,
  getProductStats,
  updateProductStatus,
} from '../../services/productService';
import { formatPrice } from '../../utils/formatters';

export function AdminProductsPage() {
  const { showToast } = useStore();
  const navigate = useNavigate();

  const [products, setProducts] = useState(null);
  const [stats, setStats] = useState(null);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    q: '',
    category: '',
    status: 'all',
    stockStatus: 'all',
    sort: 'newest',
    page: 1,
  });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [prodRes, statsRes] = await Promise.all([
        getProducts({
          q: filters.q || undefined,
          category: filters.category || undefined,
          status: filters.status,
          stockStatus: filters.stockStatus,
          sort: filters.sort,
          page: filters.page,
          limit: 10,
        }),
        getProductStats(),
      ]);
      setProducts(prodRes.data || []);
      setPagination(prodRes.pagination || { page: 1, totalPages: 1, total: 0 });
      setStats(statsRes.data || null);
    } catch (err) {
      setError(err.message || 'Unable to load products.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    getCategories({ includeInactive: true })
      .then((res) => setCategories(res.data || []))
      .catch(() => {});
  }, []);

  const handleToggleStatus = async (product) => {
    try {
      await updateProductStatus(product.id, !product.isActive);
      showToast(`Product marked as ${!product.isActive ? 'Active' : 'Inactive'}`);
      loadData();
    } catch (err) {
      showToast(err.message || 'Failed to update status');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteProduct(deleteTarget.id);
      showToast(`Deleted "${deleteTarget.title}"`);
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      showToast(err.message || 'Failed to delete product');
    }
  };

  return (
    <AdminLayout title="Product Management">
      <div className="space-y-6">
        {/* Top Action & Stats */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-[var(--text-primary)]">Catalog Overview</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Manage products, pricing, variants, and availability.
            </p>
          </div>
          <Link to="/admin/products/new">
            <Button>
              <PlusIcon className="h-4 w-4" />
              <span>Add Product</span>
            </Button>
          </Link>
        </div>

        {/* KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { label: 'Total Products', value: stats?.totalProducts ?? '—' },
            { label: 'Active', value: stats?.activeProducts ?? '—' },
            { label: 'Inactive', value: stats?.inactiveProducts ?? '—' },
            { label: 'Low Stock', value: stats?.lowStockProducts ?? '—' },
            { label: 'Out of Stock', value: stats?.outOfStockProducts ?? '—' },
          ].map((card) => (
            <div
              key={card.label}
              className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4"
            >
              <p className="text-xs font-medium text-[var(--text-muted)] uppercase">{card.label}</p>
              <p className="font-mono-num mt-1 text-2xl font-bold text-[var(--text-primary)]">
                {card.value}
              </p>
            </div>
          ))}
        </div>

        {/* Filters Toolbar */}
        <div className="grid gap-3 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 md:grid-cols-5">
          <div className="md:col-span-2">
            <SearchBar
              value={filters.q}
              onChange={(val) => setFilters((prev) => ({ ...prev, q: val, page: 1 }))}
              placeholder="Search by name, SKU, or brand..."
            />
          </div>
          <Select
            aria-label="Filter by category"
            value={filters.category}
            onChange={(e) => setFilters((prev) => ({ ...prev, category: e.target.value, page: 1 }))}
            options={[
              { value: '', label: 'All Categories' },
              ...categories.map((c) => ({ value: c.id, label: c.name })),
            ]}
          />
          <Select
            aria-label="Filter by status"
            value={filters.status}
            onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value, page: 1 }))}
            options={[
              { value: 'all', label: 'Status: All' },
              { value: 'active', label: 'Active Only' },
              { value: 'inactive', label: 'Inactive Only' },
            ]}
          />
          <Select
            aria-label="Sort products"
            value={filters.sort}
            onChange={(e) => setFilters((prev) => ({ ...prev, sort: e.target.value, page: 1 }))}
            options={[
              { value: 'newest', label: 'Newest First' },
              { value: 'oldest', label: 'Oldest First' },
              { value: 'name_asc', label: 'Name: A → Z' },
              { value: 'name_desc', label: 'Name: Z → A' },
              { value: 'price_asc', label: 'Price: Low → High' },
              { value: 'price_desc', label: 'Price: High → Low' },
            ]}
          />
        </div>

        {error && (
          <div className="rounded-[var(--radius-md)] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
            {error}
          </div>
        )}

        {/* Product Table */}
        {loading && !products ? (
          <LoadingSpinner label="Loading catalog..." />
        ) : !products || products.length === 0 ? (
          <EmptyState
            icon={<PackageIcon className="h-6 w-6" />}
            title="No products match your filters"
            description="Add a new product or clear your search/filter selections."
            actionLabel="Add Product"
            onAction={() => navigate('/admin/products/new')}
          />
        ) : (
          <div className="overflow-x-auto rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)]">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-[var(--border-default)] bg-[var(--bg-subtle)] text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-default)]">
                {products.map((product) => {
                  const qty = product.inventory?.stockQuantity ?? 0;
                  const threshold = product.inventory?.lowStockThreshold ?? 5;
                  const primaryImg = product.images?.[0]?.url;

                  return (
                    <tr key={product.id} className="hover:bg-[var(--bg-subtle)]/50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 shrink-0 overflow-hidden rounded-[var(--radius-sm)] bg-[var(--bg-subtle)] flex items-center justify-center">
                            {primaryImg ? (
                              <img
                                src={primaryImg}
                                alt={product.title}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <PackageIcon className="h-4 w-4 text-[var(--text-muted)]" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate max-w-52 font-semibold text-[var(--text-primary)]">
                              {product.title}
                            </p>
                            {product.brand && (
                              <p className="text-xs text-[var(--text-muted)]">{product.brand}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="font-mono-num px-4 py-3 text-xs text-[var(--text-secondary)]">
                        {product.sku}
                      </td>
                      <td className="px-4 py-3 text-[var(--text-secondary)]">
                        {product.category?.name || '—'}
                      </td>
                      <td className="font-mono-num px-4 py-3 font-semibold text-[var(--text-primary)]">
                        {formatPrice(Number(product.price))}
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            qty <= 0 ? 'danger' : qty <= threshold ? 'warning' : 'success'
                          }
                        >
                          <span className="font-mono-num">{qty}</span>
                          <span>{qty <= 0 ? 'Out' : qty <= threshold ? 'Low' : 'In'}</span>
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(product)}
                          className="cursor-pointer"
                          title="Toggle active status"
                        >
                          <Badge variant={product.isActive ? 'success' : 'default'}>
                            {product.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </button>
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--text-muted)]">
                        {new Date(product.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            to={`/admin/products/${product.id}`}
                            aria-label={`View ${product.title}`}
                            className="rounded p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                          >
                            <EyeIcon className="h-4 w-4" />
                          </Link>
                          <Link
                            to={`/admin/products/${product.id}/edit`}
                            className="rounded px-2 py-1 text-xs font-medium text-[var(--color-primary)] hover:bg-[var(--color-primary-soft)]"
                          >
                            Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(product)}
                            aria-label={`Delete ${product.title}`}
                            className="rounded p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--color-danger)] cursor-pointer"
                          >
                            <TrashIcon className="h-4 w-4" />
                          </button>
                        </div>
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

      <ConfirmationDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Product"
        message={`Soft-delete "${deleteTarget?.title}"? Historical order records will remain intact.`}
        confirmLabel="Delete Product"
      />
    </AdminLayout>
  );
}
