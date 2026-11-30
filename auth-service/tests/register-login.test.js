process.env.USE_MOCKS = 'true';
const request = require('supertest');

jest.mock('../src/db', () => ({
  query: jest.fn(),
}));

jest.mock('../src/lib/jwtProvider', () => ({
  signAccessToken: jest.fn(),
  signRefreshToken: jest.fn(),
  verifyRefreshToken: jest.fn(),
}));

jest.mock('../../shared/redis/tokens', () => ({
  saveRefreshToken: jest.fn(),
  getRefreshToken: jest.fn(),
  blacklistToken: jest.fn(),
  deleteRefreshTokens: jest.fn(),
}));

jest.mock('../../shared/redis/session', () => ({
  touchSession: jest.fn(),
  isSessionActive: jest.fn(),
  clearSession: jest.fn(),
}));

jest.mock('../../shared/redis/rateLimit', () => ({
  isLoginBlocked: jest.fn(),
  registerFailedAttempt: jest.fn(),
  clearAttempts: jest.fn(),
}));

const bcrypt = require('bcrypt');
const app = require('../src/app');
const db = require('../src/db');
const jwtLib = require('../src/lib/jwtProvider');
const rateLimit = require('../../shared/redis/rateLimit');

describe('auth-service /auth/register y /auth/login', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = jest.fn();
  });

  test('POST /auth/register devuelve 400 con email inválido o contraseña corta', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({ email: 'invalido', password: '123' });
    expect(res.status).toBe(400);
  });

  test('POST /auth/register devuelve 409 si el email ya existe en PostgreSQL', async () => {
    const dupErr = new Error('duplicate');
    dupErr.code = '23505';
    db.query.mockRejectedValueOnce(dupErr);

    const res = await request(app)
      .post('/auth/register')
      .send({ email: 'duplicado@tienda.com', password: 'Password123' });
    expect(res.status).toBe(409);
  });

  test('POST /auth/register crea usuario y perfil retornando 201', async () => {
    db.query.mockResolvedValueOnce({ rows: [] });
    global.fetch.mockResolvedValueOnce({ ok: true, status: 201 });

    const res = await request(app)
      .post('/auth/register')
      .send({ email: 'nuevo@tienda.com', password: 'Password123' });
    expect(res.status).toBe(201);
    expect(res.body.email).toBe('nuevo@tienda.com');
    expect(res.body.userId).toBeDefined();
  });

  test('POST /auth/login devuelve 429 si la cuenta está bloqueada por intentos fallidos', async () => {
    rateLimit.isLoginBlocked.mockResolvedValueOnce(true);

    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'bloqueado@tienda.com', password: 'Password123' });
    expect(res.status).toBe(429);
  });

  test('POST /auth/login devuelve 401 con credenciales incorrectas', async () => {
    rateLimit.isLoginBlocked.mockResolvedValueOnce(false);
    db.query.mockResolvedValueOnce({ rows: [] });

    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'noexiste@tienda.com', password: 'Password123' });
    expect(res.status).toBe(401);
    expect(rateLimit.registerFailedAttempt).toHaveBeenCalledWith('noexiste@tienda.com');
  });

  test('POST /auth/login emite accessToken y refreshToken cuando las credenciales son válidas', async () => {
    const hash = await bcrypt.hash('Password123', 4);
    rateLimit.isLoginBlocked.mockResolvedValueOnce(false);
    db.query.mockResolvedValueOnce({
      rows: [{ id: 'u-100', email: 'ok@tienda.com', password_hash: hash, rol: 'user' }],
    });
    jwtLib.signAccessToken.mockResolvedValueOnce('access-jwt');
    jwtLib.signRefreshToken.mockResolvedValueOnce('refresh-jwt');
    jwtLib.verifyRefreshToken.mockResolvedValueOnce({
      jti: 'jti-100',
      exp: Math.floor(Date.now() / 1000) + 3600,
    });

    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'ok@tienda.com', password: 'Password123' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ accessToken: 'access-jwt', refreshToken: 'refresh-jwt' });
  });
});
