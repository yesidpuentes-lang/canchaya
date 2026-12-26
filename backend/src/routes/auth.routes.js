const { Router } = require("express");
const ctrl = require("../controllers/auth.controller");
const v = require("../validators/auth.validator");
const validar = require("../middlewares/validar");
const { soloAdmin } = require("../middlewares/auth");

const router = Router();

router.post("/login", v.login, validar, ctrl.login);
router.post(
  "/cliente/solicitar-codigo",
  v.solicitarCodigo,
  validar,
  ctrl.solicitarCodigoCliente
);
router.post(
  "/cliente/verificar-codigo",
  v.verificarCodigo,
  validar,
  ctrl.verificarCodigoCliente
);
router.get("/perfil", soloAdmin, ctrl.perfil);

module.exports = router;
