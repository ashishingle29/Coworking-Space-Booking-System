const MaintenanceBlock = require('../models/MaintenanceBlock');
const Booking = require('../models/Booking');
const Space = require('../models/Space');
const mongoose = require('mongoose');

const timeToMinutes = (timeStr) => {
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
};

const createMaintenanceBlock = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const { spaceId, startDatetime, endDatetime, reason } = req.body;

    const space = await Space.findById(spaceId).session(session);
    if (!space) {
      await session.abortTransaction();
      session.endSession();
      return res.status(404).json({
        error: {
          message: 'Space not found',
          code: 'NOT_FOUND',
        },
      });
    }

    const mbStart = new Date(startDatetime);
    const mbEnd = new Date(endDatetime);

    // Convert startDatetime and endDatetime to date boundaries
    const mbStartDateOnly = new Date(mbStart);
    mbStartDateOnly.setUTCHours(0, 0, 0, 0);

    const mbEndDateOnly = new Date(mbEnd);
    mbEndDateOnly.setUTCHours(0, 0, 0, 0);

    // 1. Check for overlapping APPROVED bookings
    const approvedBookings = await Booking.find({
      spaceId,
      status: 'approved',
      date: { $gte: mbStartDateOnly, $lte: mbEndDateOnly },
    }).session(session);

    const hasApprovedConflict = approvedBookings.some((b) => {
      const bDate = new Date(b.date);
      const [startH, startM] = b.startTime.split(':').map(Number);
      const [endH, endM] = b.endTime.split(':').map(Number);

      const bStartDt = new Date(bDate);
      bStartDt.setUTCHours(startH, startM, 0, 0);

      const bEndDt = new Date(bDate);
      bEndDt.setUTCHours(endH, endM, 0, 0);

      return bStartDt < mbEnd && mbStart < bEndDt;
    });

    if (hasApprovedConflict) {
      await session.abortTransaction();
      session.endSession();
      return res.status(409).json({
        error: {
          message: 'Cannot schedule maintenance: overlaps with an approved booking',
          code: 'BOOKING_CONFLICT',
        },
      });
    }

    // 2. Query PENDING bookings that overlap and auto-reject them
    const pendingBookings = await Booking.find({
      spaceId,
      status: 'pending',
      date: { $gte: mbStartDateOnly, $lte: mbEndDateOnly },
    }).session(session);

    const toRejectIds = pendingBookings
      .filter((b) => {
        const bDate = new Date(b.date);
        const [startH, startM] = b.startTime.split(':').map(Number);
        const [endH, endM] = b.endTime.split(':').map(Number);

        const bStartDt = new Date(bDate);
        bStartDt.setUTCHours(startH, startM, 0, 0);

        const bEndDt = new Date(bDate);
        bEndDt.setUTCHours(endH, endM, 0, 0);

        return bStartDt < mbEnd && mbStart < bEndDt;
      })
      .map((b) => b._id);

    if (toRejectIds.length > 0) {
      await Booking.updateMany(
        { _id: { $in: toRejectIds } },
        { status: 'rejected' },
        { session }
      );
    }

    // 3. Create MaintenanceBlock
    const [maintenanceBlock] = await MaintenanceBlock.create(
      [
        {
          spaceId,
          startDatetime: mbStart,
          endDatetime: mbEnd,
          reason: reason || 'Scheduled maintenance',
        },
      ],
      { session }
    );

    await session.commitTransaction();
    session.endSession();

    res.status(201).json({
      maintenanceBlock,
      autoRejectedPendingBookingsCount: toRejectIds.length,
    });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    next(error);
  }
};

const getMaintenanceBlocks = async (req, res, next) => {
  try {
    const { spaceId } = req.query;
    const filter = spaceId ? { spaceId } : {};

    const blocks = await MaintenanceBlock.find(filter)
      .populate('spaceId', 'name type')
      .sort({ startDatetime: -1 });

    res.json(blocks);
  } catch (error) {
    next(error);
  }
};

const deleteMaintenanceBlock = async (req, res, next) => {
  try {
    const { id } = req.params;
    const block = await MaintenanceBlock.findByIdAndDelete(id);
    if (!block) {
      return res.status(404).json({
        error: {
          message: 'Maintenance block not found',
          code: 'NOT_FOUND',
        },
      });
    }
    res.json({ message: 'Maintenance block deleted' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createMaintenanceBlock,
  getMaintenanceBlocks,
  deleteMaintenanceBlock,
};
