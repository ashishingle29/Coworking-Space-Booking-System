const mongoose = require('mongoose');

const lockSchema = new mongoose.Schema(
  {
    _id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Space',
      required: true,
    },
    lockedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
    _id: false, // _id provided explicitly matching spaceId
  }
);

module.exports = mongoose.model('Lock', lockSchema);
