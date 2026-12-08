const errorHandler = (err, req, res, next) => {
  // 1. Mongoose ValidationError -> 400
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: messages.join('; '),
      errors: messages,
    });
  }

  // 2. MongoDB Duplicate Key Error (code 11000) -> 409
  if (err.code === 11000) {
    const keys = err.keyPattern ? Object.keys(err.keyPattern) : [];
    let message = 'Duplicate value detected. Please use a different value.';

    if (keys.includes('email')) {
      message = 'An account with this email is already registered.';
    } else if (keys.includes('doctorId') && keys.includes('timeSlot')) {
      message = 'This time slot is already booked for the selected doctor.';
    } else if (keys.length > 0) {
      message = `Duplicate value for ${keys.join(', ')}. Please use a different value.`;
    }

    return res.status(409).json({
      success: false,
      message,
    });
  }

  // 3. Mongoose CastError (invalid ObjectId) -> 400
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid ${err.path || 'ID'} format.`,
    });
  }

  // 4. Malformed JSON body -> 400
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON payload in request body.',
    });
  }

  // 5. Fallback server error -> never expose stack trace or raw internal errors
  const statusCode = err.statusCode || 500;
  return res.status(statusCode).json({
    success: false,
    message: statusCode === 500 ? 'Internal server error.' : err.message || 'Request failed.',
  });
};

module.exports = errorHandler;
