const Booking = require('../models/Booking');
const Space = require('../models/Space');
const Lock = require('../models/Lock');
const MaintenanceBlock = require('../models/MaintenanceBlock');
const mongoose = require('mongoose');

const timeToMinutes = (timeStr) => {
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
};

const createBooking = async (req, res, next) => {
  try {
    const { spaceId, date, startTime, endTime } = req.body;
    const userId = req.user.id;

    // Verify space exists
    const space = await Space.findById(spaceId);
    if (!space) {
      return res.status(404).json({
        error: {
          message: 'Space not found',
          code: 'NOT_FOUND',
        },
      });
    }

    const targetDate = new Date(date);
    targetDate.setUTCHours(0, 0, 0, 0);

    const maxRetries = 3;
    let result = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      const session = await mongoose.startSession();
      session.startTransaction();

      try {
        // 1. Lock write to trigger write-write conflict on concurrent transactions for same spaceId
        let lockDoc = await Lock.findOneAndUpdate(
          { _id: spaceId },
          { lockedAt: new Date() },
          { session, new: true }
        );

        if (!lockDoc) {
          await Lock.create([{ _id: spaceId, lockedAt: new Date() }], { session });
        }

        // 2. Query existing pending/approved bookings
        const existingBookings = await Booking.find({
          spaceId,
          date: targetDate,
          status: { $in: ['pending', 'approved'] },
        }).session(session);

        const newStart = timeToMinutes(startTime);
        const newEnd = timeToMinutes(endTime);

        const isBookingOverlap = existingBookings.some((b) => {
          const bStart = timeToMinutes(b.startTime);
          const bEnd = timeToMinutes(b.endTime);
          return bStart < newEnd && newStart < bEnd;
        });

        if (isBookingOverlap) {
          await session.abortTransaction();
          session.endSession();
          return res.status(409).json({
            error: {
              message: 'The requested time slot overlaps with an existing booking',
              code: 'BOOKING_CONFLICT',
            },
          });
        }

        // 3. Query maintenance blocks
        const nextDate = new Date(targetDate);
        nextDate.setDate(nextDate.getDate() + 1);

        const maintenanceBlocks = await MaintenanceBlock.find({
          spaceId,
          startDatetime: { $lt: nextDate },
          endDatetime: { $gt: targetDate },
        }).session(session);

        const [sH, sM] = startTime.split(':').map(Number);
        const [eH, eM] = endTime.split(':').map(Number);

        const bStartDt = new Date(targetDate);
        bStartDt.setUTCHours(sH, sM, 0, 0);

        const bEndDt = new Date(targetDate);
        bEndDt.setUTCHours(eH, eM, 0, 0);

        const isMaintenanceOverlap = maintenanceBlocks.some((mb) => {
          const mbStart = new Date(mb.startDatetime);
          const mbEnd = new Date(mb.endDatetime);
          return mbStart < bEndDt && bStartDt < mbEnd;
        });

        if (isMaintenanceOverlap) {
          await session.abortTransaction();
          session.endSession();
          return res.status(409).json({
            error: {
              message: 'The requested time slot overlaps with scheduled maintenance',
              code: 'BOOKING_CONFLICT',
            },
          });
        }

        // 4. Create booking document inside transaction
        const [newBooking] = await Booking.create(
          [
            {
              spaceId,
              userId,
              date: targetDate,
              startTime,
              endTime,
              status: 'pending',
            },
          ],
          { session }
        );

        await session.commitTransaction();
        session.endSession();

        result = newBooking;
        break; // Successfully booked, exit retry loop
      } catch (error) {
        await session.abortTransaction();
        session.endSession();

        const isTransientError =
          error.hasErrorLabel && error.hasErrorLabel('TransientTransactionError');
        const isWriteConflict = error.code === 112 || (error.message && error.message.includes('WriteConflict'));

        if ((isTransientError || isWriteConflict) && attempt < maxRetries) {
          console.warn(`Transient transaction collision on attempt ${attempt}, retrying...`);
          await new Promise((resolve) => setTimeout(resolve, 50 * attempt));
          continue;
        }
        throw error;
      }
    }

    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
};

const getMyBookings = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const bookings = await Booking.find({ userId })
      .populate('spaceId', 'name type capacity amenities')
      .sort({ date: -1, startTime: -1 });

    res.json(bookings);
  } catch (error) {
    next(error);
  }
};

