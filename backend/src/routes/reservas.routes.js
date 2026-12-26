const { Router } = require("express");
const ctrl = require("../controllers/reservas.controller");
const v = require("../validators/reservas.validator");
const validar = require("../middlewares/validar");
const { soloAdmin, soloAdminOCliente } = require("../middlewares/auth");

const router = Router();

router.get("/", soloAdminOCliente, v.listar, validar, ctrl.listar);
router.get("/:id", soloAdminOCliente, v.porId, validar, ctrl.obtener);
router.post("/", soloAdminOCliente, v.crear, validar, ctrl.crear);
router.put("/:id", soloAdminOCliente, v.actualizar, validar, ctrl.actualizar);
router.patch(
  "/:id/cancelar",
  soloAdminOCliente,
  v.porId,
  validar,
  ctrl.cancelar
);
router.delete("/:id", soloAdmin, v.porId, validar, ctrl.eliminar);

router.patch(
  "/:id/inasistencia",
  soloAdmin,
  v.porId,
  validar,
  ctrl.registrarInasistencia
);

module.exports = router;
