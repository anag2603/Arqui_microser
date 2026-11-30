const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const app = require('./app');
const { ensureSchema } = require('./db');

const PORT = Number(process.env.STORE_PORT || 3003);

async function start() {
  for (let attempt = 1; attempt <= 10; attempt += 1) {
    try {
      await ensureSchema();
      break;
    } catch (err) {
      if (attempt === 10) throw err;
      console.warn(`Esperando PostgreSQL para store_db (intento ${attempt}/10)...`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }

  app.listen(PORT, () => {
    console.log(`store-service escuchando en puerto ${PORT}`);
  });
}

start().catch((err) => {
  console.error('Error fatal al iniciar store-service:', err);
  process.exit(1);
});
