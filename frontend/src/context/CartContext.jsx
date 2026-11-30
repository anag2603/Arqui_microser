import { useCallback, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import { CartContext } from '../hooks/useCart';
import {
  addCartItem,
  createOrder,
  fetchCart,
  removeCartItem,
  updateCartItem,
} from '../api/storeApi';

const EMPTY_CART = { items: [], totalItems: 0, total: 0 };

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [cart, setCart] = useState(EMPTY_CART);
  const [loadingCart, setLoadingCart] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart(EMPTY_CART);
      return EMPTY_CART;
    }
    setLoadingCart(true);
    try {
      const data = await fetchCart();
      setCart(data);
      return data;
    } finally {
      setLoadingCart(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return undefined;
    let active = true;
    fetchCart()
      .then((data) => {
        if (active) setCart(data);
      })
      .catch(() => {
        if (active) setCart(EMPTY_CART);
      })
      .finally(() => {
        if (active) setLoadingCart(false);
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const addItem = useCallback(async (productId, quantity = 1) => {
    const data = await addCartItem(productId, quantity);
    setCart(data);
    return data;
  }, []);

  const updateItem = useCallback(async (productId, quantity) => {
    const data = await updateCartItem(productId, quantity);
    setCart(data);
    return data;
  }, []);

  const removeItem = useCallback(async (productId) => {
    const data = await removeCartItem(productId);
    setCart(data);
    return data;
  }, []);

  const checkoutOrder = useCallback(async (shippingNote) => {
    const order = await createOrder(shippingNote);
    setCart(EMPTY_CART);
    return order;
  }, []);

  const activeCart = isAuthenticated ? cart : EMPTY_CART;
  const activeLoading = isAuthenticated ? loadingCart : false;

  return (
    <CartContext.Provider
      value={{
        cart: activeCart,
        loadingCart: activeLoading,
        refreshCart,
        addItem,
        updateItem,
        removeItem,
        checkoutOrder,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}
