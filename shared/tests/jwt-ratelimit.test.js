jest.mock('../redis/client', () => ({
  redis: { eval: jest.fn(), get: jest.fn(), del: jest.fn() },
  keys: { attempts: (email) => `login_attempts:${email}` },
}));

process.env.JWT_SECRET = 'secreto-de-pruebas';
process.env.LOGIN_MAX_ATTEMPTS = '5';

const jwtLib = require('../jwt');
const rateLimit = require('../redis/rateLimit');
const { redis } = require('../redis/client');

const user = { userId: 'u-1', email: 'a@b.com', rol: 'user' };

test('el access token incluye userId, email, rol, exp y jti', () => {
  const decoded = jwtLib.verifyAccessToken(jwtLib.signAccessToken(user));
  expect(decoded).toMatchObject(user);
  expect(decoded.exp).toEqual(expect.any(Number));
  expect(decoded.jti).toEqual(expect.any(String));
});

test('un refresh token no sirve como access token', () => {
  const refresh = jwtLib.signRefreshToken(user);
  expect(() => jwtLib.verifyAccessToken(refresh)).toThrow();
});

test('bloquea al llegar a 5 intentos fallidos', async () => {
  redis.get.mockResolvedValueOnce('4').mockResolvedValueOnce('5');
  expect(await rateLimit.isLoginBlocked('a@b.com')).toBe(false);
  expect(await rateLimit.isLoginBlocked('a@b.com')).toBe(true);
});
