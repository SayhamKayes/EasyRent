import { ArrowRight, CalendarCheck2, ShieldCheck } from 'lucide-react';
import { VehicleCard } from '../components/VehicleCard';
import { VehicleImage } from '../components/VehicleImage';
import { useAuth } from '../hooks/useAuth';
import { useNavigation } from '../hooks/useBookings';
import { useVehicles } from '../hooks/useVehicles';

const HERO_IMAGE =
  'https://res.cloudinary.com/dhxmgl25b/image/upload/v1796156310/hero_modern_fleet_1796148457674_lgyvlw.jpg';

export function HomePage() {
  const { navigate } = useNavigation();
  const { isAuthenticated, isOwner } = useAuth();
  const { vehicles, categories, loading } = useVehicles();

  const featuredVehicles = vehicles.slice(0, 6);

  return (
    <div>
      {/* Section 1: Editorial Split Hero */}
      <section className="mx-auto max-w-[1200px] px-6 pt-12 pb-10 lg:pt-16">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
          <div className="flex flex-col justify-between lg:col-span-5">
            <div>
              <p className="text-xs font-medium tracking-wide text-[#1D4ED8]">
                Direct Owner-to-Client Vehicle Rentals
              </p>
              <h1 className="mt-4 text-[clamp(2.25rem,4vw,3.4rem)] font-bold leading-[1.08] tracking-tight text-[#0F172A]">
                Drive the right vehicle for every journey
              </h1>
              <p className="mt-5 max-w-md text-base leading-relaxed text-slate-600">
                Compare curated sedans, SUVs, electric fastbacks, sports coupes, luxury tourers, and
                vans directly from verified car owners with strict conflict-free date reservations.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => navigate({ page: 'fleet', category: 'all' })}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#1D4ED8] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
                >
                  Browse Fleet
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    isAuthenticated && isOwner
                      ? navigate({ page: 'owner' })
                      : navigate({ page: 'auth', mode: 'register', presetRole: 'owner' })
                  }
                  className="inline-flex min-h-[44px] items-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-[#0F172A] transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
                >
                  {isOwner ? 'Open Owner Dashboard' : 'List Your Vehicle'}
                </button>
              </div>
            </div>

            <div className="mt-10 flex items-center gap-6 border-t border-slate-200 pt-6 text-sm text-slate-600">
              <div className="flex items-center gap-2">
                <CalendarCheck2 className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
                <span>Overlap-protected calendar</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
                <span>Owner &amp; Client accounts</span>
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 lg:col-span-7">
            <VehicleImage
              src={HERO_IMAGE}
              alt="Silver electric grand touring sedan parked outside a modern concrete pavilion"
              title="EasyRent Flagship Fleet"
              className="aspect-[16/9] h-full w-full object-cover"
            />
          </div>
        </div>

        {/* Full-width 4-column quantitative strip below hero split */}
        <div className="mt-12 grid grid-cols-2 gap-6 border-y border-slate-200 py-7 md:grid-cols-4">
          <div>
            <p className="font-mono text-2xl font-semibold text-[#0F172A] tabular-nums">
              {categories.length || 6}
            </p>
            <p className="mt-1 text-sm text-slate-500">Distinct vehicle categories</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-semibold text-[#0F172A] tabular-nums">
              {vehicles.length}
            </p>
            <p className="mt-1 text-sm text-slate-500">Active vehicles ready to book</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-semibold text-[#0F172A] tabular-nums">0%</p>
            <p className="mt-1 text-sm text-slate-500">Overlapping date conflicts allowed</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-semibold text-[#0F172A] tabular-nums">2</p>
            <p className="mt-1 text-sm text-slate-500">Dedicated Car Owner &amp; Client portals</p>
          </div>
        </div>
      </section>

      {/* Section 2: Browse by Vehicle Category */}
      <section className="mx-auto max-w-[1200px] px-6 py-12">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-[#0F172A] sm:text-3xl">
              Browse by Category
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Filter our curated fleet by body style, range, and seating capacity.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate({ page: 'fleet', category: 'all' })}
            className="text-sm font-medium text-[#1D4ED8] hover:text-[#1E40AF] self-start sm:self-auto"
          >
            View all vehicles &rarr;
          </button>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigate({ page: 'fleet', category: cat.slug })}
              className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#1D4ED8]/40 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
            >
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="text-lg font-semibold text-[#0F172A] group-hover:text-[#1D4ED8] transition-colors">
                  {cat.name}
                </h3>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {cat.vehicle_count ?? 0}{' '}
                  {(cat.vehicle_count ?? 0) === 1 ? 'vehicle' : 'vehicles'}
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{cat.description}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Section 3: Featured Fleet */}
      <section className="mx-auto max-w-[1200px] px-6 py-12">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-[#0F172A] sm:text-3xl">
              Featured Fleet
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Select any vehicle to inspect its open dates and lock in your reservation.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((slot) => (
              <div
                key={slot}
                className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featuredVehicles.map((vehicle) => (
              <VehicleCard
                key={vehicle.id}
                vehicle={vehicle}
                onSelect={(id) => navigate({ page: 'vehicle', vehicleId: id })}
              />
            ))}
          </div>
        )}
      </section>

      {/* Section 4: Two Account Types — Car Owner & Client */}
      <section className="mx-auto max-w-[1200px] px-6 py-12">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-8">
            <div>
              <p className="text-xs font-medium text-[#1D4ED8]">For Drivers</p>
              <h2 className="mt-2 text-2xl font-semibold text-[#0F172A]">Client Account</h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                Browse vehicles across six categories, inspect real-time reserved dates before you
                book, and manage upcoming trips from your personal bookings dashboard.
              </p>
            </div>
            <div className="mt-7">
              <button
                type="button"
                onClick={() =>
                  navigate({ page: 'auth', mode: 'register', presetRole: 'client' })
                }
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#0F172A] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1D4ED8]"
              >
                Create Client Account
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-8">
            <div>
              <p className="text-xs font-medium text-[#1D4ED8]">For Fleet Partners</p>
              <h2 className="mt-2 text-2xl font-semibold text-[#0F172A]">Car Owner Account</h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                Publish your vehicles with custom daily rates and category placement, toggle
                availability anytime, and review confirmed client reservations automatically free of
                date collisions.
              </p>
            </div>
            <div className="mt-7">
              <button
                type="button"
                onClick={() =>
                  navigate({ page: 'auth', mode: 'register', presetRole: 'owner' })
                }
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-[#0F172A] transition-colors hover:bg-slate-100"
              >
                Create Car Owner Account
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
