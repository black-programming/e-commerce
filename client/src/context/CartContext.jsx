import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import * as cartService from '../services/cartService';
import { useAuth } from './AuthContext';
import { useStore } from './StoreContext';

const GUEST_CART_KEY = 'aurelia_guest_cart';

const EMPTY_CART = {
  id: null,
  items: [],
  itemCount: 0,
  totalQuantity: 0,
  subtotal: 0,
};

function readGuestCart() {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeGuestCart(items) {
  try {
    if (!items || items.length === 0) {
      localStorage.removeItem(GUEST_CART_KEY);
    } else {
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
    }
  } catch {
    // Ignore storage quota errors
  }
}

function buildGuestCartState(guestItems) {
  let subtotalPaise = 0;
  let totalQuantity = 0;

  const formattedItems = guestItems.map((entry) => {
    const prod = entry.product;
    const unitPricePaise = Math.round(Number(prod.price || 0) * 100);
    const lineSubtotalPaise = unitPricePaise * entry.quantity;
    subtotalPaise += lineSubtotalPaise;
    totalQuantity += entry.quantity;

    return {
      id: entry.productId,
      productId: entry.productId,
      quantity: entry.quantity,
      unitPrice: Number((unitPricePaise / 100).toFixed(2)),
      lineSubtotal: Number((lineSubtotalPaise / 100).toFixed(2)),
      isAvailable: prod.stockQuantity > 0,
      exceedsStock: entry.quantity > prod.stockQuantity,
      availabilityMessage: prod.stockQuantity > 0 ? 'In Stock' : 'Out of Stock',
      product: prod,
    };
  });

  return {
    id: 'guest',
    items: formattedItems,
    itemCount: formattedItems.length,
    totalQuantity,
    subtotal: Number((subtotalPaise / 100).toFixed(2)),
  };
}

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { showToast } = useStore();

  const [cart, setCart] = useState(EMPTY_CART);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pendingIds, setPendingIds] = useState(new Set());
  const wasAuthenticatedRef = useRef(false);

  const setPending = (key, active) => {
    setPendingIds((prev) => {
      const next = new Set(prev);
      if (active) next.add(key);
      else next.delete(key);
      return next;
    });
  };

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated) {
      const guestItems = readGuestCart();
      setCart(buildGuestCartState(guestItems));
      setLoading(false);
      setError('');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await cartService.getCart();
      setCart(res.data || EMPTY_CART);
    } catch (err) {
      setError(err.message || 'Unable to load your shopping cart.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  // Synchronize cart with authentication state & merge guest cart on login
  useEffect(() => {
    if (authLoading) return;

    async function syncOnAuthChange() {
      if (isAuthenticated) {
        const guestItems = readGuestCart();
        if (guestItems.length > 0) {
          setLoading(true);
          setError('');
          try {
            const payload = guestItems.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
            }));
            const res = await cartService.mergeGuestCart(payload);
            writeGuestCart([]);
            setCart(res.data?.cart || EMPTY_CART);
            if (res.data?.skippedItems?.length > 0) {
              showToast('Some unavailable guest cart items were skipped');
            }
          } catch (err) {
            setError(err.message || 'Failed to merge guest cart.');
          } finally {
            setLoading(false);
          }
        } else {
          await refreshCart();
        }
        wasAuthenticatedRef.current = true;
      } else {
        if (wasAuthenticatedRef.current) {
          // User logged out -> clear server cart state
          wasAuthenticatedRef.current = false;
        }
        setCart(buildGuestCartState(readGuestCart()));
        setLoading(false);
        setError('');
      }
    }

    syncOnAuthChange();
  }, [isAuthenticated, authLoading, refreshCart, showToast]);

  const addToCart = async (product, quantity = 1) => {
    if (!product?.id) return false;
    if (pendingIds.has(product.id)) return false;

    const stock = product.stockQuantity ?? 0;
    if (stock <= 0) {
      showToast(`"${product.title}" is out of stock`);
      return false;
    }

    setPending(product.id, true);
    try {
      if (!isAuthenticated) {
        const current = readGuestCart();
        const existing = current.find((i) => i.productId === product.id);
        const nextQty = existing ? existing.quantity + quantity : quantity;
        if (nextQty > stock) {
          showToast(`Only ${stock} unit(s) available in stock`);
          return false;
        }

        const snapshot = {
          id: product.id,
          title: product.title,
          slug: product.slug,
          sku: product.sku,
          brand: product.brand,
          price: Number(product.price),
          compareAtPrice: product.compareAtPrice ? Number(product.compareAtPrice) : null,
          image: product.image || null,
          stockQuantity: stock,
          categoryName: product.categoryName || null,
        };

        const updated = existing
          ? current.map((i) =>
              i.productId === product.id ? { ...i, quantity: nextQty, product: snapshot } : i
            )
          : [...current, { productId: product.id, quantity: nextQty, product: snapshot }];

        writeGuestCart(updated);
        setCart(buildGuestCartState(updated));
        showToast(`Added "${product.title}" to cart`);
        return true;
      }

      const res = await cartService.addCartItem(product.id, quantity);
      setCart(res.data || EMPTY_CART);
      showToast(`Added "${product.title}" to cart`);
      return true;
    } catch (err) {
      showToast(err.message || 'Could not add item to cart');
      return false;
    } finally {
      setPending(product.id, false);
    }
  };

  const updateItemQuantity = async (itemId, quantity) => {
    if (pendingIds.has(itemId)) return;
    if (quantity < 1) return;

    setPending(itemId, true);
    try {
      if (!isAuthenticated) {
        const current = readGuestCart();
        const target = current.find((i) => i.productId === itemId);
        if (!target) return;
        const maxStock = target.product?.stockQuantity ?? 0;
        if (quantity > maxStock) {
          showToast(`Only ${maxStock} unit(s) available in stock`);
          return;
        }
        const updated = current.map((i) =>
          i.productId === itemId ? { ...i, quantity } : i
        );
        writeGuestCart(updated);
        setCart(buildGuestCartState(updated));
        return;
      }

      const res = await cartService.updateCartItem(itemId, quantity);
      setCart(res.data || EMPTY_CART);
    } catch (err) {
      showToast(err.message || 'Could not update quantity');
    } finally {
      setPending(itemId, false);
    }
  };

  const removeItem = async (itemId) => {
    if (pendingIds.has(itemId)) return;

    setPending(itemId, true);
    try {
      if (!isAuthenticated) {
        const updated = readGuestCart().filter((i) => i.productId !== itemId);
        writeGuestCart(updated);
        setCart(buildGuestCartState(updated));
        showToast('Removed item from cart');
        return;
      }

      const res = await cartService.removeCartItem(itemId);
      setCart(res.data || EMPTY_CART);
      showToast('Removed item from cart');
    } catch (err) {
      showToast(err.message || 'Could not remove item');
    } finally {
      setPending(itemId, false);
    }
  };

  const clearAllItems = async () => {
    setLoading(true);
    try {
      if (!isAuthenticated) {
        writeGuestCart([]);
        setCart(EMPTY_CART);
        showToast('Cart cleared');
        return;
      }

      const res = await cartService.clearCart();
      setCart(res.data || EMPTY_CART);
      showToast('Cart cleared');
    } catch (err) {
      showToast(err.message || 'Could not clear cart');
    } finally {
      setLoading(false);
    }
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        items: cart.items,
        itemCount: cart.itemCount,
        totalQuantity: cart.totalQuantity,
        subtotal: cart.subtotal,
        loading,
        error,
        pendingIds,
        refreshCart,
        addToCart,
        updateItemQuantity,
        removeItem,
        clearAllItems,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
