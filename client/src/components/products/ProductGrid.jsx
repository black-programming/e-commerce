import { ProductCard } from './ProductCard';
import { ProductEmptyState } from './ProductEmptyState';
import { ProductGridSkeleton } from './ProductSkeleton';

export function ProductGrid({
  products = [],
  loading = false,
  onQuickView,
  emptyTitle,
  emptyDescription,
  onResetFilters,
}) {
  if (loading) {
    return <ProductGridSkeleton count={8} />;
  }

  if (products.length === 0) {
    return (
      <ProductEmptyState
        title={emptyTitle}
        description={emptyDescription}
        onAction={onResetFilters}
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} onQuickView={onQuickView} />
      ))}
    </div>
  );
}
