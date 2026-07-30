const express = require('express');
const router = express.Router();
const spaceController = require('../controllers/spaceController');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  spaceCreateValidator,
  spaceUpdateValidator,
} = require('../validators/spaceValidator');

// Public visitor routes
router.get('/', spaceController.getSpaces);
router.get('/:id', spaceController.getSpaceById);
router.get('/:id/availability', spaceController.getSpaceAvailability);

// Admin protected routes
router.post(
  '/',
  authenticate,
  authorize('admin'),
  spaceCreateValidator,
  validate,
  spaceController.createSpace
);

router.put(
  '/:id',
  authenticate,
  authorize('admin'),
  spaceUpdateValidator,
  validate,
  spaceController.updateSpace
);

router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  spaceController.deleteSpace
);

module.exports = router;
