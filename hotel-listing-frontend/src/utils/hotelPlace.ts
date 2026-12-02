import type { Hotel } from "../types/Hotel";

// The booking row has no location, so it is read from the hotel list.
// Short form for travelers: "Goa, Goa". Long form for managers: "12 Beach Road, Calangute, Goa".
// Returns "" when the hotel is unknown (for example it was deleted).
export function getHotelPlace(hotel?: Hotel, withAddress = false) {
  if (!hotel) return "";
  const parts = withAddress
    ? [hotel.address, hotel.city]
    : [hotel.city, hotel.state];
  return parts.filter(Boolean).join(", ");
}
