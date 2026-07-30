const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    spaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Space',
      required: [true, 'Space ID is required'],
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    date: {
      type: Date,
      required: [true, 'Booking date is required'],
      index: true,
    },
    startTime: {
      type: String,
      required: [true, 'Start time is required'],
      // Expected HH:mm 24h format
    },
    endTime: {
      type: String,
      required: [true, 'End time is required'],
      // Expected HH:mm 24h format
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'cancelled'],
      default: 'pending',
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

bookingSchema.index({ spaceId: 1, date: 1, status: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
