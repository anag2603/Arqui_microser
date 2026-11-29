const express = require('express');
const registerRoute = require('./routes/register');
const loginRoute = require('./routes/login');
const refreshRoute = require('./routes/refresh');
const logoutRoute = require('./routes/logout');

const app = express();
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'auth-service' });
});

app.use('/auth', registerRoute);
app.use('/auth', loginRoute);
app.use('/auth', refreshRoute);
app.use('/auth', logoutRoute);

module.exports = app;
