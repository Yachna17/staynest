import type { BookingStatus } from "../../types/BookingStatus";

interface StatusBadgeProps {
  status: BookingStatus;
}

// soft pastel pill for each status: light fill, darker text, a thin ring and a small dot
const STATUS: Record<
  BookingStatus,
  { label: string; style: string; dot: string }
> = {
  confirmed: {
    label: "Confirmed",
    style: "bg-green-50 text-green-700 ring-green-600/20",
    dot: "bg-green-500",
  },
  pending: {
    label: "Pending",
    style: "bg-amber-50 text-amber-700 ring-amber-600/20",
    dot: "bg-amber-500",
  },
  rejected: {
    label: "Rejected",
    style: "bg-red-50 text-red-700 ring-red-600/20",
    dot: "bg-red-500",
  },
  cancelled: {
    label: "Cancelled",
    style: "bg-neutral-100 text-neutral-600 ring-neutral-500/20",
    dot: "bg-neutral-400",
  },
};

// The coloured status tag, used on both booking cards.
export default function StatusBadge({ status }: StatusBadgeProps) {
  const { label, style, dot } = STATUS[status];

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset ${style}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {label}
    </span>
  );
}
