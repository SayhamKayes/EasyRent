import { useEffect, useState } from 'react';
import { Car } from 'lucide-react';

const LEGACY_ASSET_TO_CLOUDINARY: Record<string, string> = {
  '/src/assets/images/car_electric_sedan_1796148460285.jpg':
    'https://res.cloudinary.com/dhxmgl25b/image/upload/v1796156308/car_electric_sedan_1796148460285_nvww8w.jpg',
  '/src/assets/images/car_luxury_suv_1796148458327.jpg':
    'https://res.cloudinary.com/dhxmgl25b/image/upload/v1796156308/car_luxury_suv_1796148458327_h0zpsk.jpg',
  '/src/assets/images/car_sports_coupe_1796148460714.jpg':
    'https://res.cloudinary.com/dhxmgl25b/image/upload/v1796156308/car_sports_coupe_1796148460714_y5epih.jpg',
  '/src/assets/images/car_executive_sedan_1796148460468.jpg':
    'https://res.cloudinary.com/dhxmgl25b/image/upload/v1796156308/car_executive_sedan_1796148460468_u5zalb.jpg',
  '/src/assets/images/hero_modern_fleet_1796148457674.jpg':
    'https://res.cloudinary.com/dhxmgl25b/image/upload/v1796156310/hero_modern_fleet_1796148457674_lgyvlw.jpg',
  '/src/assets/images/car_adventure_van_1796148464688.jpg':
    'https://res.cloudinary.com/dhxmgl25b/image/upload/v1796156308/car_adventure_van_1796148464688_fzyyph.jpg',
};

interface VehicleImageProps {
  src: string;
  alt: string;
  title: string;
  className?: string;
}

export function VehicleImage({ src, alt, title, className = '' }: VehicleImageProps) {
  const resolvedSrc = LEGACY_ASSET_TO_CLOUDINARY[src] || src;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [resolvedSrc]);

  if (!resolvedSrc || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-500 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Car className="h-10 w-10 text-slate-400" strokeWidth={1.5} aria-hidden="true" />
        <span className="mt-2 px-4 text-center text-xs font-medium text-slate-500">
          {title}
        </span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
