import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  MapPin,
  User as UserIcon,
} from 'lucide-react';
import { VehicleImage } from '../components/VehicleImage';
import { useAuth } from '../hooks/useAuth';
import { useBookings, useNavigation } from '../hooks/useBookings';
import { useVehicles } from '../hooks/useVehicles';
import { api, ApiError } from '../services/api';
import {
  formatDisplayDate,
  getTodayIso,
  validateBookingRequest,
} from '../services/bookingRules';
import type { Booking } from '../services/types';

interface VehicleDetailPageProps {
  vehicleId: number;
}

export function VehicleDetailPage({ vehicleId }: VehicleDetailPageProps) {
  const { user, token, isAuthenticated, isOwner } = useAuth();
  const { navigate } = useNavigation();
  const { allVehicles, loading } = useVehicles();
  const { refreshAll } = useBookings();

  const vehicle = useMemo(
    () => allVehicles.find((v) => v.id === vehicleId) || null,
    [allVehicles, vehicleId]
  );

  const todayIso = useMemo(() => getTodayIso(), []);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [notes, setNotes] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  const liveValidation = useMemo(() => {
    if (!vehicle || !startDate || !endDate) return null;
    return validateBookingRequest({
      startDate,
      endDate,
      dailyRate: vehicle.daily_rate,
      existingBookings: vehicle.booked_dates,
      todayIso,
    });
  }, [vehicle, startDate, endDate, todayIso]);

  if (loading && !vehicle) {
    return (
      <section className="mx-auto max-w-[1200px] px-6 py-12">
        <div className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      </section>
    );
  }

  if (!vehicle) {
    return (
      <section className="mx-auto max-w-[1200px] px-6 py-16 text-center">
        <h1 className="text-2xl font-bold text-[#0F172A]">Vehicle not found</h1>
        <p className="mt-2 text-sm text-slate-600">
          This listing may have been removed by its owner.
        </p>
        <button
          type="button"
          onClick={() => navigate({ page: 'fleet', category: 'all' })}
          className="mt-6 min-h-[42px] rounded-lg bg-[#1D4ED8] px-5 py-2 text-sm font-medium text-white"
        >
          Back to Browse Fleet
        </button>
      </section>
    );
  }

  const handleBook = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setConfirmedBooking(null);

    if (!isAuthenticated || !token) {
      navigate({ page: 'auth', mode: 'login' });
      return;
    }

    const clientCheck = validateBookingRequest({
      startDate,
      endDate,
      dailyRate: vehicle.daily_rate,
      existingBookings: vehicle.booked_dates,
      todayIso,
    });

    if (!clientCheck.valid) {
      setSubmitError(clientCheck.error || 'Selected dates are unavailable.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await api.createBooking(token, {
        vehicle: vehicle.id,
        start_date: startDate,
        end_date: endDate,
        notes: notes.trim(),
      });
      setConfirmedBooking(created);
      setStartDate('');
      setEndDate('');
      setNotes('');
      await refreshAll();
    } catch (err) {
      setSubmitError(
        err instanceof ApiError
          ? err.message
          : 'Unable to complete booking. Please check your selected dates.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-[1200px] px-6 py-10">
      <button
        type="button"
        onClick={() => navigate({ page: 'fleet', category: vehicle.category_slug })}
        className="inline-flex min-h-[40px] items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#0F172A] transition-colors"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to {vehicle.category_name} Fleet
      </button>

      <div className="mt-6 grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
        {/* Left Column: Studio Gallery, Specs, and Reserved Dates Schedule */}
        <div className="space-y-8 lg:col-span-7">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
            <VehicleImage
              src={vehicle.image_url}
              alt={`${vehicle.year} ${vehicle.title}`}
              title={vehicle.title}
              className="aspect-[4/3] w-full object-cover"
            />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-medium text-[#1D4ED8]">{vehicle.category_name}</span>
              <span aria-hidden="true">·</span>
              <span>{vehicle.year}</span>
              <span aria-hidden="true">·</span>
              <span>{vehicle.transmission}</span>
              {vehicle.category_name.toLowerCase() !== vehicle.fuel_type.toLowerCase() && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{vehicle.fuel_type}</span>
                </>
              )}
            </div>

            <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#0F172A]">
              {vehicle.title}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-5 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-slate-400" aria-hidden="true" />
                {vehicle.location}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <UserIcon className="h-4 w-4 text-slate-400" aria-hidden="true" />
                Listed by {vehicle.owner_name}
              </span>
            </div>

            <p className="mt-5 text-base leading-relaxed text-slate-600">
              {vehicle.description}
            </p>
          </div>

          {/* Specification Grid */}
          <div className="grid grid-cols-2 gap-4 border-y border-slate-200 py-6 sm:grid-cols-4">
            <div>
              <p className="text-xs text-slate-500">Make &amp; Model</p>
              <p className="mt-1 text-sm font-semibold text-[#0F172A]">
                {vehicle.make} {vehicle.model_name}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Seating</p>
              <p className="mt-1 font-mono text-sm font-semibold text-[#0F172A] tabular-nums">
                {vehicle.seats} passengers
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Transmission</p>
              <p className="mt-1 text-sm font-semibold text-[#0F172A]">
                {vehicle.transmission}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Powertrain</p>
              <p className="mt-1 text-sm font-semibold text-[#0F172A]">
                {vehicle.fuel_type}
              </p>
            </div>
          </div>

          {/* Reserved Dates Schedule (Visual transparency for overlap prevention) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-[#0F172A]">
                  Reserved Dates Schedule
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Dates listed below are already booked and cannot be overlapped by another
                  reservation.
                </p>
              </div>
              <Calendar className="h-5 w-5 text-slate-400 shrink-0" aria-hidden="true" />
            </div>

            {vehicle.booked_dates.length === 0 ? (
              <p className="mt-5 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                No active reservations yet — all upcoming dates are currently open.
              </p>
            ) : (
              <ul
                data-testid="booked-dates-list"
                className="mt-5 divide-y divide-slate-100 border-t border-slate-100"
              >
                {vehicle.booked_dates.map((range) => (
                  <li
                    key={range.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                  >
                    <span className="font-mono font-medium text-[#0F172A] tabular-nums">
                      {formatDisplayDate(range.start_date)} &rarr;{' '}
                      {formatDisplayDate(range.end_date)}
                    </span>
                    <span className="text-xs font-medium text-amber-700">
                      Reserved (Unavailable)
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Right Column: Sticky Contiguous Booking Module */}
        <aside className="lg:sticky lg:top-24 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-7">
            <div className="flex items-baseline justify-between border-b border-slate-100 pb-5">
              <div>
                <p className="font-mono text-3xl font-bold text-[#0F172A] tabular-nums">
                  ${vehicle.daily_rate}
                  <span className="font-sans text-sm font-normal text-slate-500"> / day</span>
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {vehicle.is_available
                    ? 'Available for instant conflict-checked booking'
                    : 'Currently paused by owner'}
                </p>
              </div>
            </div>

            {confirmedBooking && (
              <div
                role="status"
                className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
              >
                <div className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 text-emerald-700 shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold">
                      Booking #{confirmedBooking.id} Confirmed
                    </p>
                    <p className="mt-1 font-mono text-xs tabular-nums">
                      {confirmedBooking.start_date} to {confirmedBooking.end_date} · $
                      {confirmedBooking.total_price}
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate({ page: 'bookings' })}
                      className="mt-3 text-xs font-semibold text-emerald-800 underline underline-offset-2 hover:text-emerald-950"
                    >
                      View in My Bookings &rarr;
                    </button>
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleBook} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="booking-start-date"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Pickup Date
                  </label>
                  <input
                    id="booking-start-date"
                    type="date"
                    min={todayIso}
                    required
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value);
                      setSubmitError(null);
                      setConfirmedBooking(null);
                      if (endDate && e.target.value > endDate) {
                        setEndDate(e.target.value);
                      }
                    }}
                    className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-[#0F172A] tabular-nums focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="booking-end-date"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Return Date
                  </label>
                  <input
                    id="booking-end-date"
                    type="date"
                    min={startDate || todayIso}
                    required
                    value={endDate}
                    onChange={(e) => {
                      setEndDate(e.target.value);
                      setSubmitError(null);
                      setConfirmedBooking(null);
                    }}
                    className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-[#0F172A] tabular-nums focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="booking-notes"
                  className="block text-sm font-medium text-slate-700"
                >
                  Pickup Notes (optional)
                </label>
                <textarea
                  id="booking-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Flight arrival time, preferred pickup window, or questions for the owner."
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>

              {/* Real-time Overlap / Validation Banner */}
              {(submitError || (liveValidation && !liveValidation.valid)) && (
                <div
                  role="alert"
                  data-testid="booking-error-alert"
                  className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800"
                >
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 text-red-700 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{submitError || liveValidation?.error}</span>
                </div>
              )}

              {/* Real-time Price Breakdown when valid */}
              {liveValidation?.valid && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
                  <div className="flex items-center justify-between text-slate-600">
                    <span className="tabular-nums">
                      ${vehicle.daily_rate} &times; {liveValidation.days}{' '}
                      {liveValidation.days === 1 ? 'day' : 'days'}
                    </span>
                    <span className="font-mono font-medium text-[#0F172A] tabular-nums">
                      ${liveValidation.totalPrice}
                    </span>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between border-t border-slate-200 pt-2.5 font-semibold text-[#0F172A]">
                    <span>Estimated Total</span>
                    <span className="font-mono text-base tabular-nums">
                      ${liveValidation.totalPrice}
                    </span>
                  </div>
                </div>
              )}

              {!isAuthenticated ? (
                <div className="space-y-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'auth', mode: 'login' })}
                    className="min-h-[44px] w-full rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1E40AF]"
                  >
                    Sign In as Client to Book
                  </button>
                  <p className="text-center text-xs text-slate-500">
                    New here?{' '}
                    <button
                      type="button"
                      onClick={() =>
                        navigate({ page: 'auth', mode: 'register', presetRole: 'client' })
                      }
                      className="font-medium text-[#1D4ED8] hover:underline"
                    >
                      Create a Client account
                    </button>
                  </p>
                </div>
              ) : isOwner ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                  Signed in as Car Owner ({user?.full_name}). Bookings can only be placed with a
                  Client account.
                </div>
              ) : (
                <button
                  type="submit"
                  disabled={
                    submitting ||
                    !vehicle.is_available ||
                    Boolean(liveValidation && !liveValidation.valid)
                  }
                  className="min-h-[44px] w-full rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting ? 'Confirming Reservation...' : 'Confirm Reservation'}
                </button>
              )}
            </form>
          </div>
        </aside>
      </div>
    </section>
  );
}
