import { useContext } from 'react';
import { RentalContext } from '../Context/RentalContext';

export function useBookings() {
  const ctx = useContext(RentalContext);
  if (!ctx) {
    throw new Error('useBookings must be used inside a RentalProvider.');
  }
  return {
    bookings: ctx.bookings,
    loading: ctx.loadingBookings,
    error: ctx.bookingsError,
    refreshBookings: ctx.refreshBookings,
    refreshAll: ctx.refreshAll,
  };
}

export function useNavigation() {
  const ctx = useContext(RentalContext);
  if (!ctx) {
    throw new Error('useNavigation must be used inside a RentalProvider.');
  }
  return {
    route: ctx.route,
    navigate: ctx.navigate,
  };
}
