const crypto = require('crypto');
const express = require('express');
const bcrypt = require('bcrypt');
const db = require('../db');

const router = express.Router();
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function createProfile(profile) {
  const base = process.env.USER_SERVICE_URL || 'http://localhost:3002';
  const response = await fetch(`${base}/internal/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(profile),
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error(`user-service respondió ${response.status}`);
}

// POST /auth/register   body: { email, password }   →   201 { userId, email }
router.post('/register', async (req, res) => {
  const { email, password } = req.body || {};
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

  // bcrypt solo considera los primeros 72 bytes
  if (
    !EMAIL.test(cleanEmail) ||
    cleanEmail.length > 254 ||
    typeof password !== 'string' ||
    password.length < 8 ||
    Buffer.byteLength(password) > 72
  ) {
    return res.status(400).json({ message: 'Email o contraseña inválidos (mínimo 8 caracteres)' });
  }

  const userId = crypto.randomUUID();
  try {
    const hash = await bcrypt.hash(password, 10);
    await db.query('INSERT INTO users (id, email, password_hash, rol) VALUES ($1, $2, $3, $4)', [
      userId,
      cleanEmail,
      hash,
      'user',
    ]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ message: 'El email ya está registrado' });
    }
    console.error('POST /auth/register falló:', err.message);
    return res.status(500).json({ message: 'Error interno' });
  }

  try {
    await createProfile({ userId, email: cleanEmail, rol: 'user' });
  } catch (err) {
    console.error('No se pudo crear el perfil:', err.message);
    // Se deshace el usuario para que pueda volver a registrarse
    await db
      .query('DELETE FROM users WHERE id = $1', [userId])
      .catch((e) => console.error('No se pudo deshacer el registro:', e.message));
    return res.status(503).json({ message: 'Servicio de usuarios no disponible' });
  }

  return res.status(201).json({ userId, email: cleanEmail });
});

module.exports = router;
