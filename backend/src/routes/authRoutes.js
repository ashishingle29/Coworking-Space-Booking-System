const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authLimiter } = require('../middleware/rateLimit');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const {
  registerValidator,
  loginValidator,
  refreshValidator,
} = require('../validators/authValidator');

router.post('/register', authLimiter, registerValidator, validate, authController.register);
router.post('/login', authLimiter, loginValidator, validate, authController.login);
router.post('/refresh', refreshValidator, validate, authController.refresh);
router.post('/logout', authenticate, authController.logout);

module.exports = router;