const cancelBooking = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const booking = await Booking.findById(id);
    if (!booking) {
      return res.status(404).json({
        error: {
          message: 'Booking not found',
          code: 'NOT_FOUND',
        },
      });
    }

    if (booking.userId.toString() !== userId) {
      return res.status(403).json({
        error: {
          message: 'You can only cancel your own bookings',
          code: 'FORBIDDEN',
        },
      });
    }

    if (!['pending', 'approved'].includes(booking.status)) {
      return res.status(400).json({
        error: {
          message: `Cannot cancel booking with status '${booking.status}'`,
          code: 'VALIDATION_ERROR',
        },
      });
    }

    // PDF Spec Requirement: Future bookings only
    const now = new Date();
    const dateObj = new Date(booking.date);
    const dateStr = dateObj.toISOString().split('T')[0];
    const bookingStart = new Date(`${dateStr}T${booking.startTime.padStart(5, '0')}:00`);

    if (bookingStart <= now) {
      return res.status(400).json({
        error: {
          message: 'Only future bookings can be cancelled. Past or currently active bookings cannot be cancelled.',
          code: 'VALIDATION_ERROR',
        },
      });
    }

    booking.status = 'cancelled';
    await booking.save();

    res.json({
      message: 'Booking cancelled successfully',
      booking,
    });
  } catch (error) {
    next(error);
  }
};

const getAllBookings = async (req, res, next) => {
  try {
    const { status, date, spaceId } = req.query;
    const filter = {};

    if (status) {
      filter.status = status;
    }

    if (spaceId) {
      filter.spaceId = spaceId;
    }

    if (date) {
      const targetDate = new Date(date);
      targetDate.setUTCHours(0, 0, 0, 0);
      filter.date = targetDate;
    }

    const bookings = await Booking.find(filter)
      .populate('spaceId', 'name type capacity')
      .populate('userId', 'name email')
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (error) {
    next(error);
  }
};

const approveBooking = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const { id } = req.params;

    const booking = await Booking.findById(id).session(session);
    if (!booking) {
      await session.abortTransaction();
      session.endSession();
      return res.status(404).json({
        error: {
          message: 'Booking not found',
          code: 'NOT_FOUND',
        },
      });
    }

    if (booking.status !== 'pending') {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({
        error: {
          message: `Only pending bookings can be approved (current status: ${booking.status})`,
          code: 'VALIDATION_ERROR',
        },
      });
    }

    // 1. Set status to approved
    booking.status = 'approved';
    await booking.save({ session });

    // 2. Query all other pending bookings for same spaceId + date that overlap
    const pendingBookings = await Booking.find({
      _id: { $ne: booking._id },
      spaceId: booking.spaceId,
      date: booking.date,
      status: 'pending',
    }).session(session);

    const appStart = timeToMinutes(booking.startTime);
    const appEnd = timeToMinutes(booking.endTime);

    const toRejectIds = pendingBookings
      .filter((p) => {
        const pStart = timeToMinutes(p.startTime);
        const pEnd = timeToMinutes(p.endTime);
        return pStart < appEnd && appStart < pEnd;
      })
      .map((p) => p._id);

    if (toRejectIds.length > 0) {
      await Booking.updateMany(
        { _id: { $in: toRejectIds } },
        { status: 'rejected' },
        { session }
      );
    }

    await session.commitTransaction();
    session.endSession();

    console.log(`Email notification stub: Booking ${booking._id} approved for user ${booking.userId}`);

    res.json({
      message: 'Booking approved and overlapping pending requests auto-rejected',
      booking,
      autoRejectedCount: toRejectIds.length,
    });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    next(error);
  }
};

const rejectBooking = async (req, res, next) => {
  try {
    const { id } = req.params;
    const booking = await Booking.findById(id);

    if (!booking) {
      return res.status(404).json({
        error: {
          message: 'Booking not found',
          code: 'NOT_FOUND',
        },
      });
    }

    booking.status = 'rejected';
    await booking.save();

    console.log(`Email notification stub: Booking ${booking._id} rejected`);

    res.json({
      message: 'Booking rejected',
      booking,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createBooking,
  getMyBookings,
  cancelBooking,
  getAllBookings,
  approveBooking,
  rejectBooking,
};
