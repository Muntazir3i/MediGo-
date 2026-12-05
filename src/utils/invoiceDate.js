/**
 * Shared invoice-date helpers.
 *
 * The UI uses YYYY-MM-DD values from <input type="date"> while the API stores
 * ISO timestamps. These helpers keep the conversion in local time so a bill
 * never shifts to the previous or next day because of a UTC conversion.
 */

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export const todayInputDate = (now = new Date()) => {
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
};

export const inputDateToIso = (value, now = new Date()) => {
  const match = DATE_PATTERN.exec(String(value || ''));
  if (!match) return now.toISOString();

  const date = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
    now.getHours(),
    now.getMinutes(),
    now.getSeconds(),
    now.getMilliseconds(),
  );

  return Number.isNaN(date.getTime()) ? now.toISOString() : date.toISOString();
};

export const toInputDate = (value, fallback = new Date()) => {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return todayInputDate(fallback);

  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
};

export const toIsoKeepingTime = (value, sourceValue, now = new Date()) => {
  const match = DATE_PATTERN.exec(String(value || ''));
  if (!match) return null;

  const source = sourceValue ? new Date(sourceValue) : now;
  const time = Number.isNaN(source.getTime()) ? now : source;
  const date = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
    time.getHours(),
    time.getMinutes(),
    time.getSeconds(),
    time.getMilliseconds(),
  );

  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};
