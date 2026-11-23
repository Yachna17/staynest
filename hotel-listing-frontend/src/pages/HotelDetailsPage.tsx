import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Tag } from "lucide-react";
import { getHotelById } from "../api/hotels";
import HotelImageGrid from "../components/hotel/HotelImageGrid";
import HotelInfo from "../components/hotel/HotelInfo";
import ReserveCard from "../components/hotel/ReserveCard";
import HotelAmenities from "../components/hotel/HotelAmenities";

// /hotels/:id - public page with the full details of one hotel
export default function HotelDetailsPage() {
  const { id } = useParams();
  const hotelId = Number(id);

  const { data, isLoading, error } = useQuery({
    queryKey: ["hotels", hotelId],
    queryFn: () => getHotelById(hotelId),
    enabled: !Number.isNaN(hotelId),
  });

  // loading and error states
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

  return (
    <>
      {data && (
        <div className="mx-auto w-full max-w-7xl px-4 pb-10 sm:px-10">
          <h1 className="mb-4 mt-2 text-2xl font-semibold sm:text-3xl">
            {data.name}
          </h1>

          <HotelImageGrid images={data.images} name={data.name} />

          {/* <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xl font-semibold">{`Hotel in ${data.city}`}</p>
              <p className="text-neutral-600">
                2 guests · 1 bedroom · 1 bathroom
              </p>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-neutral-200 bg-white px-5 py-4 shadow-md">
              <Tag className="h-5 w-5 text-rose-500" />
              <span className="text-sm font-medium">
                10% discount on stays booked this week!
              </span>
            </div>
          </div> */}

          <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <HotelInfo hotel={data} />
              <HotelAmenities amenities={data.amenities} />
            </div>

            <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
              {(data.discount ?? 0) > 0 && (
                <div className="flex items-center justify-center gap-3 rounded-xl border border-neutral-200 bg-white px-5 py-4 shadow-md">
                  <Tag className="h-5 w-5 text-rose-500" />
                  <span className="text-sm font-semibold">
                    {data.discount}% off this stay
                  </span>
                </div>
              )}

              <ReserveCard hotel={data} />
            </aside>
          </div>
        </div>
      )}
    </>
  );
}
