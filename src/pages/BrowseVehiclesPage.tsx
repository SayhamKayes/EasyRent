import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { CategoryFilter } from '../components/CategoryFilter';
import { VehicleCard } from '../components/VehicleCard';
import { useNavigation } from '../hooks/useBookings';
import { useVehicles } from '../hooks/useVehicles';

interface BrowseVehiclesPageProps {
  initialCategory?: string;
}

export function BrowseVehiclesPage({ initialCategory = 'all' }: BrowseVehiclesPageProps) {
  const { navigate } = useNavigation();
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<'newest' | 'price_asc' | 'price_desc'>('newest');

  useEffect(() => {
    setSelectedCategory(initialCategory);
  }, [initialCategory]);

  const { vehicles, allVehicles, categories, loading, error } = useVehicles({
    category: selectedCategory,
    search,
    sort,
  });

  const handleSelectCategory = (slug: string) => {
    setSelectedCategory(slug);
    navigate({ page: 'fleet', category: slug });
  };

  return (
    <section className="mx-auto max-w-[1200px] px-6 py-12">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-8 md:flex-row md:items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
            Browse Fleet
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Explore vehicles by category, compare daily rates, and reserve non-overlapping dates.
          </p>
        </div>

        <p className="font-mono text-sm text-slate-500 tabular-nums">
          Showing {vehicles.length} of {allVehicles.length} vehicles
        </p>
      </div>

      {/* Interactive Filter & Search Controls */}
      <div className="mt-6 flex flex-col gap-4">
        <CategoryFilter
          categories={categories}
          selectedSlug={selectedCategory}
          onSelect={handleSelectCategory}
          totalCount={allVehicles.length}
        />

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <label htmlFor="fleet-search" className="sr-only">
              Search vehicles by name, brand, or city
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="fleet-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by model, brand, or city..."
              className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white pl-10 pr-4 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="fleet-sort" className="text-sm text-slate-600 whitespace-nowrap">
              Sort by
            </label>
            <select
              id="fleet-sort"
              value={sort}
              onChange={(e) =>
                setSort(e.target.value as 'newest' | 'price_asc' | 'price_desc')
              }
              className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
            >
              <option value="newest">Newest listings</option>
              <option value="price_asc">Daily rate: Low to High</option>
              <option value="price_desc">Daily rate: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-8 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((slot) => (
            <div
              key={slot}
              className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : vehicles.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center">
          <h2 className="text-lg font-semibold text-[#0F172A]">No matching vehicles</h2>
          <p className="mt-2 text-sm text-slate-500">
            Try switching categories or clearing your search query.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              handleSelectCategory('all');
            }}
            className="mt-6 min-h-[40px] rounded-lg bg-[#1D4ED8] px-5 py-2 text-sm font-medium text-white hover:bg-[#1E40AF]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div
          data-testid="vehicle-grid"
          className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
        >
          {vehicles.map((vehicle) => (
            <VehicleCard
              key={vehicle.id}
              vehicle={vehicle}
              onSelect={(id) => navigate({ page: 'vehicle', vehicleId: id })}
            />
          ))}
        </div>
      )}
    </section>
  );
}
