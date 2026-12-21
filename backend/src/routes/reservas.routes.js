const { Router } = require('express');
const ctrl = require('../controllers/reservas.controller');
const v = require('../validators/reservas.validator');
const validar = require('../middlewares/validar');
const { soloAdmin } = require('../middlewares/auth');

const router = Router();

router.get('/', v.listar, validar, ctrl.listar);
router.get('/:id', v.porId, validar, ctrl.obtener);
router.post('/', v.crear, validar, ctrl.crear);
router.put('/:id', v.actualizar, validar, ctrl.actualizar);
router.patch('/:id/cancelar', v.porId, validar, ctrl.cancelar);
router.delete('/:id', soloAdmin, v.porId, validar, ctrl.eliminar);

module.exports = router;
