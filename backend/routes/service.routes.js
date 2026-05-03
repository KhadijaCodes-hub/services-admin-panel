
const express = require('express');
const router  = express.Router();

const { getAllServices, getServiceById, createService, updateService, deleteService, getStats } =
  require('../controllers/service.controller');
const { authMiddleware, requireRole } = require('../middleware/auth.middleware');
const { serviceValidation }           = require('../middleware/validation.middleware');
router.get('/',       getAllServices);
router.get('/stats',  getStats);
router.get('/:id',    getServiceById);
router.post('/',      authMiddleware, requireRole('admin', 'superadmin'), serviceValidation, createService);
router.put('/:id',    authMiddleware, requireRole('admin', 'superadmin'), serviceValidation, updateService);
router.delete('/:id', authMiddleware, requireRole('admin', 'superadmin'), deleteService);

module.exports = router;