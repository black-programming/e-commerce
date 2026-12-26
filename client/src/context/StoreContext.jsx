import { createContext, useContext, useState } from 'react';
import { INITIAL_CART_IDS, INITIAL_WISHLIST_IDS, PRODUCTS } from '../utils/mockData';

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [cartItems, setCartItems] = useState(() =>
    INITIAL_CART_IDS.map((entry) => {
      const product = PRODUCTS.find((p) => p.id === entry.productId);
      return product ? { product, quantity: entry.quantity } : null;
    }).filter(Boolean)
  );

  const [wishlistIds, setWishlistIds] = useState(INITIAL_WISHLIST_IDS);
  const [toast, setToast] = useState(null);

  const showToast = (message) => {
    const id = Date.now();
    setToast({ id, message });
    setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 2600);
  };

  const addToCart = (product, quantity = 1) => {
    setCartItems((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        const nextQty = Math.min(existing.quantity + quantity, product.stock);
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, quantity: nextQty } : item
        );
      }
      return [...prev, { product, quantity: Math.min(quantity, product.stock) }];
    });
    showToast(`Added "${product.name}" to cart`);
  };

  const updateCartQuantity = (productId, quantity) => {
    setCartItems((prev) =>
      prev
        .map((item) => {
          if (item.product.id !== productId) return item;
          const clamped = Math.max(1, Math.min(quantity, item.product.stock));
          return { ...item, quantity: clamped };
        })
    );
  };

  const removeFromCart = (productId) => {
    setCartItems((prev) => prev.filter((item) => item.product.id !== productId));
    showToast('Removed item from cart');
  };

  const toggleWishlist = (productId) => {
    setWishlistIds((prev) => {
      const exists = prev.includes(productId);
      showToast(exists ? 'Removed from wishlist' : 'Saved to wishlist');
      return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
    });
  };

  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <StoreContext.Provider
      value={{
        cartItems,
        wishlistIds,
        cartCount,
        toast,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        toggleWishlist,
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
