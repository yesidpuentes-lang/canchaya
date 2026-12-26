const { Router } = require('express');
const ctrl = require('../controllers/canchas.controller');
const v = require('../validators/canchas.validator');
const validar = require('../middlewares/validar');
const { soloAdmin } = require('../middlewares/auth');

const router = Router();

router.get('/', v.listar, validar, ctrl.listar);
router.get('/:id', v.porId, validar, ctrl.obtener);
router.get('/:id/disponibilidad', v.disponibilidad, validar, ctrl.disponibilidad);
router.post('/', soloAdmin, v.crear, validar, ctrl.crear);
router.put('/:id', soloAdmin, v.actualizar, validar, ctrl.actualizar);
router.delete('/:id', soloAdmin, v.porId, validar, ctrl.eliminar);

module.exports = router;
