const { Pool } = require('pg');

let pool;

function getPool() {
  if (!pool) {
    pool = new Pool({
      host: process.env.POSTGRES_HOST || 'localhost',
      port: Number(process.env.POSTGRES_PORT || 5432),
      user: process.env.POSTGRES_USER,
      password: process.env.POSTGRES_PASSWORD,
      database: process.env.STORE_DB || 'store_db',
    });
  }
  return pool;
}

const query = (text, params) => getPool().query(text, params);

const INITIAL_TOYS = [
  {
    slug: 'bloques-arquitectura-nordica',
    name: 'Set Bloques Arquitectura Nórdica (48 pzas)',
    description:
      'Bloques de madera de haya pulida en tonos pastel para construir torres y puentes.',
    category: 'Construcción',
    age_range: '3+ años',
    price: 549.0,
    stock: 15,
    accent: 'wood',
    icon: 'blocks',
  },
  {
    slug: 'tren-magnetico-aventura',
    name: 'Tren Magnético Express de Madera',
    description: 'Locomotora con 3 vagones acoplables por imán y vía circular de 16 piezas.',
    category: 'Vehículos',
    age_range: '3+ años',
    price: 689.0,
    stock: 10,
    accent: 'mint',
    icon: 'train',
  },
  {
    slug: 'osito-tejido-algodon',
    name: 'Osito Suave de Algodón Orgánico',
    description: 'Peluche hipoalergénico tejido a mano con relleno reciclado ultra suave.',
    category: 'Peluches',
    age_range: '0+ años',
    price: 420.0,
    stock: 20,
    accent: 'peach',
    icon: 'bear',
  },
  {
    slug: 'xilofono-arcoiris-pastel',
    name: 'Xilófono Musical Arcoíris Pastel',
    description: '8 teclas metálicas afinadas con baquetas de madera seguras para manos pequeñas.',
    category: 'Música',
    age_range: '2+ años',
    price: 379.0,
    stock: 14,
    accent: 'lavender',
    icon: 'music',
  },
  {
    slug: 'rompecabezas-sistema-solar',
    name: 'Rompecabezas Magnético Sistema Solar',
    description: 'Tablero didáctico con los 8 planetas en relieve y tarjetas de datos curiosos.',
    category: 'Didácticos',
    age_range: '5+ años',
    price: 465.0,
    stock: 12,
    accent: 'mint',
    icon: 'planet',
  },
  {
    slug: 'robot-programable-junior',
    name: 'Robot Explorador Sin Pantalla',
    description: 'Botones direccionales en el lomo para aprender lógica y secuencias jugando.',
    category: 'STEM',
    age_range: '4+ años',
    price: 890.0,
    stock: 8,
    accent: 'lavender',
    icon: 'robot',
  },
  {
    slug: 'set-cocinita-desayuno',
    name: 'Set Desayuno de Madera Cortable',
    description: 'Panqueques, frutas con velcro, tabla y cuchillo seguro de madera natural.',
    category: 'Juego de Rol',
    age_range: '3+ años',
    price: 510.0,
    stock: 11,
    accent: 'peach',
    icon: 'kitchen',
  },
  {
    slug: 'apilador-geometrico-montessori',
    name: 'Torre Apilable Geométrica Montessori',
    description: 'Base con clavijas y 16 figuras geométricas para clasificar colores y formas.',
    category: 'Didácticos',
    age_range: '18+ meses',
    price: 329.0,
    stock: 18,
    accent: 'wood',
    icon: 'shapes',
  },
];

async function ensureSchema() {
  await query(`
    CREATE TABLE IF NOT EXISTS products (
      id SERIAL PRIMARY KEY,
      slug VARCHAR(80) NOT NULL UNIQUE,
      name VARCHAR(120) NOT NULL,
      description TEXT NOT NULL,
      category VARCHAR(60) NOT NULL,
      age_range VARCHAR(30) NOT NULL,
      price NUMERIC(10, 2) NOT NULL,
      stock INTEGER NOT NULL DEFAULT 10,
      accent VARCHAR(20) NOT NULL DEFAULT 'mint',
      icon VARCHAR(30) NOT NULL DEFAULT 'blocks',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS cart_items (
      id SERIAL PRIMARY KEY,
      user_id UUID NOT NULL,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (user_id, product_id)
    )
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS orders (
      id SERIAL PRIMARY KEY,
      folio VARCHAR(32) NOT NULL UNIQUE,
      user_id UUID NOT NULL,
      user_email VARCHAR(254),
      total NUMERIC(10, 2) NOT NULL,
      status VARCHAR(30) NOT NULL DEFAULT 'Confirmado',
      shipping_note VARCHAR(255),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS order_items (
      id SERIAL PRIMARY KEY,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL,
      product_name VARCHAR(120) NOT NULL,
      unit_price NUMERIC(10, 2) NOT NULL,
      quantity INTEGER NOT NULL
    )
  `);

  for (const toy of INITIAL_TOYS) {
    await query(
      `INSERT INTO products (slug, name, description, category, age_range, price, stock, accent, icon)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (slug) DO NOTHING`,
      [
        toy.slug,
        toy.name,
        toy.description,
        toy.category,
        toy.age_range,
        toy.price,
        toy.stock,
        toy.accent,
        toy.icon,
      ],
    );
  }
}

module.exports = { getPool, query, ensureSchema };
