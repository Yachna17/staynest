import type { LucideIcon } from "lucide-react";
import {
  Wifi,
  Waves,
  Car,
  Snowflake,
  Dumbbell,
  Sparkles,
  Utensils,
  Wine,
  Coffee,
  PawPrint,
  Check,
} from "lucide-react";

// amenity name stored in the database -> icon
const ICONS: Record<string, LucideIcon> = {
  wifi: Wifi,
  pool: Waves,
  parking: Car,
  ac: Snowflake,
  gym: Dumbbell,
  spa: Sparkles,
  restaurant: Utensils,
  bar: Wine,
  breakfast: Coffee,
  "pet-friendly": PawPrint,
};

export default function HotelAmenities({
  amenities,
}: {
  amenities?: string[];
}) {
  // nothing saved: don't show an empty section
  if (!amenities || amenities.length === 0) return null;

  return (
    <section className="border-t border-neutral-200 py-6">
      <h3 className="mb-5 text-lg font-semibold">What this place offers</h3>

      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {amenities.map((name) => {
          const key = name.toLowerCase().trim();
          // an amenity without its own icon (anything you add later) gets a check mark
          const Icon = ICONS[key] ?? Check;

          return (
            <li key={name} className="flex items-center gap-4">
              <Icon className="h-6 w-6 shrink-0 text-neutral-700" />
              <span className="capitalize">{key.replace(/[-_]/g, " ")}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
