import { Link } from "react-router-dom";
import type { LucideIcon } from "lucide-react";

interface BookingEmptyStateProps {
  icon: LucideIcon;
  title: string;
  message: string;
  actionLabel: string;
  actionTo: string;
}

// Shown when a user has no bookings at all: icon, short message and one button.
export default function BookingEmptyState({
  icon: Icon,
  title,
  message,
  actionLabel,
  actionTo,
}: BookingEmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-neutral-300 bg-white px-6 py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-neutral-100 text-neutral-600">
        <Icon className="h-6 w-6" />
      </div>
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="max-w-sm text-sm text-neutral-500">{message}</p>
      <Link
        to={actionTo}
        className="mt-2 rounded-full bg-black px-5 py-2 text-sm font-medium text-white transition hover:bg-neutral-800"
      >
        {actionLabel}
      </Link>
    </div>
  );
}
