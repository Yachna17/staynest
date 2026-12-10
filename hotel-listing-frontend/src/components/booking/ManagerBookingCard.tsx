import { CalendarDays, MapPin, Phone, Users } from "lucide-react";
import type { Booking } from "../../types/Booking";
import type { Hotel } from "../../types/Hotel";
import { formatRange, getNights } from "../../utils/bookingDates";
import { getHotelPlace } from "../../utils/hotelPlace";
import StatusBadge from "./StatusBadge";

interface ManagerBookingCardProps {
  booking: Booking;
  // the booked hotel, looked up by the page (undefined if it was deleted)
  hotel?: Hotel;
  // only passed for pending bookings by the page
  onConfirm?: () => void;
  onReject?: () => void;
  // true while a confirm or reject request for THIS booking is running
  isUpdating?: boolean;
}

// One booking request on the manager's Booking Requests page.
// It only shows data; the page decides what Confirm and Reject do.
export default function ManagerBookingCard({
  booking,
  hotel,
  onConfirm,
  onReject,
  isUpdating = false,
}: ManagerBookingCardProps) {
  const {
    name,
    email,
    contactInfo,
    hotelName,
    checkIn,
    checkOut,
    guests,
    totalPrice,
    status,
  } = booking;

  const nights = getNights(checkIn, checkOut);
  const place = getHotelPlace(hotel, true);

  // pending requests need an answer, so they get a soft amber tint
  const tone =
    status === "pending"
      ? "border-amber-300 bg-amber-50/40"
      : "border-neutral-200 bg-white";

  return (
    <article
      className={`grid gap-5 rounded-2xl border p-4 shadow-sm sm:p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_auto] lg:items-center ${tone}`}
    >
      {/* guest */}
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-rose-500 text-lg font-semibold text-white">
          {name?.[0]?.toUpperCase() ?? "G"}
        </div>
        <div className="min-w-0">
          <p className="truncate font-semibold">{name}</p>
          <p className="truncate text-sm text-neutral-500">{email}</p>
          {contactInfo && (
            <a
              href={`tel:${contactInfo}`}
              className="flex items-center gap-1 truncate text-sm text-neutral-500 hover:underline"
            >
              <Phone className="h-3.5 w-3.5 shrink-0" />
              {contactInfo}
            </a>
          )}
        </div>
      </div>

      {/* stay */}
      <div className="min-w-0">
        <p className="truncate font-medium">{hotelName}</p>
        {place && (
          <p className="mt-0.5 flex items-center gap-1 text-sm text-neutral-500">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{place}</span>
          </p>
        )}
        <ul className="mt-2 flex flex-col gap-1.5 text-sm text-neutral-700">
          <li className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 shrink-0 text-neutral-500" />
            {formatRange(checkIn, checkOut)}
          </li>
          <li className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-neutral-500" />
            {nights} night{nights !== 1 && "s"} · {guests} guest
            {guests !== 1 && "s"}
          </li>
        </ul>
      </div>

      {/* status, price and actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200/70 pt-4 lg:flex-col lg:items-end lg:border-t-0 lg:pt-0">
        <StatusBadge status={status} />
        <p className="text-lg font-semibold">₹{totalPrice.toLocaleString()}</p>

        {(onReject || onConfirm) && (
          <div className="flex items-center gap-2">
            {onReject && (
              <button
                onClick={onReject}
                disabled={isUpdating}
                className="rounded-full border border-neutral-300 bg-white px-4 py-1.5 text-sm font-medium transition hover:border-black disabled:cursor-not-allowed disabled:opacity-50"
              >
                Reject
              </button>
            )}
            {onConfirm && (
              <button
                onClick={onConfirm}
                disabled={isUpdating}
                className="rounded-full bg-black px-4 py-1.5 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Confirm
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
