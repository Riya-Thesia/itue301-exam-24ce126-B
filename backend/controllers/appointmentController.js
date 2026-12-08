const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const appointmentEvents = require('../events/appointmentEvents');
const { STATUS_FLOW } = require('../utils/constants');

// POST /api/v1/appointments (Patient only)
const bookAppointment = async (req, res, next) => {
  try {
    const { doctorId, date, timeSlot, visitType } = req.validatedAppointment;

    // (a) Verify doctor exists and is available
    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(400).json({
        success: false,
        message: 'Selected doctor does not exist.',
      });
    }
    if (!doctor.isAvailable) {
      return res.status(400).json({
        success: false,
        message: `${doctor.name} is currently not available for bookings.`,
      });
    }

    // (b) Prevent double-booking the same doctor, date, and timeSlot (non-cancelled)
    const existingAppointment = await Appointment.findOne({
      doctorId,
      date,
      timeSlot,
      status: { $ne: 'cancelled' },
    });

    if (existingAppointment) {
      return res.status(409).json({
        success: false,
        message: `Slot ${timeSlot} on ${date.toISOString().split('T')[0]} is already booked for ${doctor.name}.`,
      });
    }

    // (c) Compute fee on server (video visit = 80% rounded to nearest rupee)
    const fee =
      visitType === 'video'
        ? Math.round(doctor.consultationFee * 0.8)
        : doctor.consultationFee;

    // (d) Generate unique appointment number
    const randomDigits = Math.floor(100 + Math.random() * 900);
    const appointmentNo = `MS${Date.now()}${randomDigits}`;

    // (e) Save appointment (also protected at DB level by partial unique index)
    const appointment = await Appointment.create({
      appointmentNo,
      patientId: req.user.id,
      doctorId,
      date,
      timeSlot,
      visitType,
      fee,
      status: 'booked',
    });

    await appointment.populate('doctorId', 'name specialization');

    // Emit background simulated SMS reminder event without blocking the HTTP response
    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: appointment.date,
      timeSlot: appointment.timeSlot,
    });

    return res.status(201).json({
      success: true,
      message: 'Appointment booked successfully.',
      appointment,
    });
  } catch (err) {
    return next(err);
  }
};

// GET /api/v1/appointments/my (Patient or Doctor)
// - Patient: returns appointments booked by req.user.id
// - Doctor : returns appointments assigned to the logged-in doctor's Doctor record
const getMyAppointments = async (req, res, next) => {
  try {
    if (req.user.role === 'doctor') {
      const doctorUser = await User.findById(req.user.id).lean();
      if (!doctorUser) {
        return res.status(404).json({
          success: false,
          message: 'Doctor user account not found.',
        });
      }

      // Resolve linked Doctor record via explicit doctorId ref, with name fallback
      let linkedDoctorId = doctorUser.doctorId || null;
      if (!linkedDoctorId) {
        const doctorProfile = await Doctor.findOne({ name: doctorUser.name }).lean();
        if (doctorProfile) {
          linkedDoctorId = doctorProfile._id;
        }
      }

      if (!linkedDoctorId) {
        return res.status(200).json({
          success: true,
          count: 0,
          appointments: [],
        });
      }

      const appointments = await Appointment.find({ doctorId: linkedDoctorId })
        .sort({ date: -1, timeSlot: 1 })
        .populate('doctorId', 'name specialization')
        .populate('patientId', 'name email phone');

      return res.status(200).json({
        success: true,
        count: appointments.length,
        appointments,
      });
    }

    // Default (patient role): return logged-in patient's appointments sorted newest first
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1, createdAt: -1 })
      .populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      count: appointments.length,
      appointments,
    });
  } catch (err) {
    return next(err);
  }
};

// PATCH /api/v1/appointments/:id/cancel (Owner only)
const cancelAppointment = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own appointments.',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel appointment in '${appointment.status}' status. Only 'booked' appointments can be cancelled.`,
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      message: 'Appointment cancelled successfully.',
      appointment,
    });
  } catch (err) {
    return next(err);
  }
};

// PATCH /api/v1/appointments/:id/status (Doctor only)
const updateAppointmentStatus = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    const currentIndex = STATUS_FLOW.indexOf(appointment.status);
    if (currentIndex === -1 || currentIndex === STATUS_FLOW.length - 1) {
      return res.status(400).json({
        success: false,
        message: `Cannot advance status from '${appointment.status}'.`,
      });
    }

    const expectedNextStatus = STATUS_FLOW[currentIndex + 1];
    const requestedStatus = req.body && req.body.status;

    if (requestedStatus !== undefined && requestedStatus !== expectedNextStatus) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from '${appointment.status}' to '${requestedStatus}'. Expected '${expectedNextStatus}'.`,
      });
    }

    appointment.status = expectedNextStatus;
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');
    await appointment.populate('patientId', 'name email phone');

    return res.status(200).json({
      success: true,
      message: `Appointment status updated to '${expectedNextStatus}'.`,
      appointment,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  bookAppointment,
  getMyAppointments,
  cancelAppointment,
  updateAppointmentStatus,
};
