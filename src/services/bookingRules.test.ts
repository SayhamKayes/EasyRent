import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateRentalDays,
  calculateTotalPrice,
  findConflictingBooking,
  isSafeImageUrl,
  isValidIsoDate,
  rangesOverlap,
  validateBookingRequest,
} from './bookingRules';
import type { BookedDateRange } from './types';

test('isValidIsoDate rejects malformed and non-existent calendar dates', () => {
  assert.equal(isValidIsoDate('2026-12-15'), true);
  assert.equal(isValidIsoDate('2026-02-29'), false);
  assert.equal(isValidIsoDate('2028-02-29'), true);
  assert.equal(isValidIsoDate('12/15/2026'), false);
  assert.equal(isValidIsoDate(''), false);
});

test('rangesOverlap catches exact same day, partial start/end, and containment', () => {
  assert.equal(rangesOverlap('2026-12-10', '2026-12-12', '2026-12-10', '2026-12-10'), true);
  assert.equal(rangesOverlap('2026-12-10', '2026-12-12', '2026-12-12', '2026-12-15'), true);
  assert.equal(rangesOverlap('2026-12-10', '2026-12-12', '2026-12-08', '2026-12-10'), true);
  assert.equal(rangesOverlap('2026-12-10', '2026-12-15', '2026-12-11', '2026-12-13'), true);
  assert.equal(rangesOverlap('2026-12-10', '2026-12-12', '2026-12-13', '2026-12-15'), false);
  assert.equal(rangesOverlap('2026-12-10', '2026-12-12', '2026-12-05', '2026-12-09'), false);
});

test('findConflictingBooking ignores cancelled reservations', () => {
  const bookings: BookedDateRange[] = [
    { id: 1, start_date: '2026-12-10', end_date: '2026-12-12', status: 'cancelled' },
    { id: 2, start_date: '2026-12-20', end_date: '2026-12-22', status: 'confirmed' },
  ];

  assert.equal(findConflictingBooking(bookings, '2026-12-10', '2026-12-11'), null);
  const conflict = findConflictingBooking(bookings, '2026-12-19', '2026-12-20');
  assert.ok(conflict);
  assert.equal(conflict.id, 2);
});

test('calculateRentalDays and calculateTotalPrice compute inclusive days accurately', () => {
  assert.equal(calculateRentalDays('2026-12-15', '2026-12-15'), 1);
  assert.equal(calculateRentalDays('2026-12-15', '2026-12-17'), 3);
  assert.equal(calculateTotalPrice(165, '2026-12-15', '2026-12-17'), 495);
  assert.equal(calculateTotalPrice(165, '2026-12-18', '2026-12-15'), 0);
});

test('validateBookingRequest rejects past dates, inverted ranges, and overlapping bookings', () => {
  const existing: BookedDateRange[] = [
    { id: 10, start_date: '2026-12-10', end_date: '2026-12-12', status: 'confirmed' },
  ];

  const past = validateBookingRequest({
    startDate: '2026-11-30',
    endDate: '2026-12-02',
    dailyRate: 150,
    existingBookings: existing,
    todayIso: '2026-12-01',
  });
  assert.equal(past.valid, false);
  assert.match(past.error || '', /past/i);

  const inverted = validateBookingRequest({
    startDate: '2026-12-18',
    endDate: '2026-12-16',
    dailyRate: 150,
    existingBookings: existing,
    todayIso: '2026-12-01',
  });
  assert.equal(inverted.valid, false);

  const overlapping = validateBookingRequest({
    startDate: '2026-12-12',
    endDate: '2026-12-14',
    dailyRate: 150,
    existingBookings: existing,
    todayIso: '2026-12-01',
  });
  assert.equal(overlapping.valid, false);
  assert.equal(overlapping.conflict?.id, 10);

  const valid = validateBookingRequest({
    startDate: '2026-12-13',
    endDate: '2026-12-15',
    dailyRate: 150,
    existingBookings: existing,
    todayIso: '2026-12-01',
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.days, 3);
  assert.equal(valid.totalPrice, 450);
});

test('isSafeImageUrl blocks javascript: and data: URIs while permitting local assets and https', () => {
  assert.equal(isSafeImageUrl('/src/assets/images/car.jpg'), true);
  assert.equal(isSafeImageUrl('https://cdn.example.com/car.jpg'), true);
  assert.equal(isSafeImageUrl('javascript:alert(1)'), false);
  assert.equal(isSafeImageUrl('data:text/html,<script>alert(1)</script>'), false);
});
