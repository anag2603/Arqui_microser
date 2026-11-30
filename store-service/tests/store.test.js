const request = require('supertest');

jest.mock('../src/db', () => ({
  query: jest.fn(),
  getPool: jest.fn(),
}));

jest.mock('../../shared/authMiddleware', () => ({
  authMiddleware: (req, res, next) => {
    if (!req.headers.authorization) {
      return res.status(401).json({ message: 'Token requerido' });
    }
    req.user = {
      userId: '11111111-1111-1111-1111-111111111111',
      email: 'demo@tienda.com',
      rol: 'user',
    };
    return next();
  },
}));

const app = require('../src/app');
const db = require('../src/db');

describe('store-service /products, /cart y /orders', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('GET /products devuelve el catálogo de juguetes sin requerir token', async () => {
    db.query.mockResolvedValueOnce({
      rows: [{ id: 1, name: 'Bloques Nórdicos', price: 549, stock: 10 }],
    });

    const res = await request(app).get('/products');
    expect(res.status).toBe(200);
    expect(res.body.products).toHaveLength(1);
    expect(res.body.products[0].name).toBe('Bloques Nórdicos');
  });

  test('GET /cart devuelve 401 si no se envía token Bearer', async () => {
    const res = await request(app).get('/cart');
    expect(res.status).toBe(401);
  });

  test('POST /cart/items agrega un juguete cuando hay stock disponible', async () => {
    db.query
      .mockResolvedValueOnce({ rows: [{ id: 1, stock: 10 }] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({
        rows: [
          { product_id: 1, quantity: 1, name: 'Bloques Nórdicos', unit_price: 549, subtotal: 549 },
        ],
      });

    const res = await request(app)
      .post('/cart/items')
      .set('Authorization', 'Bearer token-valido')
      .send({ productId: 1, quantity: 1 });

    expect(res.status).toBe(201);
    expect(res.body.totalItems).toBe(1);
    expect(res.body.total).toBe(549);
  });

  test('POST /orders confirma la compra, descuenta stock y vacía el carrito', async () => {
    const mockClient = {
      query: jest
        .fn()
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({
          rows: [{ product_id: 1, quantity: 2, name: 'Tren Magnético', unit_price: 689, stock: 5 }],
        })
        .mockResolvedValueOnce({
          rows: [
            {
              id: 10,
              folio: 'PBX-2026-AB12',
              total: 1378,
              status: 'Confirmado',
              shipping_note: 'Entrega estándar',
            },
          ],
        })
        .mockResolvedValueOnce({}) // INSERT order_items
        .mockResolvedValueOnce({}) // UPDATE products
        .mockResolvedValueOnce({}) // DELETE cart_items
        .mockResolvedValueOnce({}), // COMMIT
      release: jest.fn(),
    };
    db.getPool.mockReturnValueOnce({ connect: jest.fn().mockResolvedValueOnce(mockClient) });

    const res = await request(app)
      .post('/orders')
      .set('Authorization', 'Bearer token-valido')
      .send({ shippingNote: 'Entrega estándar' });

    expect(res.status).toBe(201);
    expect(res.body.order.folio).toBe('PBX-2026-AB12');
    expect(res.body.order.total).toBe(1378);
    expect(mockClient.release).toHaveBeenCalled();
  });
});
