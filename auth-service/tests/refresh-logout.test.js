process.env.USE_MOCKS = 'true';
const request = require('supertest');

jest.mock('../src/lib/jwtProvider', () => ({
  verifyRefreshToken: jest.fn(),
  signAccessToken: jest.fn(),
}));

jest.mock('../../shared/redis/tokens', () => ({
  getRefreshToken: jest.fn(),
  blacklistToken: jest.fn(),
  deleteRefreshTokens: jest.fn(),
}));

jest.mock('../../shared/redis/session', () => ({
  isSessionActive: jest.fn(),
  touchSession: jest.fn(),
  clearSession: jest.fn(),
}));

const app = require('../src/app');
const jwtLib = require('../src/lib/jwtProvider');
const tokens = require('../../shared/redis/tokens');
const session = require('../../shared/redis/session');

describe('auth-service /auth/refresh y /auth/logout', () => {
  beforeEach(() => jest.clearAllMocks());

  test('POST /auth/refresh devuelve 400 si falta refreshToken', async () => {
    const res = await request(app).post('/auth/refresh').send({});
    expect(res.status).toBe(400);
  });

  test('POST /auth/refresh devuelve 401 si la sesión expiró por inactividad', async () => {
    jwtLib.verifyRefreshToken.mockResolvedValue({
      userId: 'u-1',
      email: 'a@b.com',
      rol: 'user',
      jti: 'j-1',
    });
    tokens.getRefreshToken.mockResolvedValue('valid-refresh');
    session.isSessionActive.mockResolvedValue(false);

    const res = await request(app).post('/auth/refresh').send({ refreshToken: 'valid-refresh' });
    expect(res.status).toBe(401);
  });

  test('POST /auth/refresh emite nuevo accessToken cuando token y sesión son válidos', async () => {
    jwtLib.verifyRefreshToken.mockResolvedValue({
      userId: 'u-1',
      email: 'a@b.com',
      rol: 'user',
      jti: 'j-1',
    });
    tokens.getRefreshToken.mockResolvedValue('valid-refresh');
    session.isSessionActive.mockResolvedValue(true);
    jwtLib.signAccessToken.mockResolvedValue('new-access-token');

    const res = await request(app).post('/auth/refresh').send({ refreshToken: 'valid-refresh' });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBe('new-access-token');
    expect(session.touchSession).toHaveBeenCalledWith('u-1');
  });

  test('POST /auth/logout invalida access token, refresh tokens y sesión', async () => {
    const futureExp = Math.floor(Date.now() / 1000) + 300;
    const res = await request(app)
      .post('/auth/logout')
      .set('x-user-id', 'u-1')
      .set('x-token-jti', 'j-1')
      .set('x-token-exp', String(futureExp));

    expect(res.status).toBe(200);
    expect(tokens.blacklistToken).toHaveBeenCalledWith('j-1', expect.any(Number));
    expect(tokens.deleteRefreshTokens).toHaveBeenCalledWith('u-1');
    expect(session.clearSession).toHaveBeenCalledWith('u-1');
  });
});
