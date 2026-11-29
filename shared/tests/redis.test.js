jest.mock('../redis/client', () => ({
  redis: {
    set: jest.fn(),
    get: jest.fn(),
    exists: jest.fn(),
    del: jest.fn(),
    scan: jest.fn(),
  },
  keys: {
    session: (id) => `session:${id}`,
    refresh: (id, jti) => `refresh:${id}:${jti}`,
    refreshPattern: (id) => `refresh:${id}:*`,
    blacklist: (jti) => `blacklist:${jti}`,
  },
}));

const { redis } = require('../redis/client');
const session = require('../redis/session');
const tokens = require('../redis/tokens');

describe('Redis session y tokens', () => {
  beforeEach(() => jest.clearAllMocks());

  test('touchSession guarda actividad con TTL y clearSession la elimina', async () => {
    await session.touchSession('u-1');
    expect(redis.set).toHaveBeenCalledWith('session:u-1', expect.any(String), 'EX', 1800);

    await session.clearSession('u-1');
    expect(redis.del).toHaveBeenCalledWith('session:u-1');
  });

  test('isSessionActive devuelve true solo cuando la clave existe', async () => {
    redis.exists.mockResolvedValueOnce(1).mockResolvedValueOnce(0);
    expect(await session.isSessionActive('u-1')).toBe(true);
    expect(await session.isSessionActive('u-1')).toBe(false);
  });

  test('saveRefreshToken y deleteRefreshTokens operan correctamente con SCAN', async () => {
    await tokens.saveRefreshToken('u-1', 'jti-1', 'tok-123', 600);
    expect(redis.set).toHaveBeenCalledWith('refresh:u-1:jti-1', 'tok-123', 'EX', 600);

    redis.scan.mockResolvedValueOnce(['0', ['refresh:u-1:jti-1']]);
    redis.del.mockResolvedValueOnce(1);
    const deleted = await tokens.deleteRefreshTokens('u-1');
    expect(deleted).toBe(1);
    expect(redis.del).toHaveBeenCalledWith('refresh:u-1:jti-1');
  });

  test('blacklistToken ignora TTL <= 0 y guarda tokens vigentes', async () => {
    expect(await tokens.blacklistToken('jti-exp', 0)).toBe(false);
    expect(redis.set).not.toHaveBeenCalled();

    expect(await tokens.blacklistToken('jti-ok', 120)).toBe(true);
    expect(redis.set).toHaveBeenCalledWith('blacklist:jti-ok', '1', 'EX', 120);
  });
});
