const servicio = require("../services/auth.service");
const servicioCliente = require("../services/cliente-auth.service");

async function login(req, res) {
  const { email, password } = req.body;
  res.status(200).json(await servicio.login(email, password));
}

async function perfil(req, res) {
  res.status(200).json(await servicio.perfil(req.usuario.id));
}

async function solicitarCodigoCliente(req, res) {
  const { telefono } = req.body;
  res.status(200).json(await servicioCliente.solicitarCodigo(telefono));
}

async function verificarCodigoCliente(req, res) {
  const { telefono, codigo } = req.body;
  res.status(200).json(await servicioCliente.verificarCodigo(telefono, codigo));
}

module.exports = {
  login,
  perfil,
  solicitarCodigoCliente,
  verificarCodigoCliente,
};
