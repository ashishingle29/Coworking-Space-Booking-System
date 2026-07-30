const mongoose = require('mongoose');

const spaceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Space name is required'],
      trim: true,
    },
    type: {
      type: String,
      enum: ['desk', 'room'],
      required: [true, 'Space type is required'],
      index: true,
    },
    capacity: {
      type: Number,
      required: [true, 'Capacity is required'],
      min: [1, 'Capacity must be at least 1'],
      index: true,
    },
    amenities: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

spaceSchema.index({ name: 'text' });

module.exports = mongoose.model('Space', spaceSchema);
