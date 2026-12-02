import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Inbox } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { confirmBooking, getBookings, rejectBooking } from "../api/bookings";
import { useHotelLookup } from "../hooks/useHotelLookup";
import { formatRange, getNights } from "../utils/bookingDates";
import {
  countByTab,
  matchesTab,
  BOOKING_TABS,
  type BookingTab,
} from "../utils/bookingTabs";
import type { Booking } from "../types/Booking";
import ManagerBookingCard from "../components/booking/ManagerBookingCard";
import BookingTabs from "../components/booking/BookingTabs";
import BookingSkeleton from "../components/booking/BookingSkeleton";
import BookingEmptyState from "../components/booking/BookingEmptyState";
import ConfirmDialog from "../components/ui/ConfirmDialog";

// a small number tile at the top of the page
function SummaryTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
      <p className="text-sm text-neutral-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </div>
  );
}

// the request waiting for the manager's answer in the popup (null = popup closed)
interface PendingAction {
  booking: Booking;
  type: "confirm" | "reject";
}

// /dashboard/bookings - private page: booking requests for the manager's hotels
export default function BookingRequestsPage() {
  const { user, token } = useAuth();
  const queryClient = useQueryClient();
  const hotels = useHotelLookup();

  // pending requests need action first, so that tab opens by default
  const [tab, setTab] = useState<BookingTab>("pending");
  const [action, setAction] = useState<PendingAction | null>(null);

  // one key, used by the query and by both mutations below
  const bookingsKey = ["bookings", "manager", user?.id];

  const { data, error, isLoading } = useQuery({
    queryKey: bookingsKey,
    queryFn: () => getBookings(token!),
    enabled: !!token,
  });

  // after a confirm or reject, refetch the list so the new status shows
  const rejectMutation = useMutation({
    mutationFn: (id: number) => rejectBooking(id, token!),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: bookingsKey }),
  });

  const confirmMutation = useMutation({
    mutationFn: (id: number) => confirmBooking(id, token!),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: bookingsKey }),
  });

  // newest first, even if the server order changes
  const bookings = useMemo(
    () => [...(data ?? [])].sort((a, b) => b.id - a.id),
    [data],
  );
  const counts = useMemo(() => countByTab(bookings), [bookings]);
  const confirmedRevenue = useMemo(
    () =>
      bookings
        .filter((booking) => booking.status === "confirmed")
        .reduce((sum, booking) => sum + booking.totalPrice, 0),
    [bookings],
  );
  const visible = bookings.filter((booking) => matchesTab(booking, tab));

  // the mutation that belongs to the open popup
  const activeMutation =
    action?.type === "reject" ? rejectMutation : confirmMutation;

  function closeDialog() {
    setAction(null);
    confirmMutation.reset(); // forget an old error
    rejectMutation.reset();
  }

  function runAction() {
    if (!action) return;
    // the popup closes only when the request succeeds, so an error stays visible inside it
    activeMutation.mutate(action.booking.id, { onSuccess: closeDialog });
  }

  // only the card being updated is disabled, not every card on the page
  const isUpdating = (id: number) =>
    (confirmMutation.isPending && confirmMutation.variables === id) ||
    (rejectMutation.isPending && rejectMutation.variables === id);

  const shell = (content: React.ReactNode) => (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:py-12">
      <h1 className="mb-6 text-2xl font-bold sm:text-3xl">Booking Requests</h1>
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
        icon={Inbox}
        title="No booking requests yet"
        message="When a traveler requests a stay at one of your hotels, it will appear here."
        actionLabel="Go to dashboard"
        actionTo="/dashboard"
      />,
    );

  const activeLabel = BOOKING_TABS.find((t) => t.key === tab)?.label ?? "";
  const isConfirm = action?.type === "confirm";

  return shell(
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <SummaryTile label="Pending requests" value={String(counts.pending)} />
        <SummaryTile
          label="Confirmed bookings"
          value={String(counts.confirmed)}
        />
        <SummaryTile
          label="Confirmed revenue"
          value={`₹${confirmedRevenue.toLocaleString()}`}
        />
      </div>

      <BookingTabs active={tab} counts={counts} onChange={setTab} />

      {visible.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-neutral-300 bg-white py-12 text-center text-neutral-500">
          No {activeLabel.toLowerCase()} requests
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          {visible.map((booking) => (
            <ManagerBookingCard
              key={booking.id}
              booking={booking}
              hotel={hotels.get(booking.hotelId)}
              // only a pending request can be confirmed or rejected, and both ask first
              onConfirm={
                booking.status === "pending"
                  ? () => setAction({ booking, type: "confirm" })
                  : undefined
              }
              onReject={
                booking.status === "pending"
                  ? () => setAction({ booking, type: "reject" })
                  : undefined
              }
              isUpdating={isUpdating(booking.id)}
            />
          ))}
        </div>
      )}

      {/* the request only runs when the manager presses the button inside this popup */}
      <ConfirmDialog
        isOpen={action !== null}
        isPending={activeMutation.isPending}
        confirmLabel={isConfirm ? "Confirm booking" : "Reject request"}
        pendingLabel={isConfirm ? "Confirming..." : "Rejecting..."}
        confirmClassName={
          isConfirm
            ? "bg-black hover:bg-neutral-800"
            : "bg-red-600 hover:bg-red-700"
        }
        onCancel={closeDialog}
        onConfirm={runAction}
        message={
          action && (
            <div className="flex flex-col gap-1">
              <h2 className="mb-2 text-lg font-semibold">
                {isConfirm ? "Confirm this booking?" : "Reject this request?"}
              </h2>
              <p className="font-medium">{action.booking.name}</p>
              <p className="text-sm text-neutral-600">
                {action.booking.hotelName}
              </p>
              <p className="text-sm text-neutral-600">
                {formatRange(action.booking.checkIn, action.booking.checkOut)} ·{" "}
                {getNights(action.booking.checkIn, action.booking.checkOut)}{" "}
                nights · {action.booking.guests} guest
                {action.booking.guests !== 1 && "s"}
              </p>
              <p className="mt-2 font-semibold">
                Total: ₹{action.booking.totalPrice.toLocaleString()}
              </p>
              <p className="mt-2 text-sm text-neutral-500">
                {isConfirm
                  ? "The traveler will see this booking as confirmed."
                  : "The traveler will see this request as rejected. This can't be undone."}
              </p>

              {activeMutation.isError && (
                <p className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {activeMutation.error.message}
                </p>
              )}
            </div>
          )
        }
      />
    </div>,
  );
}
