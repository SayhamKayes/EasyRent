import { useNavigation } from '../hooks/useBookings';

export function Footer() {
  const { navigate } = useNavigation();

  return (
    <footer className="mt-20 border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-6 py-10 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="font-display text-lg font-bold text-[#0F172A]">EasyRent</p>
          <p className="mt-1 text-sm text-slate-500">
            Multi-category vehicle rentals with verified car owners and conflict-free booking dates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-sm text-slate-600">
          <button
            type="button"
            onClick={() => navigate({ page: 'fleet', category: 'electric' })}
            className="hover:text-[#0F172A] transition-colors"
          >
            Electric
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'fleet', category: 'suv' })}
            className="hover:text-[#0F172A] transition-colors"
          >
            SUVs
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'fleet', category: 'sports' })}
            className="hover:text-[#0F172A] transition-colors"
          >
            Sports
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'fleet', category: 'luxury' })}
            className="hover:text-[#0F172A] transition-colors"
          >
            Luxury
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'auth', mode: 'register', presetRole: 'owner' })}
            className="hover:text-[#0F172A] transition-colors"
          >
            Become an Owner
          </button>
        </div>

        <p className="text-xs text-slate-500 tabular-nums">
          &copy; {new Date().getFullYear()} EasyRent
        </p>
      </div>
    </footer>
  );
}
