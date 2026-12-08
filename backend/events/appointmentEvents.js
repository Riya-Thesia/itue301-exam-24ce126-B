const EventEmitter = require('events');

class AppointmentEventEmitter extends EventEmitter {}

// Export a single shared instance across the backend
const appointmentEvents = new AppointmentEventEmitter();

module.exports = appointmentEvents;
