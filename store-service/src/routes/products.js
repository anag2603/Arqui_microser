const express = require('express');
const db = require('../db');

const router = express.Router();

// GET /products (público)
router.get('/', async (req, res) => {
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const search = typeof req.query.q === 'string' ? req.query.q.trim() : '';

  try {
    const conditions = [];
    const params = [];

    if (category && category !== 'Todos') {
      params.push(category);
      conditions.push(`category = $${params.length}`);
    }

    if (search) {
      params.push(`%${search}%`);
      conditions.push(`(name ILIKE $${params.length} OR description ILIKE $${params.length})`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await db.query(
      `SELECT id, slug, name, description, category, age_range, price::float AS price, stock, accent, icon
       FROM products
       ${where}
       ORDER BY id ASC`,
      params,
    );

    return res.json({ products: rows });
  } catch (err) {
    console.error('Error en GET /products:', err.message);
    return res.status(500).json({ message: 'Error al cargar el catálogo de juguetes' });
  }
});

module.exports = router;
