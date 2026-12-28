import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CheckIcon,
  MinusIcon,
  PlusIcon,
  ShoppingBagIcon,
  StarIcon,
} from '../../assets/icons/Icons';
import { Breadcrumb } from '../../components/common/Breadcrumb';
import { SectionHeading } from '../../components/common/SectionHeading';
import { ProductEmptyState } from '../../components/products/ProductEmptyState';
import { ProductGrid } from '../../components/products/ProductGrid';
import { ProductReviewsSection } from '../../components/products/ProductReviewsSection';
import { ProductDetailSkeleton } from '../../components/products/ProductSkeleton';
import { QuickViewModal } from '../../components/products/QuickViewModal';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { MainLayout } from '../../layouts/MainLayout';
import { recordRecentlyViewedApi } from '../../services/engagementService';
import { getProductById, getRelatedProducts } from '../../services/productService';
import { formatPrice } from '../../utils/formatters';
import { adaptProduct, FALLBACK_PRODUCT_IMAGE } from '../../utils/productAdapter';

export function ProductDetailsPage() {
  const { id } = useParams();
  const { isAuthenticated } = useAuth();
  const { addToCart, pendingIds } = useCart();

  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  const loadProduct = useCallback(async () => {
    setLoading(true);
    setError('');
    setSelectedImage(0);
    setSelectedVariant(null);
    setQuantity(1);
    try {
      const [prodRes, relRes] = await Promise.all([
        getProductById(id),
        getRelatedProducts(id, 4).catch(() => ({ data: [] })),
      ]);
      const adapted = adaptProduct(prodRes.data);
      setProduct(adapted);
      if (adapted?.variants?.length > 0) {
        setSelectedVariant(adapted.variants[0]);
      }
      setRelatedProducts((relRes.data || []).map(adaptProduct));
    } catch (err) {
      setProduct(null);
      setError(err.message || 'Product not found or currently unavailable.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  useEffect(() => {
    if (isAuthenticated && product?.id) {
      recordRecentlyViewedApi(product.id).catch(() => {});
    }
  }, [isAuthenticated, product?.id]);

  const activePrice = selectedVariant ? Number(selectedVariant.price) : product?.price || 0;
  const activeStock = selectedVariant ? selectedVariant.stockQuantity : product?.stockQuantity || 0;
  const activeSku = selectedVariant ? selectedVariant.sku : product?.sku || '';

  return (
    <MainLayout>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {loading ? (
          <ProductDetailSkeleton />
        ) : error || !product ? (
          <div className="py-10">
            <ProductEmptyState
              title="Product Unavailable"
              description={error || 'This product may have been removed or is no longer active.'}
              actionLabel="Browse Catalog"
              onAction={() => {}}
            />
            <div className="mt-4 flex justify-center gap-3">
              <Link to="/shop">
                <Button>Back to Shop</Button>
              </Link>
              <Button variant="outline" onClick={loadProduct}>
                Retry
              </Button>
            </div>
          </div>
        ) : (
          <>
            <Breadcrumb
              items={[
                { label: 'Home', to: '/' },
                { label: 'Shop', to: '/shop' },
                ...(product.categorySlug
                  ? [{ label: product.categoryName, to: `/category/${product.categorySlug}` }]
                  : []),
                { label: product.title },
              ]}
            />

            <div className="grid gap-10 lg:grid-cols-2">
              {/* Image Gallery */}
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => setZoomOpen(true)}
                  aria-label="Zoom product image"
                  className="block w-full overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--bg-subtle)] cursor-zoom-in"
                >
                  <img
                    src={product.gallery[selectedImage] || product.image}
                    alt={product.title}
                    onError={(e) => {
                      e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
                    }}
                    className="aspect-square w-full object-cover"
                  />
                </button>

                {product.gallery.length > 1 && (
                  <div className="flex flex-wrap gap-3">
                    {product.gallery.map((img, idx) => (
                      <button
                        key={`${product.id}-img-${idx}`}
                        type="button"
                        onClick={() => setSelectedImage(idx)}
                        aria-label={`View image ${idx + 1}`}
                        className={`h-20 w-20 overflow-hidden rounded-[var(--radius-md)] border-2 bg-[var(--bg-subtle)] transition cursor-pointer ${
                          selectedImage === idx
                            ? 'border-[var(--color-primary)]'
                            : 'border-[var(--border-default)] opacity-75 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={img}
                          alt=""
                          onError={(e) => {
                            e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
                          }}
                          className="h-full w-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Product Details */}
              <div className="flex flex-col">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-xs font-semibold tracking-wider text-[var(--color-primary)] uppercase">
                    {product.brand}
                  </span>
                  <Badge variant={activeStock > 0 ? 'success' : 'danger'}>
                    {activeStock > 0 ? `In Stock (${activeStock} available)` : 'Out of Stock'}
                  </Badge>
                  <span className="font-mono-num text-xs text-[var(--text-muted)]">
                    SKU: {activeSku}
                  </span>
                </div>

                <h1 className="mt-2 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                  {product.title}
                </h1>

                {product.rating > 0 && (
                  <div className="mt-3 flex items-center gap-2 text-sm">
                    <div className="flex items-center gap-1 text-amber-500">
                      <StarIcon className="h-4 w-4" />
                      <span className="font-semibold text-[var(--text-primary)]">
                        {product.rating.toFixed(1)}
                      </span>
                    </div>
                    <span className="text-[var(--text-muted)]">
                      ({product.reviewCount} reviews)
                    </span>
                  </div>
                )}

                <div className="mt-6 flex items-baseline gap-3 border-y border-[var(--border-default)] py-5">
                  <span className="font-mono-num text-3xl font-bold text-[var(--text-primary)]">
                    {formatPrice(activePrice)}
                  </span>
                  {product.compareAtPrice && product.compareAtPrice > activePrice && (
                    <>
                      <span className="font-mono-num text-base text-[var(--text-muted)] line-through">
                        {formatPrice(product.compareAtPrice)}
                      </span>
                      <Badge variant="primary">Save {product.discountPercent}%</Badge>
                    </>
                  )}
                </div>

                <p className="mt-5 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
                  {product.description}
                </p>

                {/* Optional Variant Selector */}
                {product.variants.length > 0 && (
                  <div className="mt-6 space-y-2.5">
                    <p className="text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                      Select Variant
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {product.variants.map((variant) => {
                        const isSelected = selectedVariant?.id === variant.id;
                        return (
                          <button
                            key={variant.id}
                            type="button"
                            onClick={() => {
                              setSelectedVariant(variant);
                              setQuantity(1);
                            }}
                            className={`rounded-[var(--radius-sm)] border px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                              isSelected
                                ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                                : 'border-[var(--border-strong)] text-[var(--text-secondary)] hover:border-[var(--text-primary)]'
                            }`}
                          >
                            {variant.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Quantity Selector & Add to Cart */}
                <div className="mt-7 space-y-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="inline-flex items-center rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-surface)]">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        disabled={activeStock === 0 || quantity <= 1}
                        aria-label="Decrease quantity"
                        className="p-3 text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
                      >
                        <MinusIcon className="h-4 w-4" />
                      </button>
                      <span className="font-mono-num min-w-10 text-center text-sm font-semibold">
                        {activeStock === 0 ? 0 : quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.min(activeStock, q + 1))}
                        disabled={activeStock === 0 || quantity >= activeStock}
                        aria-label="Increase quantity"
                        className="p-3 text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
                      >
                        <PlusIcon className="h-4 w-4" />
                      </button>
                    </div>

                    <Button
                      size="lg"
                      disabled={activeStock === 0 || pendingIds.has(product.id)}
                      onClick={async () => {
                        const ok = await addToCart(product, quantity);
                        if (ok) {
                          setAddedFeedback(true);
                          setTimeout(() => setAddedFeedback(false), 1200);
                        }
                      }}
                      className="flex-1 min-w-44"
                    >
                      {addedFeedback ? (
                        <>
                          <CheckIcon className="h-4 w-4" />
                          <span>Added to Cart</span>
                        </>
                      ) : (
                        <>
                          <ShoppingBagIcon className="h-4 w-4" />
                          <span>
                            {pendingIds.has(product.id)
                              ? 'Adding...'
                              : activeStock === 0
                                ? 'Out of Stock'
                                : 'Add to Cart'}
                          </span>
                        </>
                      )}
                    </Button>
                  </div>

                  <p className="text-xs text-[var(--text-muted)]">
                    {activeStock > 0
                      ? product.isLowStock
                        ? `Low stock — only ${activeStock} unit(s) remaining.`
                        : 'Ready to ship within 24 hours.'
                      : 'Currently out of stock.'}
                  </p>
                </div>

                {/* Specifications */}
                {product.specs.length > 0 && (
                  <div className="mt-8 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-5">
                    <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                      Specifications
                    </h2>
                    <dl className="mt-3 divide-y divide-[var(--border-default)] text-sm">
                      {product.specs.map((spec) => (
                        <div key={spec.label} className="flex justify-between gap-4 py-2.5">
                          <dt className="text-[var(--text-muted)]">{spec.label}</dt>
                          <dd className="text-right font-medium text-[var(--text-primary)]">
                            {spec.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}

                {product.tags.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {product.tags.map((tag) => (
                      <Badge key={tag}>#{tag}</Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Related Products */}
            <ProductReviewsSection productId={product.id} />

            <section className="mt-16">
              <SectionHeading
                eyebrow="More in this collection"
                title="Related Products"
                actionLabel="Browse Shop"
                actionTo="/shop"
              />
              {relatedProducts.length > 0 ? (
                <ProductGrid products={relatedProducts} onQuickView={setQuickViewProduct} />
              ) : (
                <ProductEmptyState
                  title="No related products yet"
                  description="Explore the full catalog to discover more items."
                  actionLabel="Browse All Products"
                  onAction={() => {}}
                />
              )}
            </section>
          </>
        )}
      </div>

      <Modal
        isOpen={zoomOpen}
        onClose={() => setZoomOpen(false)}
        title={product?.title || 'Product Image'}
        maxWidth="max-w-3xl"
      >
        <img
          src={product?.gallery[selectedImage] || product?.image || FALLBACK_PRODUCT_IMAGE}
          alt={product?.title || ''}
          onError={(e) => {
            e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
          }}
          className="mx-auto max-h-[70vh] w-full rounded-[var(--radius-md)] bg-[var(--bg-subtle)] object-contain"
        />
      </Modal>

      <QuickViewModal
        product={quickViewProduct}
        isOpen={Boolean(quickViewProduct)}
        onClose={() => setQuickViewProduct(null)}
      />
    </MainLayout>
  );
}
