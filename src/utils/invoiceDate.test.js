import { describe, expect, it } from 'vitest';
import {
  inputDateToIso,
  toInputDate,
  toIsoKeepingTime,
  todayInputDate,
} from './invoiceDate.js';

const localIso = (year, month, day, hour = 10, minute = 20, second = 30, ms = 0) =>
  new Date(year, month - 1, day, hour, minute, second, ms).toISOString();

describe('invoice date helpers', () => {
  it('formats today using local calendar components', () => {
    const now = new Date(2025, 4, 19, 23, 59, 0);
    expect(todayInputDate(now)).toBe('2025-05-19');
  });

  it('builds an ISO timestamp on the chosen local date with the current time', () => {
    const now = new Date(2025, 4, 19, 10, 20, 30, 123);
    expect(inputDateToIso('2025-04-09', now)).toBe(
      new Date(2025, 3, 9, 10, 20, 30, 123).toISOString(),
    );
  });

  it('falls back to now for an empty or invalid date', () => {
    const now = new Date(2025, 4, 19, 10, 20, 30, 123);
    const expected = now.toISOString();
    expect(inputDateToIso('', now)).toBe(expected);
    expect(inputDateToIso('not-a-date', now)).toBe(expected);
  });

  it('converts a stored timestamp back to a local date input value', () => {
    expect(toInputDate(localIso(2025, 4, 9))).toBe('2025-04-09');
  });

  it('keeps the original invoice time when the date is changed', () => {
    const source = localIso(2025, 4, 9, 14, 5, 6, 789);
    expect(toIsoKeepingTime('2025-05-19', source)).toBe(
      localIso(2025, 5, 19, 14, 5, 6, 789),
    );
  });

  it('returns null when the edited date is missing', () => {
    expect(toIsoKeepingTime('', localIso(2025, 4, 9))).toBeNull();
  });
});
