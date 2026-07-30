const { body } = require('express-validator');

const createMaintenanceValidator = [
  body('spaceId').isMongoId().withMessage('Valid spaceId is required'),
  body('startDatetime')
    .isISO8601()
    .withMessage('Valid ISO8601 startDatetime is required'),
  body('endDatetime')
    .isISO8601()
    .withMessage('Valid ISO8601 endDatetime is required')
    .custom((endDatetime, { req }) => {
      if (req.body.startDatetime && new Date(endDatetime) <= new Date(req.body.startDatetime)) {
        throw new Error('endDatetime must be after startDatetime');
      }
      return true;
    }),
  body('reason').optional().trim(),
];

module.exports = {
  createMaintenanceValidator,
};
