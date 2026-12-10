import type { ReactNode } from "react";
import { Star, Phone, Mail, Globe, MapPin } from "lucide-react";
import type { Hotel } from "../../types/Hotel";

// One row: icon on the left, bold title and grey text on the right.
function InfoRow({
  icon,
  title,
  children,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="flex gap-4">
      <div className="mt-0.5 shrink-0 text-neutral-700">{icon}</div>
      <div className="min-w-0">
        <p className="font-medium">{title}</p>
        <p className="break-words text-sm text-neutral-500">{children}</p>
      </div>
    </div>
  );
}

export default function HotelInfo({ hotel }: { hotel: Hotel }) {
  const {
    propertyType = "hotel",
    city,
    state,
    country,
    zipCode,
    address,
    description,
    stars,
    rating,
    reviewsCount,
    email,
    website,
    managerName,
    managerPhone,
    maxGuests = 2,
    bedrooms = 1,
    bathrooms = 1,
  } = hotel;

  const fullAddress = [address, city, state, country, zipCode]
    .filter(Boolean)
    .join(", ");

  return (
    <div>
      {/* title + quick facts */}
      <h2 className="text-xl font-semibold capitalize">
        {propertyType} in {city}
        {country && `, ${country}`}
      </h2>
      <p className="text-neutral-600">
        {maxGuests} guest{maxGuests !== 1 && "s"} · {bedrooms} bedroom
        {bedrooms !== 1 && "s"} · {bathrooms} bathroom{bathrooms !== 1 && "s"}
      </p>

      {/* rating box: only when the hotel has a rating */}
      {rating !== undefined && (
        <div className="mt-6 flex items-center justify-between gap-4 rounded-xl border border-neutral-200 bg-white p-5">
          <div>
            {stars ? (
              <div className="flex gap-0.5">
                {Array.from({ length: stars }, (_, i) => (
                  <Star key={i} className="h-4 w-4 fill-current" />
                ))}
              </div>
            ) : null}
            <p className="mt-1 text-sm capitalize text-neutral-600">
              {stars ? `${stars}-star ` : ""}
              {propertyType}
            </p>
          </div>

          <div className="flex items-center gap-5">
            <div className="text-center">
              <p className="text-xl font-semibold">{rating.toFixed(1)}</p>
              <p className="text-xs text-neutral-600">Rating</p>
            </div>
            <div className="h-10 w-px bg-neutral-200" />
            <div className="text-center">
              <p className="text-xl font-semibold">{reviewsCount ?? 0}</p>
              <p className="text-xs text-neutral-600">Reviews</p>
            </div>
          </div>
        </div>
      )}

      {/* host */}
      <div className="mt-6 flex items-center gap-4 border-b border-neutral-200 pb-6">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-rose-500 text-lg font-semibold text-white">
          {managerName?.[0]?.toUpperCase() ?? "H"}
        </div>
        <div>
          <p className="font-semibold">
            Hosted by {managerName ?? "the property manager"}
          </p>
          <p className="text-sm text-neutral-500">Property manager</p>
        </div>
      </div>

      {/* location + contact */}
      <div className="flex flex-col gap-5 border-b border-neutral-200 py-6">
        {fullAddress && (
          <InfoRow icon={<MapPin className="h-5 w-5" />} title="Address">
            {fullAddress}
          </InfoRow>
        )}
        {managerPhone && (
          <InfoRow icon={<Phone className="h-5 w-5" />} title="Host phone">
            <a href={`tel:${managerPhone}`} className="hover:underline">
              {managerPhone}
            </a>
          </InfoRow>
        )}
        {email && (
          <InfoRow icon={<Mail className="h-5 w-5" />} title="Email">
            <a>{email}</a>
          </InfoRow>
        )}
        {website && (
          <InfoRow icon={<Globe className="h-5 w-5" />} title="Website">
            <a>{website}</a>
          </InfoRow>
        )}
      </div>

      {/* description */}
      <div className="py-6">
        <h3 className="mb-2 text-lg font-semibold">About this place</h3>
        <p className="whitespace-pre-line break-words text-neutral-700">
          {description}
        </p>
      </div>
    </div>
  );
}
