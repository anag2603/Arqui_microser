// El cliente se carga al usarse, para no abrir una conexión solo por importar el módulo
const client = () => require('./client');

const maxAttempts = () => Number(process.env.LOGIN_MAX_ATTEMPTS) || 5;
const windowSeconds = () => Number(process.env.LOGIN_ATTEMPT_WINDOW_SECONDS) || 900;

// INCR + EXPIRE en un solo paso: la clave nunca se queda sin TTL
const INCR_WITH_TTL = `
local count = redis.call('INCR', KEYS[1])
if redis.call('TTL', KEYS[1]) < 0 then
  redis.call('EXPIRE', KEYS[1], ARGV[1])
end
return count
`;

async function registerFailedAttempt(email) {
  const { redis, keys } = client();
  return redis.eval(INCR_WITH_TTL, 1, keys.attempts(email), windowSeconds());
}

async function isLoginBlocked(email) {
  const { redis, keys } = client();
  return Number(await redis.get(keys.attempts(email))) >= maxAttempts();
}

async function clearAttempts(email) {
  const { redis, keys } = client();
  await redis.del(keys.attempts(email));
}

module.exports = { registerFailedAttempt, isLoginBlocked, clearAttempts };
