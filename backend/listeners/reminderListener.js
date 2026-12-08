const appointmentEvents = require('../events/appointmentEvents');

const REMINDER_DELAY_MS = 2000;

function formatDateLabel(dateValue) {
  if (!dateValue) return 'unknown-date';
  const parsed = dateValue instanceof Date ? dateValue : new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return String(dateValue);
  return parsed.toISOString().slice(0, 10);
}

appointmentEvents.on('appointment-booked', async (payload) => {
  try {
    const { appointmentNo, doctorName, date, timeSlot } = payload || {};
    const dateLabel = formatDateLabel(date);

    console.log(
      `[REMINDER] start | ${new Date().toISOString()} | appointmentNo=${appointmentNo} | doctor=${doctorName} | date=${dateLabel} | timeSlot=${timeSlot}`
    );

    await new Promise((resolve) => setTimeout(resolve, REMINDER_DELAY_MS));

    console.log(
      `[REMINDER] done | ${new Date().toISOString()} | appointmentNo=${appointmentNo} | doctor=${doctorName} | date=${dateLabel} | timeSlot=${timeSlot}`
    );
  } catch (err) {
    console.error('[REMINDER] error | Failed to process SMS reminder:', err.message);
  }
});
