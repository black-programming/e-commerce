import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  addToWishlistApi,
  clearWishlistApi,
  getWishlist,
  removeFromWishlistApi,
} from '../services/engagementService';
import { useAuth } from './AuthContext';

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [wishlistItems, setWishlistItems] = useState([]);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message) => {
    const id = Date.now();
    setToast({ id, message });
    setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 2600);
  }, []);

  const refreshWishlist = useCallback(async () => {
    if (!isAuthenticated) {
      setWishlistItems([]);
      return;
    }
    setWishlistLoading(true);
    try {
      const res = await getWishlist();
      setWishlistItems(res.data?.items || []);
    } catch {
      // Keep current state on transient network error
    } finally {
      setWishlistLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshWishlist();
  }, [refreshWishlist]);

  const wishlistIds = wishlistItems.map((i) => i.productId);

  const toggleWishlist = useCallback(
    async (productId) => {
      if (!isAuthenticated) {
        showToast('Please sign in to save items to your wishlist');
        return;
      }
      const existing = wishlistItems.find((i) => i.productId === productId);
      try {
        if (existing) {
          const res = await removeFromWishlistApi(existing.id);
          setWishlistItems(res.data?.items || []);
          showToast('Removed from wishlist');
        } else {
          const res = await addToWishlistApi(productId);
          setWishlistItems(res.data?.items || []);
          showToast('Saved to wishlist');
        }
      } catch (err) {
        showToast(err.message || 'Unable to update wishlist');
      }
    },
    [isAuthenticated, wishlistItems, showToast]
  );

  const removeWishlistItemById = useCallback(
    async (itemId) => {
      try {
        const res = await removeFromWishlistApi(itemId);
        setWishlistItems(res.data?.items || []);
        showToast('Removed from wishlist');
      } catch (err) {
        showToast(err.message || 'Unable to remove item');
      }
    },
    [showToast]
  );

  const clearWishlist = useCallback(async () => {
    try {
      await clearWishlistApi();
      setWishlistItems([]);
      showToast('Wishlist cleared');
    } catch (err) {
      showToast(err.message || 'Unable to clear wishlist');
    }
  }, [showToast]);

  return (
    <StoreContext.Provider
      value={{
        wishlistItems,
        wishlistIds,
        wishlistLoading,
        toast,
        refreshWishlist,
        toggleWishlist,
        removeWishlistItemById,
        clearWishlist,
        showToast,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
}
