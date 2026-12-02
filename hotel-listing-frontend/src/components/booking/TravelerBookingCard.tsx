import { Link } from "react-router-dom";
import { CalendarDays, MapPin, Users } from "lucide-react";
import placeholder from "../../assets/hotel.jpg";
import type { Booking } from "../../types/Booking";
import type { Hotel } from "../../types/Hotel";
import { formatRange, getNights } from "../../utils/bookingDates";
import { getHotelPlace } from "../../utils/hotelPlace";
import StatusBadge from "./StatusBadge";

interface TravelerBookingCardProps {
  booking: Booking;
  // the booked hotel, looked up by the page (undefined if it was deleted)
  hotel?: Hotel;
  // only passed for pending bookings by the page
  onCancel?: () => void;
  isCancelling?: boolean;
}

// One booking on the traveler's My Bookings page.
// It only shows data; the page decides what Cancel does.
export default function TravelerBookingCard({
  booking,
  hotel,
  onCancel,
  isCancelling = false,
}: TravelerBookingCardProps) {
  const {
    hotelId,
    hotelName,
    hotelImage,
    checkIn,
    checkOut,
    guests,
    totalPrice,
    status,
  } = booking;

  // nights are calculated from the dates, so the server doesn't need to store them
  const nights = getNights(checkIn, checkOut);
  const place = getHotelPlace(hotel);

  // a deleted hotel has no id, so there is nothing to link to
  const href = hotelId ? `/hotels/${hotelId}` : null;

  const image = (
    <img
      src={hotelImage ?? placeholder}
      alt={hotelName}
      className="h-44 w-full object-cover sm:h-full"
    />
  );

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm transition hover:shadow-md sm:flex-row">
      {href ? (
        <Link to={href} className="block shrink-0 sm:w-56">
          {image}
        </Link>
      ) : (
        <div className="shrink-0 sm:w-56">{image}</div>
      )}

      <div className="flex min-w-0 flex-1 flex-col gap-3 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold">
              {href ? (
                <Link to={href} className="hover:underline">
                  {hotelName}
                </Link>
              ) : (
                hotelName
              )}
            </h2>
            {place && (
              <p className="mt-0.5 flex items-center gap-1 text-sm text-neutral-500">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{place}</span>
              </p>
            )}
          </div>
          <StatusBadge status={status} />
        </div>

        <ul className="flex flex-col gap-1.5 text-sm text-neutral-700">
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

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-3">
          <p>
            <span className="text-lg font-semibold">
              ₹{totalPrice.toLocaleString()}
            </span>{" "}
            <span className="text-sm text-neutral-500">total</span>
          </p>

          {onCancel && (
            <button
              onClick={onCancel}
              disabled={isCancelling}
              className="rounded-full border border-neutral-300 px-4 py-1.5 text-sm font-medium transition hover:border-black disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isCancelling ? "Cancelling..." : "Cancel request"}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
