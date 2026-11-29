const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const ALGORITHM = 'HS256';

function secret() {
  if (!process.env.JWT_SECRET) throw new Error('Falta JWT_SECRET en .env');
  return process.env.JWT_SECRET;
}

// tokenType evita que un refresh token se use como access token (y al revés)
function sign({ userId, email, rol }, tokenType, expiresIn) {
  return jwt.sign({ userId, email, rol, tokenType }, secret(), {
    algorithm: ALGORITHM,
    expiresIn,
    jwtid: crypto.randomUUID(),
  });
}

function verify(token, tokenType) {
  const decoded = jwt.verify(token, secret(), { algorithms: [ALGORITHM] });
  if (decoded.tokenType !== tokenType) throw new Error('Tipo de token incorrecto');
  return decoded;
}

module.exports = {
  signAccessToken: (payload) => sign(payload, 'access', process.env.JWT_ACCESS_TTL || '15m'),
  signRefreshToken: (payload) =>
    sign(payload, 'refresh', Number(process.env.JWT_REFRESH_TTL_SECONDS) || 604800),
  verifyAccessToken: (token) => verify(token, 'access'),
  verifyRefreshToken: (token) => verify(token, 'refresh'),
};
