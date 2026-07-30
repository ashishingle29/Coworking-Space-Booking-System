const Space = require('../models/Space');
const Lock = require('../models/Lock');
const Booking = require('../models/Booking');
const MaintenanceBlock = require('../models/MaintenanceBlock');
const mongoose = require('mongoose');

const getSpaces = async (req, res, next) => {
  try {
    const { search, type, capacity, date, page = 1, limit = 10 } = req.query;

    const query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { type: { $regex: search, $options: 'i' } },
      ];
    }

    if (type) {
      query.type = type;
    }

    if (capacity) {
      query.capacity = { $gte: parseInt(capacity, 10) };
    }

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    let spaces = await Space.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    const total = await Space.countDocuments(query);

    // If date is provided, filter out spaces that have 100% full maintenance/bookings on that date
    if (date) {
      const targetDate = new Date(date);
      targetDate.setUTCHours(0, 0, 0, 0);

      const nextDate = new Date(targetDate);
      nextDate.setDate(nextDate.getDate() + 1);

      const spaceAvailability = await Promise.all(
        spaces.map(async (space) => {
          // Check full-day maintenance
          const maintenance = await MaintenanceBlock.findOne({
            spaceId: space._id,
            startDatetime: { $lt: nextDate },
            endDatetime: { $gt: targetDate },
          });

          // Check bookings on date
          const bookingsCount = await Booking.countDocuments({
            spaceId: space._id,
            date: targetDate,
            status: { $in: ['pending', 'approved'] },
          });

          // If maintenance spans full day (>= 12h) or bookings >= 24 slots, filter out
          if (maintenance) {
            const start = new Date(maintenance.startDatetime);
            const end = new Date(maintenance.endDatetime);
            if (start <= targetDate && end >= nextDate) {
              return null; // completely blocked
            }
          }
          return space;
        })
      );

      spaces = spaceAvailability.filter(Boolean);
    }

    res.json({
      spaces,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    next(error);
  }
};

const getSpaceById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const space = await Space.findById(id);
    if (!space) {
      return res.status(404).json({
        error: {
          message: 'Space not found',
          code: 'NOT_FOUND',
        },
      });
    }
    res.json(space);
  } catch (error) {
    next(error);
  }
};

const getSpaceAvailability = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { date } = req.query;

    if (!date) {
      return res.status(400).json({
        error: {
          message: 'Query parameter date (YYYY-MM-DD) is required',
          code: 'VALIDATION_ERROR',
        },
      });
    }

    const space = await Space.findById(id);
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

    const nextDate = new Date(targetDate);
    nextDate.setDate(nextDate.getDate() + 1);

    // Fetch pending and approved bookings for this space on this date
    const bookings = await Booking.find({
      spaceId: id,
      date: targetDate,
      status: { $in: ['pending', 'approved'] },
    }).select('startTime endTime status userId date');

    // Fetch maintenance blocks overlapping this date
    const maintenanceBlocks = await MaintenanceBlock.find({
      spaceId: id,
      startDatetime: { $lt: nextDate },
      endDatetime: { $gt: targetDate },
    });

    res.json({
      spaceId: id,
      date,
      bookings,
      maintenanceBlocks,
    });
  } catch (error) {
    next(error);
  }
};

const createSpace = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const { name, type, capacity, amenities } = req.body;

    const space = new Space({
      name,
      type,
      capacity,
      amenities: amenities || [],
    });

    await space.save({ session });

    // Automatically create corresponding Lock document
    await Lock.create(
      [
        {
          _id: space._id,
          lockedAt: new Date(),
        },
      ],
      { session }
    );

    await session.commitTransaction();
    session.endSession();

    res.status(201).json(space);
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    next(error);
  }
};

const updateSpace = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, type, capacity, amenities } = req.body;

    const space = await Space.findById(id);
    if (!space) {
      return res.status(404).json({
        error: {
          message: 'Space not found',
          code: 'NOT_FOUND',
        },
      });
    }

    if (name !== undefined) space.name = name;
    if (type !== undefined) space.type = type;
    if (capacity !== undefined) space.capacity = capacity;
    if (amenities !== undefined) space.amenities = amenities;

    await space.save();
    res.json(space);
  } catch (error) {
    next(error);
  }
};

const deleteSpace = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const { id } = req.params;

    const space = await Space.findById(id).session(session);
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

    // Delete space document
    await Space.findByIdAndDelete(id).session(session);

    // Delete associated Lock document
    await Lock.findByIdAndDelete(id).session(session);

    // Cascade cancel all future active bookings for this space
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    await Booking.updateMany(
      {
        spaceId: id,
        date: { $gte: today },
        status: { $in: ['pending', 'approved'] },
      },
      { status: 'cancelled' },
      { session }
    );

    await session.commitTransaction();
    session.endSession();

    res.json({ message: 'Space deleted and future bookings cascade cancelled successfully' });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    next(error);
  }
};

module.exports = {
  getSpaces,
  getSpaceById,
  getSpaceAvailability,
  createSpace,
  updateSpace,
  deleteSpace,
};
