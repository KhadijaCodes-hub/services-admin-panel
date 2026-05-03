
const express = require('express');
const router  = express.Router();

const { login, logout, getMe, register } = require('../controllers/auth.controller');
const { authMiddleware, requireRole }     = require('../middleware/auth.middleware');
const { loginValidation }                 = require('../middleware/validation.middleware');

router.post('/login',    loginValidation,                            login);
router.post('/logout',   authMiddleware,                             logout);
router.get('/me',        authMiddleware,                             getMe);
router.post('/register', authMiddleware, requireRole('superadmin'), register);

module.exports = router;