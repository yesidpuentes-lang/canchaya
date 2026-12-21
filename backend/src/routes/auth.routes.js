const { Router } = require('express');
const ctrl = require('../controllers/auth.controller');
const v = require('../validators/auth.validator');
const validar = require('../middlewares/validar');
const { requiereAuth } = require('../middlewares/auth');

const router = Router();

router.post('/login', v.login, validar, ctrl.login);
router.get('/perfil', requiereAuth, ctrl.perfil);

module.exports = router;
