import { useState } from 'react';
import { Calendar, CheckCircle2, XCircle } from 'lucide-react';
import { VehicleImage } from '../components/VehicleImage';
import { useAuth } from '../hooks/useAuth';
import { useBookings, useNavigation } from '../hooks/useBookings';
import { api, ApiError } from '../services/api';
import { formatDisplayDate } from '../services/bookingRules';

export function ClientBookingsPage() {
  const { user, token, isAuthenticated, isClient } = useAuth();
  const { navigate } = useNavigation();
  const { bookings, loading, refreshAll } = useBookings();
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isAuthenticated || !isClient || !token) {
    return (
      <section className="mx-auto max-w-[1200px] px-6 py-16 text-center">
        <h1 className="text-2xl font-bold text-[#0F172A]">My Bookings</h1>
        <p className="mt-2 text-sm text-slate-600">
          Sign in with a Client account to view or cancel your vehicle reservations.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate({ page: 'auth', mode: 'login' })}
            className="min-h-[42px] rounded-lg bg-[#1D4ED8] px-5 py-2 text-sm font-medium text-white hover:bg-[#1E40AF]"
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'auth', mode: 'register', presetRole: 'client' })}
            className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-5 py-2 text-sm font-medium text-[#0F172A] hover:bg-slate-100"
          >
            Create Client Account
          </button>
        </div>
      </section>
    );
  }

  const handleCancel = async (bookingId: number) => {
    setError(null);
    setBusyId(bookingId);
    try {
      await api.updateBookingStatus(token, bookingId, 'cancelled');
      await refreshAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to cancel booking.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="mx-auto max-w-[1200px] px-6 py-12">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-8 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-[#1D4ED8]">Client Account</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#0F172A]">
            {user?.full_name}&rsquo;s Reservations
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Cancelling an active reservation immediately releases those dates on the vehicle&rsquo;s
            calendar.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate({ page: 'fleet', category: 'all' })}
          className="min-h-[42px] rounded-lg bg-[#1D4ED8] px-5 py-2 text-sm font-medium text-white hover:bg-[#1E40AF] self-start sm:self-auto"
        >
          Book Another Vehicle
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-8 space-y-4">
          {[1, 2].map((slot) => (
            <div
              key={slot}
              className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center">
          <Calendar className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-semibold text-[#0F172A]">No reservations yet</h2>
          <p className="mt-1 text-sm text-slate-500">
            Browse our fleet across six categories and reserve open dates.
          </p>
          <button
            type="button"
            onClick={() => navigate({ page: 'fleet', category: 'all' })}
            className="mt-6 min-h-[42px] rounded-lg bg-[#1D4ED8] px-5 py-2 text-sm font-medium text-white hover:bg-[#1E40AF]"
          >
            Browse Fleet
          </button>
        </div>
      ) : (
        <div data-testid="client-bookings-list" className="mt-8 space-y-4">
          {bookings.map((booking) => (
            <article
              key={booking.id}
              className="flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="h-24 w-36 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                  <VehicleImage
                    src={booking.vehicle_image}
                    alt={booking.vehicle_title}
                    title={booking.vehicle_title}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-medium text-[#1D4ED8]">{booking.vehicle_category}</span>
                    <span aria-hidden="true">·</span>
                    <span>Owner: {booking.owner_name}</span>
                    <span aria-hidden="true">·</span>
                    {booking.status === 'cancelled' ? (
                      <span className="inline-flex items-center gap-1 font-medium text-red-700">
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        Cancelled
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Confirmed
                      </span>
                    )}
                  </div>

                  <h2 className="mt-1 text-lg font-semibold text-[#0F172A]">
                    {booking.vehicle_title}
                  </h2>

                  <p className="mt-1 font-mono text-xs text-slate-600 tabular-nums">
                    {formatDisplayDate(booking.start_date)} &rarr;{' '}
                    {formatDisplayDate(booking.end_date)} · Booking #{booking.id}
                  </p>
                  {booking.notes && (
                    <p className="mt-1 text-xs text-slate-500">Note: {booking.notes}</p>
                  )}
                </div>
              </div>

              <div className="flex flex-row items-center justify-between gap-4 border-t border-slate-100 pt-4 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                <p className="font-mono text-xl font-bold text-[#0F172A] tabular-nums">
                  ${booking.total_price}
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'vehicle', vehicleId: booking.vehicle })}
                    className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-slate-100"
                  >
                    View Car
                  </button>
                  {booking.status !== 'cancelled' && (
                    <button
                      type="button"
                      disabled={busyId === booking.id}
                      onClick={() => handleCancel(booking.id)}
                      className="min-h-[38px] rounded-lg border border-red-200 bg-white px-3.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                    >
                      {busyId === booking.id ? 'Cancelling...' : 'Cancel Booking'}
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
