const { Router } = require('express');
const mongoose = require('mongoose');

const router = Router();

router.get('/health', (_req, res) => {
  const estados = ['desconectada', 'conectada', 'conectando', 'desconectando'];
  const bd = estados[mongoose.connection.readyState] || 'desconocido';
  res.status(bd === 'conectada' ? 200 : 503).json({
    estado: bd === 'conectada' ? 'ok' : 'degradado',
    baseDeDatos: bd,
    version: process.env.npm_package_version || '1.0.0',
    hora: new Date().toISOString(),
  });
});

router.use('/auth', require('./auth.routes'));
router.use('/canchas', require('./canchas.routes'));
router.use('/reservas', require('./reservas.routes'));

module.exports = router;
