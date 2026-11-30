const assert = require('node:assert/strict');

const BASE_URL = process.env.GATEWAY_URL || 'http://localhost:3000';

async function req(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  try {
    return { status: res.status, body: text ? JSON.parse(text) : null };
  } catch {
    return { status: res.status, body: text };
  }
}

async function run() {
  const email = `qa_${Date.now()}@tienda.com`;
  const password = 'Password123!';

  console.log('1. Verificando /health del gateway...');
  const health = await req('/health');
  assert.equal(health.status, 200);

  console.log('2. Verificando bloqueo de ruta /internal...');
  const internal = await req('/internal/users', { method: 'POST', body: '{}' });
  assert.equal(internal.status, 403);

  console.log('3. Registrando usuario real (POST /auth/register)...');
  const reg = await req('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  assert.equal(reg.status, 201);
  assert.equal(reg.body.email, email);

  console.log('4. Verificando rechazo de correo duplicado (409)...');
  const dup = await req('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  assert.equal(dup.status, 409);

  console.log('5. Iniciando sesión (POST /auth/login)...');
  const login = await req('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  assert.equal(login.status, 200);
  const { accessToken, refreshToken } = login.body;
  assert.ok(accessToken && refreshToken);

  console.log('6. Consultando perfil protegido (GET /users/me)...');
  const me = await req('/users/me', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  assert.equal(me.status, 200);
  assert.equal(me.body.email, email);

  console.log('7. Renovando access token (POST /auth/refresh)...');
  const refreshed = await req('/auth/refresh', {
    method: 'POST',
    body: JSON.stringify({ refreshToken }),
  });
  assert.equal(refreshed.status, 200);
  assert.ok(refreshed.body.accessToken);

  console.log('8. Cerrando sesión (POST /auth/logout)...');
  const logout = await req('/auth/logout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${refreshed.body.accessToken}` },
  });
  assert.equal(logout.status, 200);

  console.log('9. Verificando invalidación tras logout (401 en /users/me y /auth/refresh)...');
  const afterLogoutMe = await req('/users/me', {
    headers: { Authorization: `Bearer ${refreshed.body.accessToken}` },
  });
  assert.equal(afterLogoutMe.status, 401);

  const afterLogoutRefresh = await req('/auth/refresh', {
    method: 'POST',
    body: JSON.stringify({ refreshToken }),
  });
  assert.equal(afterLogoutRefresh.status, 401);

  console.log('OK: Todas las pruebas de integración E2E pasaron correctamente.');
}

run().catch((err) => {
  console.error('FALLO en pruebas de integración:', err);
  process.exit(1);
});
