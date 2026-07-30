const mongoose = require('mongoose');

const maintenanceBlockSchema = new mongoose.Schema(
  {
    spaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Space',
      required: [true, 'Space ID is required'],
      index: true,
    },
    startDatetime: {
      type: Date,
      required: [true, 'Start datetime is required'],
    },
    endDatetime: {
      type: Date,
      required: [true, 'End datetime is required'],
    },
    reason: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('MaintenanceBlock', maintenanceBlockSchema);
