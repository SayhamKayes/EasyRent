import { useMemo, useState } from 'react';
import { CheckCircle2, Plus, Trash2, XCircle } from 'lucide-react';
import { AddVehicleModal } from '../components/AddVehicleModal';
import { VehicleImage } from '../components/VehicleImage';
import { useAuth } from '../hooks/useAuth';
import { useBookings, useNavigation } from '../hooks/useBookings';
import { useVehicles } from '../hooks/useVehicles';
import { api, ApiError } from '../services/api';
import { formatDisplayDate } from '../services/bookingRules';
import type { BookingStatus, Vehicle } from '../services/types';

export function OwnerDashboardPage() {
  const { user, token, isAuthenticated, isOwner } = useAuth();
  const { navigate } = useNavigation();
  const { vehicles, categories, refreshFleet } = useVehicles({
    ownerId: user?.id,
  });
  const { bookings, loading: bookingsLoading, refreshAll } = useBookings();

  const [modalOpen, setModalOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const metrics = useMemo(() => {
    const activeBookings = bookings.filter((b) => b.status !== 'cancelled');
    const revenue = activeBookings.reduce((sum, b) => sum + Number(b.total_price), 0);
    const availableCount = vehicles.filter((v) => v.is_available).length;
    return {
      listed: vehicles.length,
      available: availableCount,
      activeBookings: activeBookings.length,
      revenue,
    };
  }, [vehicles, bookings]);

  if (!isAuthenticated || !isOwner || !token) {
    return (
      <section className="mx-auto max-w-[1200px] px-6 py-16 text-center">
        <h1 className="text-2xl font-bold text-[#0F172A]">Car Owner Portal</h1>
        <p className="mt-2 text-sm text-slate-600">
          Sign in or register with a Car Owner account to publish vehicles and manage incoming
          reservations.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate({ page: 'auth', mode: 'register', presetRole: 'owner' })}
            className="min-h-[42px] rounded-lg bg-[#1D4ED8] px-5 py-2 text-sm font-medium text-white hover:bg-[#1E40AF]"
          >
            Register as Car Owner
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'auth', mode: 'login' })}
            className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-5 py-2 text-sm font-medium text-[#0F172A] hover:bg-slate-100"
          >
            Sign In
          </button>
        </div>
      </section>
    );
  }

  const handleToggleAvailability = async (vehicle: Vehicle) => {
    setActionError(null);
    setBusyId(`veh-${vehicle.id}`);
    try {
      await api.updateVehicle(token, vehicle.id, { is_available: !vehicle.is_available });
      await refreshFleet();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Unable to update vehicle.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteVehicle = async (vehicle: Vehicle) => {
    setActionError(null);
    setBusyId(`del-${vehicle.id}`);
    try {
      await api.deleteVehicle(token, vehicle.id);
      await refreshAll();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Unable to delete vehicle.');
    } finally {
      setBusyId(null);
    }
  };

  const handleBookingStatus = async (bookingId: number, status: BookingStatus) => {
    setActionError(null);
    setBusyId(`book-${bookingId}`);
    try {
      await api.updateBookingStatus(token, bookingId, status);
      await refreshAll();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Unable to update booking.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="mx-auto max-w-[1200px] px-6 py-12">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-8 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-[#1D4ED8]">Car Owner Workspace</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#0F172A]">
            {user?.full_name}&rsquo;s Fleet Dashboard
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Manage listed vehicles across categories and oversee conflict-free client bookings.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          List New Vehicle
        </button>
      </div>

      {actionError && (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {actionError}
        </div>
      )}

      {/* Owner KPI Strip */}
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">Listed Vehicles</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
            {metrics.listed}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">Available Now</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
            {metrics.available}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">Active Reservations</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
            {metrics.activeBookings}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">Confirmed Revenue</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
            ${metrics.revenue.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Listed Vehicles */}
      <div className="mt-12">
        <h2 className="text-xl font-semibold text-[#0F172A]">My Vehicles</h2>

        {vehicles.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center">
            <p className="text-base font-medium text-[#0F172A]">
              You have not listed any vehicles yet
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Publish your first vehicle so clients can discover and book it by category.
            </p>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="mt-5 min-h-[42px] rounded-lg bg-[#1D4ED8] px-5 py-2 text-sm font-medium text-white hover:bg-[#1E40AF]"
            >
              List Your First Vehicle
            </button>
          </div>
        ) : (
          <div
            data-testid="owner-vehicles-list"
            className="mt-4 divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white"
          >
            {vehicles.map((vehicle) => (
              <div
                key={vehicle.id}
                className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-4">
                  <div className="h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                    <VehicleImage
                      src={vehicle.image_url}
                      alt={vehicle.title}
                      title={vehicle.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-medium text-[#1D4ED8]">{vehicle.category_name}</span>
                      <span aria-hidden="true">·</span>
                      <span>{vehicle.location}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          vehicle.is_available ? 'text-emerald-700 font-medium' : 'text-amber-700 font-medium'
                        }
                      >
                        {vehicle.is_available ? 'Active' : 'Paused'}
                      </span>
                    </div>
                    <h3 className="mt-1 text-base font-semibold text-[#0F172A]">
                      {vehicle.title}
                    </h3>
                    <p className="mt-0.5 font-mono text-xs text-slate-600 tabular-nums">
                      ${vehicle.daily_rate}/day · {vehicle.booked_dates.length} active{' '}
                      {vehicle.booked_dates.length === 1 ? 'booking' : 'bookings'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={busyId === `veh-${vehicle.id}`}
                    onClick={() => handleToggleAvailability(vehicle)}
                    className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A] hover:bg-slate-100 whitespace-nowrap"
                  >
                    {vehicle.is_available ? 'Pause Listing' : 'Resume Listing'}
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${vehicle.title}`}
                    disabled={busyId === `del-${vehicle.id}`}
                    onClick={() => handleDeleteVehicle(vehicle)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-xs font-medium text-red-700 hover:bg-red-50 whitespace-nowrap"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Incoming Reservations */}
      <div className="mt-12">
        <h2 className="text-xl font-semibold text-[#0F172A]">Incoming Client Reservations</h2>

        {bookingsLoading ? (
          <div className="mt-4 h-36 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        ) : bookings.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center text-sm text-slate-500">
            No client reservations on your fleet yet.
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Vehicle</th>
                  <th className="px-5 py-3.5">Client</th>
                  <th className="px-5 py-3.5">Rental Dates</th>
                  <th className="px-5 py-3.5">Total</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((booking) => (
                  <tr key={booking.id}>
                    <td className="px-5 py-4">
                      <p className="font-medium text-[#0F172A]">{booking.vehicle_title}</p>
                      <p className="text-xs text-slate-500">{booking.vehicle_category}</p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-medium text-[#0F172A]">{booking.client_name}</p>
                      <p className="text-xs text-slate-500">{booking.client_email}</p>
                    </td>
                    <td className="px-5 py-4 font-mono text-xs text-slate-700 tabular-nums">
                      {formatDisplayDate(booking.start_date)} &rarr;{' '}
                      {formatDisplayDate(booking.end_date)}
                    </td>
                    <td className="px-5 py-4 font-mono font-semibold text-[#0F172A] tabular-nums">
                      ${booking.total_price}
                    </td>
                    <td className="px-5 py-4">
                      {booking.status === 'cancelled' ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700">
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          Cancelled
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Confirmed
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right">
                      {booking.status !== 'cancelled' && (
                        <button
                          type="button"
                          disabled={busyId === `book-${booking.id}`}
                          onClick={() => handleBookingStatus(booking.id, 'cancelled')}
                          className="min-h-[36px] rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <AddVehicleModal
        open={modalOpen}
        token={token}
        categories={categories}
        onClose={() => setModalOpen(false)}
        onCreated={refreshAll}
      />
    </section>
  );
}
