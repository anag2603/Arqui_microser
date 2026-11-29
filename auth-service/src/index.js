const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const app = require('./app');
const { ensureSchema } = require('./db');

const port = process.env.AUTH_PORT || 3001;

ensureSchema()
  .then(() => app.listen(port, () => console.log(`auth-service escuchando en el puerto ${port}`)))
  .catch((err) => {
    console.error('No se pudo preparar la base de datos:', err.message);
    process.exit(1);
  });
