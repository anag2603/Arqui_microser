const express = require('express');
const bcrypt = require('bcrypt');
const db = require('../db');
const jwtLib = require('../lib/jwtProvider');
const { saveRefreshToken } = require('../../../shared/redis/tokens');
const { touchSession } = require('../../../shared/redis/session');
const rateLimit = require('../../../shared/redis/rateLimit');

const router = express.Router();
let dummyHash;

// POST /auth/login   body: { email, password }   →   { accessToken, refreshToken }
router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
    return res.status(400).json({ message: 'Email y contraseña requeridos' });
  }
  const cleanEmail = email.trim().toLowerCase();

  try {
    if (await rateLimit.isLoginBlocked(cleanEmail)) {
      return res.status(429).json({ message: 'Demasiados intentos fallidos. Intenta más tarde' });
    }

    const { rows } = await db.query(
      'SELECT id, email, password_hash, rol FROM users WHERE email = $1',
      [cleanEmail],
    );
    const user = rows[0];

    // Se compara aunque el usuario no exista, para no delatarlo por el tiempo de respuesta
    dummyHash = dummyHash || (await bcrypt.hash('usuario-inexistente', 10));
    const matches = await bcrypt.compare(password, user ? user.password_hash : dummyHash);

    if (!user || !matches) {
      await rateLimit.registerFailedAttempt(cleanEmail);
      return res.status(401).json({ message: 'Credenciales incorrectas' });
    }

    await rateLimit.clearAttempts(cleanEmail);

    const payload = { userId: user.id, email: user.email, rol: user.rol };
    const accessToken = await jwtLib.signAccessToken(payload);
    const refreshToken = await jwtLib.signRefreshToken(payload);
    const { jti, exp } = await jwtLib.verifyRefreshToken(refreshToken);

    await saveRefreshToken(user.id, jti, refreshToken, exp - Math.floor(Date.now() / 1000));
    await touchSession(user.id); // sin esto el middleware responde "Sesión inactiva"

    return res.json({ accessToken, refreshToken });
  } catch (err) {
    console.error('POST /auth/login falló:', err.message);
    return res.status(500).json({ message: 'Error interno' });
  }
});

module.exports = router;
