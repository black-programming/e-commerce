import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { AdminLayout } from '../../layouts/AdminLayout';
import { getProductById } from '../../services/productService';
import { formatPrice } from '../../utils/formatters';

export function AdminProductDetailPage() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getProductById(id)
      .then((res) => setProduct(res.data))
      .catch((err) => setError(err.message || 'Unable to load product.'))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <AdminLayout title="Product Details">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex items-center justify-between">
          <Link
            to="/admin/products"
            className="text-sm font-medium text-[var(--color-primary)] hover:underline"
          >
            ← Back to Products
          </Link>
          {product && (
            <Link to={`/admin/products/${product.id}/edit`}>
              <Button size="sm">Edit Product</Button>
            </Link>
          )}
        </div>

        {loading ? (
          <LoadingSpinner label="Loading product..." />
        ) : error ? (
          <div className="rounded-[var(--radius-md)] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {error}
          </div>
        ) : product ? (
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-4 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-5">
              {product.images?.length > 0 ? (
                <div className="grid grid-cols-2 gap-3">
                  {product.images.map((img) => (
                    <img
                      key={img.id}
                      src={img.url}
                      alt={img.altText || product.title}
                      className="aspect-square w-full rounded-[var(--radius-sm)] object-cover bg-[var(--bg-subtle)]"
                    />
                  ))}
                </div>
              ) : (
                <p className="py-10 text-center text-xs text-[var(--text-muted)]">
                  No images uploaded yet.
                </p>
              )}
            </div>

            <div className="space-y-6 lg:col-span-2">
              <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-6">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={product.isActive ? 'success' : 'default'}>
                    {product.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                  {product.isFeatured && <Badge variant="primary">Featured</Badge>}
                  <span className="font-mono-num text-xs text-[var(--text-muted)]">
                    SKU: {product.sku}
                  </span>
                </div>

                <h2 className="mt-2 text-2xl font-bold text-[var(--text-primary)]">
                  {product.title}
                </h2>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Category: {product.category?.name} • Brand: {product.brand || '—'}
                </p>

                <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {product.description}
                </p>

                <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-[var(--border-default)] pt-4 text-sm sm:grid-cols-4">
                  <div>
                    <dt className="text-xs text-[var(--text-muted)]">Selling Price</dt>
                    <dd className="font-mono-num font-bold text-[var(--text-primary)]">
                      {formatPrice(Number(product.price))}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--text-muted)]">Cost Price</dt>
                    <dd className="font-mono-num font-medium">
                      {product.costPrice ? formatPrice(Number(product.costPrice)) : '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--text-muted)]">Available Stock</dt>
                    <dd className="font-mono-num font-bold">
                      {product.inventory?.stockQuantity ?? 0}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--text-muted)]">Low-Stock Threshold</dt>
                    <dd className="font-mono-num">{product.inventory?.lowStockThreshold ?? 5}</dd>
                  </div>
                </dl>
              </section>

              {product.variants?.length > 0 && (
                <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-6">
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    Variants ({product.variants.length})
                  </h3>
                  <div className="mt-3 divide-y divide-[var(--border-default)] text-sm">
                    {product.variants.map((v) => (
                      <div key={v.id} className="flex items-center justify-between py-2">
                        <div>
                          <p className="font-medium text-[var(--text-primary)]">{v.name}</p>
                          <p className="font-mono-num text-xs text-[var(--text-muted)]">{v.sku}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-mono-num font-semibold">
                            {formatPrice(Number(v.price))}
                          </p>
                          <p className="text-xs text-[var(--text-muted)]">
                            Stock: {v.stockQuantity}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </AdminLayout>
  );
}
