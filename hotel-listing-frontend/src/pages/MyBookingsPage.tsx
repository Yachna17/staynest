import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Luggage } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { cancelBooking, getBookings } from "../api/bookings";
import { useHotelLookup } from "../hooks/useHotelLookup";
import {
  countByTab,
  matchesTab,
  BOOKING_TABS,
  type BookingTab,
} from "../utils/bookingTabs";
import TravelerBookingCard from "../components/booking/TravelerBookingCard";
import BookingTabs from "../components/booking/BookingTabs";
import BookingSkeleton from "../components/booking/BookingSkeleton";
import BookingEmptyState from "../components/booking/BookingEmptyState";

// /user-dashboard/my-bookings - private page: the traveler's own booking requests
export default function MyBookingsPage() {
  const { user, token } = useAuth();
  const queryClient = useQueryClient();
  const hotels = useHotelLookup();
  const [tab, setTab] = useState<BookingTab>("all");

  const { data, error, isLoading } = useQuery({
    queryKey: ["bookings", "mine", user?.id],
    queryFn: () => getBookings(token!),
    enabled: !!token,
  });

  const cancelMutation = useMutation({
    mutationFn: (id: number) => cancelBooking(id, token!),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["bookings"] }),
  });

  // counts and the visible list are worked out here, so the API needs no changes
  const bookings = useMemo(() => data ?? [], [data]);
  const counts = useMemo(() => countByTab(bookings), [bookings]);
  const visible = bookings.filter((booking) => matchesTab(booking, tab));

  // same width for every state, so the page doesn't jump while loading
  const shell = (content: React.ReactNode) => (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:py-12">
      <h1 className="mb-6 text-2xl font-bold sm:text-3xl">My Bookings</h1>
      {content}
    </div>
  );

  if (isLoading) return shell(<BookingSkeleton />);
  if (error)
    return shell(
      <p className="py-10 text-center text-red-600">Error: {error.message}</p>,
    );
  if (bookings.length === 0)
    return shell(
      <BookingEmptyState
        icon={Luggage}
        title="No bookings yet"
        message="When you request a stay, it will show up here so you can follow its status."
        actionLabel="Browse hotels"
        actionTo="/user-dashboard"
      />,
    );

  const activeLabel = BOOKING_TABS.find((t) => t.key === tab)?.label ?? "";

  return shell(
    <div className="flex flex-col gap-5">
      <BookingTabs active={tab} counts={counts} onChange={setTab} />

      {visible.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-neutral-300 bg-white py-12 text-center text-neutral-500">
          No {activeLabel.toLowerCase()} bookings
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          {visible.map((booking) => (
            <TravelerBookingCard
              key={booking.id}
              booking={booking}
              hotel={hotels.get(booking.hotelId)}
              // only a pending request can be cancelled
              onCancel={
                booking.status === "pending"
                  ? () => cancelMutation.mutate(booking.id)
                  : undefined
              }
              isCancelling={
                cancelMutation.isPending &&
                cancelMutation.variables === booking.id
              }
            />
          ))}
        </div>
      )}
    </div>,
  );
}
