import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { api, ApiError } from '../services/api';
import type { Category, FuelType, TransmissionType } from '../services/types';

const STUDIO_PRESETS = [
  {
    label: 'Electric Fastback Studio',
    url: 'https://res.cloudinary.com/dhxmgl25b/image/upload/v1796156308/car_electric_sedan_1796148460285_nvww8w.jpg',
  },
  {
    label: 'Graphite SUV Studio',
    url: 'https://res.cloudinary.com/dhxmgl25b/image/upload/v1796156308/car_luxury_suv_1796148458327_h0zpsk.jpg',
  },
  {
    label: 'Cobalt Sports Coupe Studio',
    url: 'https://res.cloudinary.com/dhxmgl25b/image/upload/v1796156308/car_sports_coupe_1796148460714_y5epih.jpg',
  },
  {
    label: 'Obsidian Executive Sedan Studio',
    url: 'https://res.cloudinary.com/dhxmgl25b/image/upload/v1796156308/car_executive_sedan_1796148460468_u5zalb.jpg',
  },
  {
    label: 'Flagship Grand Tourer',
    url: 'https://res.cloudinary.com/dhxmgl25b/image/upload/v1796156310/hero_modern_fleet_1796148457674_lgyvlw.jpg',
  },
  {
    label: 'Silver Touring Van Studio',
    url: 'https://res.cloudinary.com/dhxmgl25b/image/upload/v1796156308/car_adventure_van_1796148464688_fzyyph.jpg',
  },
];

interface AddVehicleModalProps {
  open: boolean;
  token: string;
  categories: Category[];
  onClose: () => void;
  onCreated: () => Promise<void>;
}

export function AddVehicleModal({
  open,
  token,
  categories,
  onClose,
  onCreated,
}: AddVehicleModalProps) {
  const [title, setTitle] = useState('');
  const [make, setMake] = useState('');
  const [modelName, setModelName] = useState('');
  const [year, setYear] = useState('2026');
  const [categoryId, setCategoryId] = useState(String(categories[0]?.id || 1));
  const [dailyRate, setDailyRate] = useState('140');
  const [location, setLocation] = useState('');
  const [seats, setSeats] = useState('5');
  const [transmission, setTransmission] = useState<TransmissionType>('Automatic');
  const [fuelType, setFuelType] = useState<FuelType>('Electric');
  const [imageUrl, setImageUrl] = useState(STUDIO_PRESETS[0].url);
  const [customImageUrl, setCustomImageUrl] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (title.trim().length < 3) {
      setError('Enter a vehicle listing title (at least 3 characters).');
      return;
    }
    if (!make.trim() || !modelName.trim() || !location.trim()) {
      setError('Make, model, and pickup location are required.');
      return;
    }

    const finalImageUrl = customImageUrl.trim() || imageUrl.trim();
    if (customImageUrl.trim() && !customImageUrl.trim().startsWith('https://')) {
      setError('Custom image URL must start with https://');
      return;
    }

    setSubmitting(true);
    try {
      await api.createVehicle(token, {
        title: title.trim(),
        make: make.trim(),
        model_name: modelName.trim(),
        year: Number(year),
        category: Number(categoryId),
        daily_rate: Number(dailyRate),
        location: location.trim(),
        seats: Number(seats),
        transmission,
        fuel_type: fuelType,
        description: description.trim(),
        image_url: finalImageUrl,
      });
      await onCreated();
      setTitle('');
      setMake('');
      setModelName('');
      setLocation('');
      setCustomImageUrl('');
      setDescription('');
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to save vehicle listing.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-vehicle-title"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl md:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 id="add-vehicle-title" className="text-xl font-semibold text-[#0F172A]">
              List a New Vehicle
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Publish a vehicle to the EasyRent fleet under its matching category.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="veh-title" className="block text-sm font-medium text-slate-700">
                Listing Title
              </label>
              <input
                id="veh-title"
                type="text"
                required
                placeholder="e.g. Porsche Taycan 4S"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="veh-make" className="block text-sm font-medium text-slate-700">
                Make
              </label>
              <input
                id="veh-make"
                type="text"
                required
                placeholder="Porsche"
                value={make}
                onChange={(e) => setMake(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="veh-model" className="block text-sm font-medium text-slate-700">
                Model
              </label>
              <input
                id="veh-model"
                type="text"
                required
                placeholder="Taycan 4S"
                value={modelName}
                onChange={(e) => setModelName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="veh-category" className="block text-sm font-medium text-slate-700">
                Category
              </label>
              <select
                id="veh-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="veh-rate" className="block text-sm font-medium text-slate-700">
                Daily Rate (USD)
              </label>
              <input
                id="veh-rate"
                type="number"
                min="20"
                max="5000"
                step="1"
                required
                value={dailyRate}
                onChange={(e) => setDailyRate(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm text-[#0F172A] tabular-nums focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="veh-year" className="block text-sm font-medium text-slate-700">
                Model Year
              </label>
              <input
                id="veh-year"
                type="number"
                min="1990"
                max={new Date().getFullYear() + 2}
                required
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm text-[#0F172A] tabular-nums focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="veh-seats" className="block text-sm font-medium text-slate-700">
                Seats
              </label>
              <input
                id="veh-seats"
                type="number"
                min="2"
                max="12"
                required
                value={seats}
                onChange={(e) => setSeats(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm text-[#0F172A] tabular-nums focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="veh-transmission" className="block text-sm font-medium text-slate-700">
                Transmission
              </label>
              <select
                id="veh-transmission"
                value={transmission}
                onChange={(e) => setTransmission(e.target.value as TransmissionType)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
              >
                <option value="Automatic">Automatic</option>
                <option value="Manual">Manual</option>
              </select>
            </div>

            <div>
              <label htmlFor="veh-fuel" className="block text-sm font-medium text-slate-700">
                Fuel Type
              </label>
              <select
                id="veh-fuel"
                value={fuelType}
                onChange={(e) => setFuelType(e.target.value as FuelType)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
              >
                <option value="Electric">Electric</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Petrol">Petrol</option>
                <option value="Diesel">Diesel</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="veh-location" className="block text-sm font-medium text-slate-700">
                Pickup City / Location
              </label>
              <input
                id="veh-location"
                type="text"
                required
                placeholder="Austin, TX"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="veh-image-preset" className="block text-sm font-medium text-slate-700">
                Studio Photograph Preset
              </label>
              <select
                id="veh-image-preset"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
              >
                {STUDIO_PRESETS.map((preset) => (
                  <option key={preset.url} value={preset.url}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="veh-custom-image" className="block text-sm font-medium text-slate-700">
                Or Custom Image URL (optional, https://)
              </label>
              <input
                id="veh-custom-image"
                type="url"
                placeholder="https://images.unsplash.com/..."
                value={customImageUrl}
                onChange={(e) => setCustomImageUrl(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
              />
              <p className="mt-1 text-xs text-slate-500">
                Leave blank to use the selected studio preset above.
              </p>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="veh-description" className="block text-sm font-medium text-slate-700">
                Description
              </label>
              <textarea
                id="veh-description"
                rows={3}
                placeholder="Highlight range, interior trims, pickup instructions, or driver assistance features."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[40px] rounded-lg bg-[#1D4ED8] px-5 py-2 text-sm font-medium text-white hover:bg-[#1E40AF] disabled:opacity-50"
            >
              {submitting ? 'Publishing...' : 'Publish Vehicle'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
