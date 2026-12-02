import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { getHotels } from "../api/hotels";
import type { Hotel } from "../types/Hotel";

// Hotels by id, so a booking can show the hotel's city and address.
// Same query key as the landing page and SearchBar, so it is usually already cached.
export function useHotelLookup() {
  const { data } = useQuery({
    queryKey: ["hotels", ""],
    queryFn: () => getHotels(),
  });

  return useMemo(() => {
    const lookup = new Map<number, Hotel>();
    data?.forEach((hotel) => lookup.set(hotel.id, hotel));
    return lookup;
  }, [data]);
}
