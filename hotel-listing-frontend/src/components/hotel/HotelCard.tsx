import { useState } from "react";
import placeholder from "../../assets/hotel.jpg";
import { Pencil, Trash2, ChevronLeft, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getDiscountedPrice } from "../../utils/pricing";

// address, rooms and description are gone: they will live on the detail page later
interface HotelCardProps {
  id: number;
  hotelName: string;
  city: string;
  price: number;
  images: string[];
  discount?: number;
  onEdit?: (event: React.MouseEvent) => void;
  onDelete?: (event: React.MouseEvent) => void;
}

export default function HotelCard({
  id,
  hotelName,
  city,
  price,
  images,
  discount = 0,
  onEdit,
  onDelete,
}: HotelCardProps) {
  const navigate = useNavigate();
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const list = images?.length ? images : [placeholder];
  const hasMany = list.length > 1;

  function showPrevious(event: React.MouseEvent) {
    event.stopPropagation();
    setCurrentImageIndex((i) => (i - 1 + list.length) % list.length);
  }

  function showNext(event: React.MouseEvent) {
    event.stopPropagation();
    setCurrentImageIndex((i) => (i + 1) % list.length);
  }

  return (
    <article
      className="group cursor-pointer"
      onClick={() => navigate(`/hotels/${id}`)}
    >
      <div className="relative">
        <img
          src={list[currentImageIndex] ?? list[0]}
          alt={hotelName}
          className="aspect-square w-full rounded-2xl object-cover"
        />

        {(onEdit || onDelete) && (
          <div className="absolute right-2 top-2 flex gap-1.5">
            {onEdit && (
              <button
                onClick={onEdit}
                aria-label="Edit hotel"
                className="rounded-full bg-white/90 p-1.5 text-neutral-800 shadow transition hover:scale-105 hover:bg-white"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            )}
            {onDelete && (
              <button
                onClick={onDelete}
                aria-label="Delete hotel"
                className="rounded-full bg-white/90 p-1.5 text-neutral-800 shadow transition hover:scale-105 hover:bg-red-600 hover:text-white"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}

        {hasMany && (
          <>
            <button
              onClick={showPrevious}
              aria-label="Previous image"
              className="absolute left-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-neutral-800 shadow transition hover:scale-105 hover:bg-white md:opacity-0 md:group-hover:opacity-100"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <button
              onClick={showNext}
              aria-label="Next image"
              className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-neutral-800 shadow transition hover:scale-105 hover:bg-white md:opacity-0 md:group-hover:opacity-100"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            <div className="pointer-events-none absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1">
              {list.map((_, i) => (
                <span
                  key={i}
                  className={`h-1.5 w-1.5 rounded-full transition ${
                    i === currentImageIndex ? "bg-white" : "bg-white/60"
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      <div className="mt-2">
        <p className="truncate text-sm font-semibold text-neutral-900">
          {hotelName}
        </p>
        <p className="truncate text-sm text-neutral-500">{city}</p>

        <p className="mt-0.5 text-sm text-neutral-900">
          {discount > 0 && (
            <span className="mr-1 text-neutral-500 line-through">
              ₹{price.toLocaleString("en-IN")}
            </span>
          )}
          <span className="font-semibold">
            ₹{getDiscountedPrice(price, discount).toLocaleString("en-IN")}
          </span>{" "}
          for 1 night
        </p>
      </div>
    </article>
  );
}
