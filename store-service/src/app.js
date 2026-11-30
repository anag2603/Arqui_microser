const express = require('express');
const productsRoute = require('./routes/products');
const cartRoute = require('./routes/cart');
const ordersRoute = require('./routes/orders');

const app = express();
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'store-service' });
});

app.use('/products', productsRoute);
app.use('/cart', cartRoute);
app.use('/orders', ordersRoute);

module.exports = app;
