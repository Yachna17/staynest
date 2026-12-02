import type { Booking } from "../types/Booking";

// Filter tabs shared by the traveler and manager booking pages.
// "closed" groups the two dead-end statuses (cancelled by the traveler, rejected by the manager).
export type BookingTab = "all" | "pending" | "confirmed" | "closed";

export const BOOKING_TABS: { key: BookingTab; label: string }[] = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "confirmed", label: "Confirmed" },
  { key: "closed", label: "Cancelled / Rejected" },
];

export function matchesTab(booking: Booking, tab: BookingTab) {
  if (tab === "all") return true;
  if (tab === "closed")
    return booking.status === "cancelled" || booking.status === "rejected";
  return booking.status === tab;
}

// number of bookings under each tab, shown as the small badge on the tab
export function countByTab(bookings: Booking[]): Record<BookingTab, number> {
  const counts: Record<BookingTab, number> = {
    all: bookings.length,
    pending: 0,
    confirmed: 0,
    closed: 0,
  };
  for (const booking of bookings) {
    if (booking.status === "pending") counts.pending++;
    else if (booking.status === "confirmed") counts.confirmed++;
    else counts.closed++;
  }
  return counts;
}
