import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { HeartIcon } from '../../assets/icons/Icons';
import { ProductGrid } from '../../components/products/ProductGrid';
import { QuickViewModal } from '../../components/products/QuickViewModal';
import { EmptyState } from '../../components/ui/EmptyState';
import { useStore } from '../../context/StoreContext';
import { PRODUCTS } from '../../utils/mockData';
import { AccountShell } from './AccountShell';

export function WishlistPage() {
  const { wishlistIds } = useStore();
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const navigate = useNavigate();

  const savedProducts = PRODUCTS.filter((p) => wishlistIds.includes(p.id));

  return (
    <AccountShell title="Wishlist">
      <div className="space-y-5">
        <h1 className="text-xl font-bold text-[var(--text-primary)]">
          Saved Wishlist ({savedProducts.length})
        </h1>

        {savedProducts.length === 0 ? (
          <EmptyState
            icon={<HeartIcon className="h-6 w-6" />}
            title="Your wishlist is empty"
            description="Tap the heart icon on any product to save it here for later."
            actionLabel="Explore Catalog"
            onAction={() => navigate('/shop')}
          />
        ) : (
          <ProductGrid products={savedProducts} onQuickView={setQuickViewProduct} />
        )}
      </div>

      <QuickViewModal
        product={quickViewProduct}
        isOpen={Boolean(quickViewProduct)}
        onClose={() => setQuickViewProduct(null)}
      />
    </AccountShell>
  );
}
