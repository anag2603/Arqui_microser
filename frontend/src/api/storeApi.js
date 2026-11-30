import api from './client';

export const fetchProducts = (params = {}) =>
  api.get('/products', { params }).then((res) => res.data.products || []);

export const fetchCart = () => api.get('/cart').then((res) => res.data);

export const addCartItem = (productId, quantity = 1) =>
  api.post('/cart/items', { productId, quantity }).then((res) => res.data);

export const updateCartItem = (productId, quantity) =>
  api.patch(`/cart/items/${productId}`, { quantity }).then((res) => res.data);

export const removeCartItem = (productId) =>
  api.delete(`/cart/items/${productId}`).then((res) => res.data);

export const fetchOrders = () =>
  api.get('/orders').then((res) => res.data.orders || []);

export const createOrder = (shippingNote) =>
  api.post('/orders', { shippingNote }).then((res) => res.data.order);
