const servicio = require('../services/auth.service');

async function login(req, res) {
  const { email, password } = req.body;
  res.status(200).json(await servicio.login(email, password));
}

async function perfil(req, res) {
  res.status(200).json(await servicio.perfil(req.usuario.id));
}

module.exports = { login, perfil };
