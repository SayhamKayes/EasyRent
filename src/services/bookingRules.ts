import type { BookedDateRange } from './types';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validates that a string is a real calendar date in YYYY-MM-DD format.
 */
export function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) {
    return false;
  }
  const [yearStr, monthStr, dayStr] = value.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

/**
 * Inclusive overlap test for two YYYY-MM-DD date ranges [startA, endA] and [startB, endB].
 * Clients cannot book a car if even a single calendar day overlaps.
 */
export function rangesOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  return startA <= endB && startB <= endA;
}

/**
 * Finds the first active (non-cancelled) booking that conflicts with the requested range.
 */
export function findConflictingBooking(
  existingBookings: BookedDateRange[],
  startDate: string,
  endDate: string
): BookedDateRange | null {
  for (const booking of existingBookings) {
    if (booking.status === 'cancelled') {
      continue;
    }
    if (rangesOverlap(startDate, endDate, booking.start_date, booking.end_date)) {
      return booking;
    }
  }
  return null;
}

/**
 * Calculates inclusive rental day count (minimum 1 day for same-day rental).
 */
export function calculateRentalDays(startDate: string, endDate: string): number {
  if (!isValidIsoDate(startDate) || !isValidIsoDate(endDate) || endDate < startDate) {
    return 0;
  }
  const [sy, sm, sd] = startDate.split('-').map(Number);
  const [ey, em, ed] = endDate.split('-').map(Number);
  const startUtc = Date.UTC(sy, sm - 1, sd);
  const endUtc = Date.UTC(ey, em - 1, ed);
  return Math.round((endUtc - startUtc) / (24 * 60 * 60 * 1000)) + 1;
}

/**
 * Calculates total price rounded to two decimal places.
 */
export function calculateTotalPrice(
  dailyRate: number,
  startDate: string,
  endDate: string
): number {
  const days = calculateRentalDays(startDate, endDate);
  if (days <= 0 || dailyRate <= 0) {
    return 0;
  }
  return Math.round(dailyRate * days * 100) / 100;
}

export interface BookingValidationResult {
  valid: boolean;
  error?: string;
  days: number;
  totalPrice: number;
  conflict?: BookedDateRange;
}

/**
 * Full deterministic validation for a vehicle booking request.
 */
export function validateBookingRequest(params: {
  startDate: string;
  endDate: string;
  dailyRate: number;
  existingBookings: BookedDateRange[];
  todayIso?: string;
}): BookingValidationResult {
  const { startDate, endDate, dailyRate, existingBookings, todayIso } = params;

  if (!startDate || !endDate) {
    return { valid: false, error: 'Select both pickup and return dates.', days: 0, totalPrice: 0 };
  }

  if (!isValidIsoDate(startDate) || !isValidIsoDate(endDate)) {
    return { valid: false, error: 'Dates must be valid calendar dates (YYYY-MM-DD).', days: 0, totalPrice: 0 };
  }

  if (todayIso && isValidIsoDate(todayIso) && startDate < todayIso) {
    return { valid: false, error: 'Pickup date cannot be in the past.', days: 0, totalPrice: 0 };
  }

  if (endDate < startDate) {
    return { valid: false, error: 'Return date must be on or after the pickup date.', days: 0, totalPrice: 0 };
  }

  const conflict = findConflictingBooking(existingBookings, startDate, endDate);
  if (conflict) {
    return {
      valid: false,
      error: `This vehicle is already booked from ${conflict.start_date} to ${conflict.end_date}. Choose non-overlapping dates.`,
      days: 0,
      totalPrice: 0,
      conflict,
    };
  }

  const days = calculateRentalDays(startDate, endDate);
  const totalPrice = calculateTotalPrice(dailyRate, startDate, endDate);

  return { valid: true, days, totalPrice };
}

/**
 * Validates that an image URL is either a safe local asset path or an https URL.
 */
export function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/src/assets/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Formats an ISO YYYY-MM-DD date into a readable label like "Dec 15, 2026".
 */
export function formatDisplayDate(isoDate: string): string {
  if (!isValidIsoDate(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

/**
 * Returns today's local date as YYYY-MM-DD.
 */
export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
