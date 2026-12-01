import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api } from '../services/api';
import type { Booking, Category, Vehicle } from '../services/types';
import { AuthContext } from './AuthContext';

export type RouteView =
  | { page: 'home' }
  | { page: 'fleet'; category?: string }
  | { page: 'vehicle'; vehicleId: number }
  | { page: 'auth'; mode?: 'login' | 'register'; presetRole?: 'owner' | 'client' }
  | { page: 'owner' }
  | { page: 'bookings' };

export interface RentalContextValue {
  route: RouteView;
  navigate: (next: RouteView) => void;
  categories: Category[];
  vehicles: Vehicle[];
  bookings: Booking[];
  loadingFleet: boolean;
  loadingBookings: boolean;
  fleetError: string | null;
  bookingsError: string | null;
  refreshFleet: () => Promise<void>;
  refreshBookings: () => Promise<void>;
  refreshAll: () => Promise<void>;
}

export const RentalContext = createContext<RentalContextValue | null>(null);

function parsePathToRoute(pathname: string): RouteView {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return { page: 'home' };
  if (clean === '/fleet') return { page: 'fleet', category: 'all' };
  if (clean.startsWith('/fleet/')) {
    return { page: 'fleet', category: decodeURIComponent(clean.slice('/fleet/'.length)) };
  }
  if (clean.startsWith('/vehicle/')) {
    const id = Number(clean.slice('/vehicle/'.length));
    if (Number.isFinite(id) && id > 0) {
      return { page: 'vehicle', vehicleId: id };
    }
  }
  if (clean === '/auth') return { page: 'auth', mode: 'login' };
  if (clean === '/owner') return { page: 'owner' };
  if (clean === '/bookings') return { page: 'bookings' };
  return { page: 'home' };
}

function routeToPath(route: RouteView): string {
  switch (route.page) {
    case 'home':
      return '/';
    case 'fleet':
      return route.category && route.category !== 'all'
        ? `/fleet/${encodeURIComponent(route.category)}`
        : '/fleet';
    case 'vehicle':
      return `/vehicle/${route.vehicleId}`;
    case 'auth':
      return '/auth';
    case 'owner':
      return '/owner';
    case 'bookings':
      return '/bookings';
  }
}

export function RentalProvider({ children }: { children: ReactNode }) {
  const auth = useContext(AuthContext);
  const [route, setRoute] = useState<RouteView>(() =>
    parsePathToRoute(window.location.pathname)
  );
  const [categories, setCategories] = useState<Category[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loadingFleet, setLoadingFleet] = useState(true);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [fleetError, setFleetError] = useState<string | null>(null);
  const [bookingsError, setBookingsError] = useState<string | null>(null);

  const navigate = useCallback((next: RouteView) => {
    const nextPath = routeToPath(next);
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(parsePathToRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const refreshFleet = useCallback(async () => {
    setLoadingFleet(true);
    setFleetError(null);
    try {
      const [cats, list] = await Promise.all([api.getCategories(), api.getVehicles()]);
      setCategories(cats);
      setVehicles(list);
    } catch (err) {
      setFleetError(err instanceof Error ? err.message : 'Unable to load vehicles.');
    } finally {
      setLoadingFleet(false);
    }
  }, []);

  const refreshBookings = useCallback(async () => {
    if (!auth?.token) {
      setBookings([]);
      setBookingsError(null);
      return;
    }
    setLoadingBookings(true);
    setBookingsError(null);
    try {
      const list = await api.getBookings(auth.token);
      setBookings(list);
    } catch (err) {
      setBookingsError(err instanceof Error ? err.message : 'Unable to load bookings.');
    } finally {
      setLoadingBookings(false);
    }
  }, [auth?.token]);

  const refreshAll = useCallback(async () => {
    await Promise.all([refreshFleet(), refreshBookings()]);
  }, [refreshFleet, refreshBookings]);

  useEffect(() => {
    void refreshFleet();
  }, [refreshFleet]);

  useEffect(() => {
    void refreshBookings();
  }, [refreshBookings]);

  const value = useMemo<RentalContextValue>(
    () => ({
      route,
      navigate,
      categories,
      vehicles,
      bookings,
      loadingFleet,
      loadingBookings,
      fleetError,
      bookingsError,
      refreshFleet,
      refreshBookings,
      refreshAll,
    }),
    [
      route,
      navigate,
      categories,
      vehicles,
      bookings,
      loadingFleet,
      loadingBookings,
      fleetError,
      bookingsError,
      refreshFleet,
      refreshBookings,
      refreshAll,
    ]
  );

  return <RentalContext.Provider value={value}>{children}</RentalContext.Provider>;
}
