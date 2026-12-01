import type { Category } from '../services/types';

interface CategoryFilterProps {
  categories: Category[];
  selectedSlug: string;
  onSelect: (slug: string) => void;
  totalCount: number;
}

export function CategoryFilter({
  categories,
  selectedSlug,
  onSelect,
  totalCount,
}: CategoryFilterProps) {
  return (
    <div
      role="tablist"
      aria-label="Filter vehicles by category"
      className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-200/70 p-1.5"
    >
      <button
        type="button"
        role="tab"
        aria-selected={selectedSlug === 'all'}
        onClick={() => onSelect('all')}
        className={`min-h-[40px] rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] ${
          selectedSlug === 'all'
            ? 'bg-white text-[#0F172A] shadow-xs'
            : 'text-slate-600 hover:text-[#0F172A]'
        }`}
      >
        All Categories ({totalCount})
      </button>

      {categories.map((cat) => {
        const active = selectedSlug === cat.slug;
        return (
          <button
            key={cat.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelect(cat.slug)}
            className={`min-h-[40px] rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] ${
              active
                ? 'bg-white text-[#0F172A] shadow-xs'
                : 'text-slate-600 hover:text-[#0F172A]'
            }`}
          >
            {cat.name}
          </button>
        );
      })}
    </div>
  );
}
