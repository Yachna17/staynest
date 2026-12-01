import { BOOKING_TABS, type BookingTab } from "../../utils/bookingTabs";

interface BookingTabsProps {
  active: BookingTab;
  counts: Record<BookingTab, number>;
  onChange: (tab: BookingTab) => void;
}

// Pill-shaped filter tabs with a count on each. The page owns which tab is active.
export default function BookingTabs({
  active,
  counts,
  onChange,
}: BookingTabsProps) {
  return (
    <div
      role="tablist"
      className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0"
    >
      {BOOKING_TABS.map(({ key, label }) => {
        const isActive = key === active;
        return (
          <button
            key={key}
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(key)}
            className={`flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 py-1.5 text-sm font-medium transition ${
              isActive
                ? "border-black bg-black text-white"
                : "border-neutral-300 bg-white text-neutral-700 hover:border-black"
            }`}
          >
            {label}
            <span
              className={`rounded-full px-1.5 text-xs ${
                isActive ? "bg-white/20" : "bg-neutral-100 text-neutral-600"
              }`}
            >
              {counts[key]}
            </span>
          </button>
        );
      })}
    </div>
  );
}
