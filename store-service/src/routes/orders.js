const crypto = require('crypto');
const express = require('express');
const db = require('../db');
const { authMiddleware } = require('../../../shared/authMiddleware');

const router = express.Router();

// RF7: Los pedidos requieren JWT válido mediante el middleware compartido
router.use(authMiddleware);

// GET /orders
router.get('/', async (req, res) => {
  const userId = String(req.user.userId);

  try {
    const { rows } = await db.query(
      `SELECT
         o.id,
         o.folio,
         o.total::float AS total,
         o.status,
         o.shipping_note,
         o.created_at,
         COALESCE(
           json_agg(
             json_build_object(
               'product_id', oi.product_id,
               'product_name', oi.product_name,
               'unit_price', oi.unit_price::float,
               'quantity', oi.quantity
             )
           ) FILTER (WHERE oi.id IS NOT NULL),
           '[]'::json
         ) AS items
       FROM orders o
       LEFT JOIN order_items oi ON oi.order_id = o.id
       WHERE o.user_id = $1
       GROUP BY o.id
       ORDER BY o.created_at DESC`,
      [userId],
    );

    return res.json({ orders: rows });
  } catch (err) {
    console.error('Error en GET /orders:', err.message);
    return res.status(500).json({ message: 'Error al consultar historial de pedidos' });
  }
});

// POST /orders -> Convierte el carrito activo en un pedido real y descuenta stock
router.post('/', async (req, res) => {
  const userId = String(req.user.userId);
  const userEmail = req.user.email || null;
  const shippingNote =
    typeof req.body?.shippingNote === 'string' && req.body.shippingNote.trim()
      ? req.body.shippingNote.trim().slice(0, 240)
      : 'Entrega estándar a domicilio';

  const client = await db.getPool().connect();
  try {
    await client.query('BEGIN');

    const { rows: cartRows } = await client.query(
      `SELECT
         c.product_id,
         c.quantity,
         p.name,
         p.price::float AS unit_price,
         p.stock
       FROM cart_items c
       JOIN products p ON p.id = c.product_id
       WHERE c.user_id = $1
       FOR UPDATE`,
      [userId],
    );

    if (cartRows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Tu carrito está vacío' });
    }

    for (const item of cartRows) {
      if (item.quantity > item.stock) {
        await client.query('ROLLBACK');
        return res.status(409).json({
          message: `Stock insuficiente para "${item.name}" (disponibles: ${item.stock})`,
        });
      }
    }

    const total = Number(
      cartRows
        .reduce((sum, item) => sum + Number(item.unit_price) * Number(item.quantity), 0)
        .toFixed(2),
    );
    const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    const folio = `PBX-${new Date().getFullYear()}-${suffix}`;

    const orderRes = await client.query(
      `INSERT INTO orders (folio, user_id, user_email, total, status, shipping_note)
       VALUES ($1, $2, $3, $4, 'Confirmado', $5)
       RETURNING id, folio, total::float AS total, status, shipping_note, created_at`,
      [folio, userId, userEmail, total, shippingNote],
    );
    const order = orderRes.rows[0];

    for (const item of cartRows) {
      await client.query(
        `INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity)
         VALUES ($1, $2, $3, $4, $5)`,
        [order.id, item.product_id, item.name, item.unit_price, item.quantity],
      );

      await client.query('UPDATE products SET stock = stock - $1 WHERE id = $2', [
        item.quantity,
        item.product_id,
      ]);
    }

    await client.query('DELETE FROM cart_items WHERE user_id = $1', [userId]);
    await client.query('COMMIT');

    return res.status(201).json({
      order: {
        ...order,
        items: cartRows.map((i) => ({
          product_id: i.product_id,
          product_name: i.name,
          unit_price: i.unit_price,
          quantity: i.quantity,
        })),
      },
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error en POST /orders:', err.message);
    return res.status(500).json({ message: 'No se pudo procesar el pedido' });
  } finally {
    client.release();
  }
});

module.exports = router;
