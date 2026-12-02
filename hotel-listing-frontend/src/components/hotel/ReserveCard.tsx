import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createBooking } from "../../api/bookings";
import { useAuth } from "../../context/AuthContext";
import ConfirmDialog from "../ui/ConfirmDialog";
import { addDays, formatDay, getNights, toISO } from "../../utils/bookingDates";
import type { Hotel } from "../../types/Hotel";
import { getDiscountedPrice } from "../../utils/pricing";

export default function ReserveCard({ hotel }: { hotel: Hotel }) {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, token } = useAuth();
  const isManager = user?.role === "manager";

  // maxGuests in the database is per room, so the hotel's total is per-room guests × rooms
  const maxGuests = (hotel.maxGuests ?? 4) * Math.max(1, hotel.rooms);

  // dates and guests saved before the login redirect (undefined on a normal visit)
  const saved = location.state?.booking as
    | { checkIn: string; checkOut: string; guests: number }
    | undefined;

  const today = toISO(new Date());

  const [checkIn, setCheckIn] = useState(
    saved?.checkIn && saved.checkIn >= today ? saved.checkIn : "",
  );
  const [checkOut, setCheckOut] = useState(
    saved?.checkIn && saved.checkIn >= today ? (saved.checkOut ?? "") : "",
  );
  const [guests, setGuests] = useState(Math.min(saved?.guests ?? 2, maxGuests));
  const [confirmOpen, setConfirmOpen] = useState(false);

  const minCheckOut = checkIn ? addDays(checkIn, 1) : "";

  const onCheckIn = (value: string) => {
    if (value && value < today) return;
    setCheckIn(value);
    if (!value || (checkOut && checkOut <= value)) setCheckOut("");
  };

  const onCheckOut = (value: string) => {
    if (value && (!checkIn || value < minCheckOut)) return;
    setCheckOut(value);
  };

  const nightly = getDiscountedPrice(hotel.price, hotel.discount);
  const hasDiscount = nightly < hotel.price;

  const nights = checkIn && checkOut ? getNights(checkIn, checkOut) : 0;
  const total = nights * nightly;
  const shownPrice = nights > 0 ? total : nightly;
  const originalPrice = nights > 0 ? nights * hotel.price : hotel.price;

  // the booking is created only after the traveler confirms in the popup.
  // The API needs contactInfo, so the account email is used.
  const bookingMutation = useMutation({
    mutationFn: () =>
      createBooking(
        { contactInfo: user!.email, checkIn, checkOut, guests },
        hotel.id,
        token!,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      setConfirmOpen(false);
      navigate("/user-dashboard/my-bookings");
    },
  });

  function handleReserve() {
    // logged out: go to login, and remember this page + what was typed
    if (!user) {
      navigate("/login", {
        state: {
          from: location.pathname, // e.g. /hotels/3
          booking: { checkIn, checkOut, guests },
        },
      });
      return;
    }
    setConfirmOpen(true);
  }

  function closeDialog() {
    setConfirmOpen(false);
    bookingMutation.reset(); // forget an old error
  }

  // the text under the button
  const footnote = isManager
    ? "Managers can't book stays"
    : !user
      ? "Log in to reserve this stay"
      : nights < 1
        ? "Select your dates to reserve"
        : "You won't be charged yet";

  const label = "block px-3 py-2 text-xs font-bold uppercase";
  const field =
    "mt-0.5 block w-full bg-transparent text-sm font-normal normal-case focus:outline-none disabled:cursor-not-allowed disabled:text-neutral-400";

  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-lg">
      <p>
        {hasDiscount && (
          <span className="mr-2 text-lg text-neutral-500 line-through">
            ₹{originalPrice.toLocaleString("en-IN")}
          </span>
        )}
        <span className="text-2xl font-semibold text-rose-600">
          ₹{shownPrice.toLocaleString("en-IN")}
        </span>{" "}
        <span className="text-neutral-600">
          {nights > 0
            ? `for ${nights} night${nights !== 1 ? "s" : ""}`
            : "per night"}
        </span>
      </p>

      <div className="mt-5 overflow-hidden rounded-xl border border-neutral-400">
        <div className="grid grid-cols-2">
          <label className={`${label} border-r border-neutral-400`}>
            Check-in
            <input
              type="date"
              min={today}
              value={checkIn}
              onChange={(e) => onCheckIn(e.target.value)}
              className={field}
            />
          </label>
          <label className={label}>
            Checkout
            <input
              type="date"
              min={minCheckOut}
              value={checkOut}
              disabled={!checkIn}
              onChange={(e) => onCheckOut(e.target.value)}
              className={field}
            />
          </label>
        </div>

        <div className="flex items-center justify-between border-t border-neutral-400 px-3 py-2">
          <div>
            <p className="text-xs font-bold uppercase">Guests</p>
            <p className="text-sm">
              {guests} guest{guests !== 1 && "s"}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Remove a guest"
              disabled={guests <= 1}
              onClick={() => setGuests((g) => g - 1)}
              className="h-8 w-8 rounded-full border border-neutral-400 transition hover:border-black disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:border-neutral-400"
            >
              −
            </button>
            <button
              type="button"
              aria-label="Add a guest"
              disabled={guests >= maxGuests}
              onClick={() => setGuests((g) => g + 1)}
              className="h-8 w-8 rounded-full border border-neutral-400 transition hover:border-black disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:border-neutral-400"
            >
              +
            </button>
          </div>
        </div>
      </div>

      {/* logged-out users can always click (it sends them to /login);
          logged-in travelers need valid dates first */}
      <button
        disabled={isManager || (!!user && nights < 1)}
        onClick={handleReserve}
        className="mt-4 w-full rounded-full bg-rose-600 py-3 font-medium text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        Reserve
      </button>

      <p className="mt-3 text-center text-sm text-neutral-600">{footnote}</p>

      <ConfirmDialog
        isOpen={confirmOpen}
        isPending={bookingMutation.isPending}
        confirmLabel="Confirm"
        pendingLabel="Booking..."
        confirmClassName="bg-rose-600 hover:bg-rose-700"
        onCancel={closeDialog}
        onConfirm={() => bookingMutation.mutate()}
        message={
          <div className="flex flex-col gap-1">
            <h2 className="mb-2 text-lg font-semibold">Confirm your booking</h2>
            <p className="font-medium">{hotel.name}</p>
            <p className="text-sm text-neutral-600">
              {formatDay(checkIn)} to {formatDay(checkOut)} · {nights} night
              {nights !== 1 && "s"}
            </p>
            <p className="text-sm text-neutral-600">
              {guests} guest{guests !== 1 && "s"}
            </p>
            <p className="mt-2 font-semibold">
              Total: ₹{total.toLocaleString()}
            </p>

            {/* API error, for example "Only a traveler can do this" */}
            {bookingMutation.isError && (
              <p className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {bookingMutation.error.message}
              </p>
            )}
          </div>
        }
      />
    </div>
  );
}
