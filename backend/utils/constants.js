const ALLOWED_TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

const VISIT_TYPES = ['in-person', 'video'];

const STATUS_FLOW = ['booked', 'checked-in', 'in-consultation', 'completed'];

const ALL_STATUSES = [...STATUS_FLOW, 'cancelled'];

/**
 * Normalize a date string (YYYY-MM-DD or ISO) to UTC midnight
 * so two bookings on the same calendar day compare equal in MongoDB.
 */
const normalizeDateToUTC = (dateInput) => {
  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput.trim())) {
    const [year, month, day] = dateInput.trim().split('-').map(Number);
    const d = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
    if (
      d.getUTCFullYear() !== year ||
      d.getUTCMonth() !== month - 1 ||
      d.getUTCDate() !== day
    ) {
      return null;
    }
    return d;
  }

  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  return new Date(
    Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate(), 0, 0, 0, 0)
  );
};

module.exports = {
  ALLOWED_TIME_SLOTS,
  VISIT_TYPES,
  STATUS_FLOW,
  ALL_STATUSES,
  normalizeDateToUTC,
};
