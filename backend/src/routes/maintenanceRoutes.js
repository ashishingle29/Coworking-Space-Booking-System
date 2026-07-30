const express = require('express');
const router = express.Router();
const maintenanceController = require('../controllers/maintenanceController');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createMaintenanceValidator } = require('../validators/maintenanceValidator');

router.use(authenticate);

// Visitor / Member read blocks
router.get('/', maintenanceController.getMaintenanceBlocks);

// Admin create / delete maintenance blocks
router.post(
  '/',
  authorize('admin'),
  createMaintenanceValidator,
  validate,
  maintenanceController.createMaintenanceBlock
);

router.delete('/:id', authorize('admin'), maintenanceController.deleteMaintenanceBlock);

module.exports = router;
