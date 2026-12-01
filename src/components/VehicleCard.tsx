import { ArrowUpRight } from 'lucide-react';
import type { Vehicle } from '../services/types';
import { VehicleImage } from './VehicleImage';

interface VehicleCardProps {
  vehicle: Vehicle;
  onSelect: (vehicleId: number) => void;
}

export function VehicleCard({ vehicle, onSelect }: VehicleCardProps) {
  const bookedCount = vehicle.booked_dates.length;

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
        <VehicleImage
          src={vehicle.image_url}
          alt={`${vehicle.year} ${vehicle.title}`}
          title={vehicle.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span className="font-medium text-[#1D4ED8]">{vehicle.category_name}</span>
          <span aria-hidden="true">·</span>
          <span>
            {vehicle.category_name.toLowerCase() === vehicle.fuel_type.toLowerCase()
              ? vehicle.transmission
              : vehicle.fuel_type}
          </span>
          <span aria-hidden="true">·</span>
          <span>{vehicle.seats} seats</span>
        </div>

        <h3 className="mt-1.5 text-base font-semibold text-[#0F172A] leading-snug">
          {vehicle.title}
        </h3>

        <p className="mt-1 text-sm text-slate-500">
          {vehicle.location} · {vehicle.year} · {vehicle.transmission}
        </p>

        <div className="mt-4 flex items-end justify-between border-t border-slate-100 pt-4">
          <div>
            <p className="font-mono text-lg font-semibold text-[#0F172A] tabular-nums">
              ${vehicle.daily_rate}
              <span className="font-sans text-xs font-normal text-slate-500"> / day</span>
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {!vehicle.is_available
                ? 'Paused by owner'
                : bookedCount === 0
                  ? 'Open calendar'
                  : `${bookedCount} reserved ${bookedCount === 1 ? 'period' : 'periods'}`}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onSelect(vehicle.id)}
            aria-label={`View and book ${vehicle.title}`}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
          >
            View &amp; Book
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}
