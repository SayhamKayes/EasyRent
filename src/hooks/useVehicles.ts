import { useContext, useMemo } from 'react';
import { RentalContext } from '../Context/RentalContext';

export function useVehicles(options?: {
  category?: string;
  search?: string;
  sort?: 'newest' | 'price_asc' | 'price_desc';
  ownerId?: number;
}) {
  const ctx = useContext(RentalContext);
  if (!ctx) {
    throw new Error('useVehicles must be used inside a RentalProvider.');
  }

  const filtered = useMemo(() => {
    const category = options?.category?.toLowerCase() || 'all';
    const search = options?.search?.trim().toLowerCase() || '';
    const sort = options?.sort || 'newest';
    const ownerId = options?.ownerId;

    let items = [...ctx.vehicles];

    if (category !== 'all') {
      items = items.filter((v) => v.category_slug === category);
    }
    if (ownerId !== undefined) {
      items = items.filter((v) => v.owner === ownerId);
    }
    if (search) {
      items = items.filter(
        (v) =>
          v.title.toLowerCase().includes(search) ||
          v.make.toLowerCase().includes(search) ||
          v.model_name.toLowerCase().includes(search) ||
          v.location.toLowerCase().includes(search) ||
          v.category_name.toLowerCase().includes(search)
      );
    }

    if (sort === 'price_asc') {
      items.sort((a, b) => a.daily_rate - b.daily_rate);
    } else if (sort === 'price_desc') {
      items.sort((a, b) => b.daily_rate - a.daily_rate);
    } else {
      items.sort((a, b) => b.id - a.id);
    }

    return items;
  }, [ctx.vehicles, options?.category, options?.search, options?.sort, options?.ownerId]);

  return {
    vehicles: filtered,
    allVehicles: ctx.vehicles,
    categories: ctx.categories,
    loading: ctx.loadingFleet,
    error: ctx.fleetError,
    refreshFleet: ctx.refreshFleet,
  };
}
