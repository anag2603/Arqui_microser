const express = require('express');
const db = require('../db');
const { authMiddleware } = require('../../../shared/authMiddleware');

const router = express.Router();

// RF7: Todas las operaciones del carrito validan el JWT mediante el middleware compartido
router.use(authMiddleware);

async function buildCartResponse(userId) {
  const { rows } = await db.query(
    `SELECT
       c.product_id,
       c.quantity,
       p.name,
       p.category,
       p.age_range,
       p.accent,
       p.icon,
       p.stock,
       p.price::float AS unit_price,
       (c.quantity * p.price)::float AS subtotal
     FROM cart_items c
     JOIN products p ON p.id = c.product_id
     WHERE c.user_id = $1
     ORDER BY c.created_at ASC`,
    [userId],
  );

  const totalItems = rows.reduce((acc, item) => acc + Number(item.quantity), 0);
  const total = Number(rows.reduce((acc, item) => acc + Number(item.subtotal), 0).toFixed(2));
  return { items: rows, totalItems, total };
}

// GET /cart
router.get('/', async (req, res) => {
  try {
    const cart = await buildCartResponse(String(req.user.userId));
    return res.json(cart);
  } catch (err) {
    console.error('Error en GET /cart:', err.message);
    return res.status(500).json({ message: 'Error al consultar el carrito' });
  }
});

// POST /cart/items  body: { productId, quantity }
router.post('/items', async (req, res) => {
  const userId = String(req.user.userId);
  const productId = Number(req.body?.productId);
  const quantity = Number(req.body?.quantity ?? 1);

  if (
    !Number.isInteger(productId) ||
    productId <= 0 ||
    !Number.isInteger(quantity) ||
    quantity <= 0
  ) {
    return res.status(400).json({ message: 'Producto o cantidad inválidos' });
  }

  try {
    const prodRes = await db.query('SELECT id, stock FROM products WHERE id = $1', [productId]);
    if (prodRes.rows.length === 0) {
      return res.status(404).json({ message: 'Juguete no encontrado' });
    }

    const existingRes = await db.query(
      'SELECT quantity FROM cart_items WHERE user_id = $1 AND product_id = $2',
      [userId, productId],
    );
    const currentQty = existingRes.rows[0]?.quantity || 0;
    const nextQty = currentQty + quantity;

    if (nextQty > prodRes.rows[0].stock) {
      return res.status(409).json({ message: 'Stock insuficiente para agregar más unidades' });
    }

    await db.query(
      `INSERT INTO cart_items (user_id, product_id, quantity)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, product_id)
       DO UPDATE SET quantity = cart_items.quantity + EXCLUDED.quantity`,
      [userId, productId, quantity],
    );

    const cart = await buildCartResponse(userId);
    return res.status(201).json(cart);
  } catch (err) {
    console.error('Error en POST /cart/items:', err.message);
    return res.status(500).json({ message: 'Error al agregar juguete al carrito' });
  }
});

// PATCH /cart/items/:productId  body: { quantity }
router.patch('/items/:productId', async (req, res) => {
  const userId = String(req.user.userId);
  const productId = Number(req.params.productId);
  const quantity = Number(req.body?.quantity);

  if (!Number.isInteger(productId) || productId <= 0 || !Number.isInteger(quantity)) {
    return res.status(400).json({ message: 'Datos inválidos' });
  }

  try {
    if (quantity <= 0) {
      await db.query('DELETE FROM cart_items WHERE user_id = $1 AND product_id = $2', [
        userId,
        productId,
      ]);
      const cart = await buildCartResponse(userId);
      return res.json(cart);
    }

    const prodRes = await db.query('SELECT stock FROM products WHERE id = $1', [productId]);
    if (prodRes.rows.length === 0) {
      return res.status(404).json({ message: 'Juguete no encontrado' });
    }
    if (quantity > prodRes.rows[0].stock) {
      return res.status(409).json({ message: 'No hay suficiente stock disponible' });
    }

    await db.query('UPDATE cart_items SET quantity = $1 WHERE user_id = $2 AND product_id = $3', [
      quantity,
      userId,
      productId,
    ]);

    const cart = await buildCartResponse(userId);
    return res.json(cart);
  } catch (err) {
    console.error('Error en PATCH /cart/items/:productId:', err.message);
    return res.status(500).json({ message: 'Error al actualizar el carrito' });
  }
});

// DELETE /cart/items/:productId
router.delete('/items/:productId', async (req, res) => {
  const userId = String(req.user.userId);
  const productId = Number(req.params.productId);

  if (!Number.isInteger(productId) || productId <= 0) {
    return res.status(400).json({ message: 'Producto inválido' });
  }

  try {
    await db.query('DELETE FROM cart_items WHERE user_id = $1 AND product_id = $2', [
      userId,
      productId,
    ]);
    const cart = await buildCartResponse(userId);
    return res.json(cart);
  } catch (err) {
    console.error('Error en DELETE /cart/items/:productId:', err.message);
    return res.status(500).json({ message: 'Error al eliminar del carrito' });
  }
});

module.exports = router;
