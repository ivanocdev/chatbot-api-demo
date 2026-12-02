import { DateTime } from "luxon";

export const TIMEZONE = "America/Mexico_City";

/**
 * Obtiene la fecha actual en México
 */
export function getCurrentDateMX() {
  return DateTime.now().setZone(TIMEZONE);
}

/**
 * Parsea una fecha string a DateTime en zona horaria de México
 */
export function parseDateMX(dateString) {
  return DateTime.fromISO(dateString, { zone: TIMEZONE });
}

/**
 * Calcula la próxima fecha según la frecuencia
 */
export function calculateNextDate(currentDate, frequency) {
  const date =
    typeof currentDate === "string" ? parseDateMX(currentDate) : currentDate;

  switch (frequency.toLowerCase()) {
    case "semanal":
      return date.plus({ weeks: 1 });
    case "quincenal":
      return date.plus({ weeks: 2 });
    case "mensual":
      return date.plus({ months: 1 });
    default:
      throw new Error(`Frecuencia desconocida: ${frequency}`);
  }
}

/**
 * A reminder is due on its date or any day after it. Comparing only for
 * equality meant that if the job didn't run one day (deploy, outage), that
 * customer would never get a reminder again.
 */
export function isReminderDue(nextDateString, today = getCurrentDateMX()) {
  const nextDate = parseDateMX(nextDateString).startOf("day");
  return nextDate <= today.startOf("day");
}

/**
 * Calcula la primera fecha de recordatorio
 * Si startDate ya pasó, calcula la siguiente fecha según frecuencia
 */
export function calculateFirstReminderDate(startDate, frequency, now = getCurrentDateMX()) {
  const today = now.startOf("day");
  let reminderDate = parseDateMX(startDate).startOf("day");

  // Si la fecha de inicio es hoy o en el futuro, usar esa fecha
  if (reminderDate >= today) {
    return reminderDate.toISODate();
  }

  // Si ya pasó, calcular la próxima fecha
  while (reminderDate < today) {
    reminderDate = calculateNextDate(reminderDate, frequency);
  }

  return reminderDate.toISODate();
}

/**
 * Next reminder strictly after today. If several periods were missed we skip
 * them instead of sending one reminder per day until we catch up.
 */
export function nextReminderAfter(lastDate, frequency, now = getCurrentDateMX()) {
  const today = now.startOf("day");
  let next = calculateNextDate(typeof lastDate === "string" ? parseDateMX(lastDate) : lastDate, frequency);
  while (next.startOf("day") <= today) {
    next = calculateNextDate(next, frequency);
  }
  return next;
}

/**
 * Formatea una fecha para display
 */
export function formatDateMX(date) {
  const dt = typeof date === "string" ? parseDateMX(date) : date;
  return dt.setLocale("es-MX").toLocaleString(DateTime.DATE_FULL);
}

export default {
  nextReminderAfter,
  getCurrentDateMX,
  parseDateMX,
  calculateNextDate,
  isReminderDue,
  calculateFirstReminderDate,
  formatDateMX,
};
