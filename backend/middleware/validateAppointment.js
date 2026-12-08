const mongoose = require('mongoose');
const { ALLOWED_TIME_SLOTS, VISIT_TYPES, normalizeDateToUTC } = require('../utils/constants');

const validateAppointment = (req, res, next) => {
  const { doctorId, date, timeSlot, visitType = 'in-person' } = req.body || {};

  // 1. Validate doctorId format without hitting the database
  if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid or missing doctorId.',
    });
  }

  // 2. Validate date is valid and not in the past
  if (!date) {
    return res.status(400).json({
      success: false,
      message: 'Appointment date is required.',
    });
  }

  const normalizedDate = normalizeDateToUTC(date);
  if (!normalizedDate) {
    return res.status(400).json({
      success: false,
      message: 'Invalid appointment date format. Use YYYY-MM-DD.',
    });
  }

  const now = new Date();
  const todayUTC = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0));
  if (normalizedDate < todayUTC) {
    return res.status(400).json({
      success: false,
      message: 'Appointment date cannot be in the past.',
    });
  }

  // 3. Validate timeSlot
  if (!timeSlot || !ALLOWED_TIME_SLOTS.includes(timeSlot)) {
    return res.status(400).json({
      success: false,
      message: `Invalid timeSlot. Allowed slots: ${ALLOWED_TIME_SLOTS.join(', ')}.`,
    });
  }

  // 4. Validate visitType
  if (!VISIT_TYPES.includes(visitType)) {
    return res.status(400).json({
      success: false,
      message: `Invalid visitType. Allowed values: ${VISIT_TYPES.join(', ')}.`,
    });
  }

  // Attach sanitized values for the route handler
  req.validatedAppointment = {
    doctorId,
    date: normalizedDate,
    timeSlot,
    visitType,
  };

  return next();
};

module.exports = validateAppointment;
