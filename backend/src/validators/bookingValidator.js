const { body, query } = require('express-validator');

const timeFormatRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

const createBookingValidator = [
  body('spaceId').isMongoId().withMessage('Valid spaceId is required'),
  body('date')
    .isISO8601()
    .withMessage('Valid date in YYYY-MM-DD format is required')
    .custom((value) => {
      const inputDate = new Date(value);
      inputDate.setUTCHours(0, 0, 0, 0);
      const today = new Date();
      today.setUTCHours(0, 0, 0, 0);
      if (inputDate < today) {
        throw new Error('Booking date cannot be in the past');
      }
      return true;
    }),
  body('startTime')
    .matches(timeFormatRegex)
    .withMessage('Start time must be in HH:mm 24-hour format'),
  body('endTime')
    .matches(timeFormatRegex)
    .withMessage('End time must be in HH:mm 24-hour format')
    .custom((endTime, { req }) => {
      if (req.body.startTime && endTime <= req.body.startTime) {
        throw new Error('End time must be strictly after start time');
      }
      return true;
    }),
];

module.exports = {
  createBookingValidator,
};
