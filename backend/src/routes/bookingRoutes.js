const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createBookingValidator } = require('../validators/bookingValidator');

router.use(authenticate);

// Member routes
router.post('/', authorize('member', 'admin'), createBookingValidator, validate, bookingController.createBooking);
router.get('/me', authorize('member', 'admin'), bookingController.getMyBookings);
router.patch('/:id/cancel', authorize('member', 'admin'), bookingController.cancelBooking);

// Admin routes
router.get('/', authorize('admin'), bookingController.getAllBookings);
router.patch('/:id/approve', authorize('admin'), bookingController.approveBooking);
router.patch('/:id/reject', authorize('admin'), bookingController.rejectBooking);

module.exports = router;
