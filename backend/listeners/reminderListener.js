const appointmentEvents = require('../events/appointmentEvents');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

appointmentEvents.on('appointment-booked', async (payload) => {
  try {
    const { appointmentNo, doctorName, date, timeSlot } = payload || {};
    const formattedDate =
      date instanceof Date ? date.toISOString().split('T')[0] : String(date);

    console.log(
      `[REMINDER] start | ${new Date().toISOString()} | Appointment ${appointmentNo} with ${doctorName} on ${formattedDate} at ${timeSlot}`
    );

    // Simulate an asynchronous 2-second SMS reminder call
    await delay(2000);

    console.log(
      `[REMINDER] done  | ${new Date().toISOString()} | Simulated SMS reminder completed for ${appointmentNo} (${doctorName}, ${formattedDate} ${timeSlot})`
    );
  } catch (err) {
    // Catch and log errors so background listener failures never crash the server
    console.error(`[REMINDER] error | ${new Date().toISOString()} |`, err.message);
  }
});

appointmentEvents.on('error', (err) => {
  console.error(`[REMINDER] emitter error | ${new Date().toISOString()} |`, err.message);
});
