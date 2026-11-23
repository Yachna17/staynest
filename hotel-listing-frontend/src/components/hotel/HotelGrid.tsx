import HotelCard from "./HotelCard.tsx";
import { getHotels } from "../../api/hotels.ts";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";

// List of all hotels as cards. Used on the landing page and on the traveler dashboard.
export default function HotelGrid() {
  const [params] = useSearchParams();
  const q = params.get("q") ?? "";

  // useQuery is for reading data. The queryKey names this data in React Query's cache.
  // It gives us data, error and isLoading, so we don't need our own useState/useEffect.
  const { data, error, isLoading } = useQuery({
    queryKey: ["hotels", q],
    queryFn: () => getHotels(q),
    placeholderData: keepPreviousData,
  });

  // empty state:
  {
    q ? `No hotels match "${q}"` : "No hotels yet";
  }

  // loading, error and empty states
  if (isLoading)
    return (
      <div className="px-4 py-10 text-center text-neutral-500">Loading...</div>
    );
  if (error)
    return (
      <div className="px-4 py-10 text-center text-red-600">
        Error: {error.message}
      </div>
    );
  if (!data || data.length === 0)
    return (
      <div className="px-4 py-10 text-center text-neutral-500">
        No hotels yet
      </div>
    );

  // 1 column on mobile, 2 on tablet (sm), 3 on desktop (lg)
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 px-4 mx-auto max-w-[1400px] sm:grid-cols-3 sm:px-10 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7">
      {data.map((hotel) => (
        <HotelCard
          key={hotel.id}
          id={hotel.id}
          hotelName={hotel.name}
          city={hotel.city}
          price={hotel.price}
          images={hotel.images}
          discount={hotel.discount}
        />
      ))}
    </div>
  );
}
