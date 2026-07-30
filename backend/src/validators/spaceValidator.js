const { body, param, query } = require('express-validator');

const spaceCreateValidator = [
  body('name').trim().notEmpty().withMessage('Space name is required'),
  body('type')
    .isIn(['desk', 'room'])
    .withMessage('Space type must be desk or room'),
  body('capacity')
    .isInt({ min: 1 })
    .withMessage('Capacity must be a positive integer'),
  body('amenities')
    .optional()
    .isArray()
    .withMessage('Amenities must be an array of strings'),
];

const spaceUpdateValidator = [
  param('id').isMongoId().withMessage('Invalid space ID'),
  body('name').optional().trim().notEmpty().withMessage('Space name cannot be empty'),
  body('type')
    .optional()
    .isIn(['desk', 'room'])
    .withMessage('Space type must be desk or room'),
  body('capacity')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Capacity must be a positive integer'),
  body('amenities')
    .optional()
    .isArray()
    .withMessage('Amenities must be an array of strings'),
];

module.exports = {
  spaceCreateValidator,
  spaceUpdateValidator,
};
