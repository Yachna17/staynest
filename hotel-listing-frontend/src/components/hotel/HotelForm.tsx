import type { ReactNode } from "react";
import { useForm } from "react-hook-form";
import type { HotelFormValues } from "../../types/HotelFormValues";
import type { Hotel } from "../../types/Hotel";

interface HotelFormProps {
  // passed only on the Edit page, to pre-fill the form
  defaultValues?: Hotel;
  onSubmit: (data: HotelFormValues) => void;
  isPending: boolean;
}

// Values the backend documents for these two fields
const PROPERTY_TYPES = [
  "hotel",
  "resort",
  "villa",
  "apartment",
  "hostel",
  "guest-house",
];

const AMENITIES = [
  "wifi",
  "pool",
  "parking",
  "ac",
  "gym",
  "spa",
  "restaurant",
  "bar",
  "breakfast",
  "pet-friendly",
];

// Shared class strings, so the long lists are written once
const inputClass =
  "w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-base transition focus:border-black focus:outline-none focus:ring-2 focus:ring-black/10";
const labelClass = "text-sm font-medium text-neutral-700";
const errorClass = "text-sm text-red-600";

// Label + input slot + error message, the pattern every field repeats
function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      {children}
      {error && <p className={errorClass}>{error}</p>}
    </div>
  );
}

// A titled group of fields
function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-4 rounded-xl border border-neutral-200 p-4">
      <legend className="px-2 text-sm font-semibold text-neutral-900">
        {title}
      </legend>
      {children}
    </fieldset>
  );
}

// Only pick the fields that are in the form. If we passed the whole hotel,
// extra fields (id, userId, ...) would also be sent to the API on submit.
function getDefaults(hotel?: Hotel): Partial<HotelFormValues> {
  if (!hotel) {
    return {
      name: "",
      description: "",
      propertyType: "hotel",
      stars: undefined,
      address: "",
      city: "",
      state: "",
      country: "",
      zipCode: "",
      latitude: undefined,
      longitude: undefined,
      price: undefined,
      currency: "INR",
      discount: undefined,
      rooms: undefined,
      maxGuests: undefined,
      bedrooms: undefined,
      bathrooms: undefined,
      amenities: [],
      checkIn: "",
      checkOut: "",
      cancellationPolicy: "",
      available: true,
      featured: false,
      rating: undefined,
      reviewsCount: undefined,
      phone: "",
      email: "",
      website: "",
    };
  }
  return {
    name: hotel.name,
    description: hotel.description,
    propertyType: hotel.propertyType ?? "hotel",
    stars: hotel.stars,
    address: hotel.address,
    city: hotel.city,
    state: hotel.state ?? "",
    country: hotel.country ?? "",
    zipCode: hotel.zipCode ?? "",
    latitude: hotel.latitude,
    longitude: hotel.longitude,
    price: hotel.price,
    currency: hotel.currency ?? "INR",
    discount: hotel.discount,
    rooms: hotel.rooms,
    maxGuests: hotel.maxGuests,
    bedrooms: hotel.bedrooms,
    bathrooms: hotel.bathrooms,
    amenities: hotel.amenities ?? [],
    checkIn: hotel.checkIn ?? "",
    checkOut: hotel.checkOut ?? "",
    cancellationPolicy: hotel.cancellationPolicy ?? "",
    available: hotel.available ?? true,
    featured: hotel.featured ?? false,
    rating: hotel.rating,
    reviewsCount: hotel.reviewsCount,
    phone: hotel.phone ?? "",
    email: hotel.email ?? "",
    website: hotel.website ?? "",
  };
}

// One form used for both Add and Edit.
// If defaultValues is given it behaves as the Edit form, otherwise as the Add form.
export default function HotelForm({
  defaultValues,
  onSubmit,
  isPending,
}: HotelFormProps) {
  const { register, handleSubmit, formState } = useForm<HotelFormValues>({
    defaultValues: getDefaults(defaultValues),
  });

  const { errors } = formState;

  return (
    <form className="flex flex-col gap-6" onSubmit={handleSubmit(onSubmit)}>
      {/* ---------- Basic ---------- */}
      <Section title="Basic">
        <Field id="hotel-name" label="Hotel Name" error={errors.name?.message}>
          <input
            id="hotel-name"
            className={inputClass}
            {...register("name", {
              required: { value: true, message: "Hotel Name is required" },
            })}
          />
        </Field>

        <Field
          id="description"
          label="Description"
          error={errors.description?.message}
        >
          <textarea
            id="description"
            rows={4}
            className={inputClass}
            {...register("description", {
              required: { value: true, message: "Description is required" },
            })}
          />
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field id="property-type" label="Property type">
            <select
              id="property-type"
              className={inputClass}
              {...register("propertyType")}
            >
              {PROPERTY_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </Field>

          <Field id="stars" label="Stars (1-5)" error={errors.stars?.message}>
            <input
              id="stars"
              type="number"
              className={inputClass}
              {...register("stars", {
                valueAsNumber: true,
                min: { value: 1, message: "Stars must be at least 1" },
                max: { value: 5, message: "Stars can be at most 5" },
              })}
            />
          </Field>
        </div>
      </Section>

      {/* ---------- Location ---------- */}
      <Section title="Location">
        <Field id="address" label="Address" error={errors.address?.message}>
          <textarea
            id="address"
            rows={3}
            className={inputClass}
            {...register("address", {
              required: { value: true, message: "Address is required" },
            })}
          />
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field id="city" label="City" error={errors.city?.message}>
            <input
              id="city"
              className={inputClass}
              {...register("city", {
                required: { value: true, message: "City is required" },
              })}
            />
          </Field>

          <Field id="state" label="State">
            <input id="state" className={inputClass} {...register("state")} />
          </Field>

          <Field id="country" label="Country">
            <input
              id="country"
              className={inputClass}
              {...register("country")}
            />
          </Field>

          <Field id="zip-code" label="Zip code">
            <input
              id="zip-code"
              className={inputClass}
              {...register("zipCode")}
            />
          </Field>

          <Field
            id="latitude"
            label="Latitude"
            error={errors.latitude?.message}
          >
            <input
              id="latitude"
              type="number"
              step="any"
              className={inputClass}
              {...register("latitude", {
                valueAsNumber: true,
                min: { value: -90, message: "Latitude is between -90 and 90" },
                max: { value: 90, message: "Latitude is between -90 and 90" },
              })}
            />
          </Field>

          <Field
            id="longitude"
            label="Longitude"
            error={errors.longitude?.message}
          >
            <input
              id="longitude"
              type="number"
              step="any"
              className={inputClass}
              {...register("longitude", {
                valueAsNumber: true,
                min: {
                  value: -180,
                  message: "Longitude is between -180 and 180",
                },
                max: {
                  value: 180,
                  message: "Longitude is between -180 and 180",
                },
              })}
            />
          </Field>
        </div>
      </Section>

      {/* ---------- Price & rooms ---------- */}
      <Section title="Price & rooms">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            id="price-per-night"
            label="Price per night"
            error={errors.price?.message}
          >
            <input
              id="price-per-night"
              type="number"
              className={inputClass}
              {...register("price", {
                required: { value: true, message: "Price is required" },
                // inputs give strings; this converts the value to a number
                valueAsNumber: true,
              })}
            />
          </Field>

          <Field id="currency" label="Currency">
            <input
              id="currency"
              placeholder="INR"
              className={inputClass}
              {...register("currency")}
            />
          </Field>

          <Field
            id="discount"
            label="Discount (%)"
            error={errors.discount?.message}
          >
            <input
              id="discount"
              type="number"
              className={inputClass}
              {...register("discount", {
                valueAsNumber: true,
                min: { value: 0, message: "Discount can't be negative" },
                max: { value: 100, message: "Discount can't be over 100" },
              })}
            />
          </Field>

          <Field
            id="number-of-rooms"
            label="Number of rooms"
            error={errors.rooms?.message}
          >
            <input
              id="number-of-rooms"
              type="number"
              className={inputClass}
              {...register("rooms", {
                required: {
                  value: true,
                  message: "Number of rooms is required",
                },
                valueAsNumber: true,
              })}
            />
          </Field>

          <Field
            id="max-guests"
            label="Max guests per room"
            error={errors.maxGuests?.message}
          >
            <input
              id="max-guests"
              type="number"
              min={1}
              className={inputClass}
              {...register("maxGuests", { valueAsNumber: true })}
            />
          </Field>

          <Field
            id="bedrooms"
            label="Bedrooms"
            error={errors.bedrooms?.message}
          >
            <input
              id="bedrooms"
              type="number"
              min={0}
              className={inputClass}
              {...register("bedrooms", { valueAsNumber: true })}
            />
          </Field>

          <Field
            id="bathrooms"
            label="Bathrooms"
            error={errors.bathrooms?.message}
          >
            <input
              id="bathrooms"
              type="number"
              min={0}
              className={inputClass}
              {...register("bathrooms", { valueAsNumber: true })}
            />
          </Field>
        </div>
      </Section>

      {/* ---------- Features ---------- */}
      <Section title="Features">
        <div className="flex flex-col gap-2">
          <span className={labelClass}>Amenities</span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {AMENITIES.map((amenity) => (
              <label
                key={amenity}
                className="flex cursor-pointer items-center gap-2 text-sm capitalize text-neutral-800"
              >
                {/* same name + different value: React Hook Form returns an array of the checked values */}
                <input
                  type="checkbox"
                  value={amenity}
                  className="h-4 w-4 accent-black"
                  {...register("amenities")}
                />
                {amenity}
              </label>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field id="check-in" label="Check-in time">
            <input
              id="check-in"
              type="time"
              className={inputClass}
              {...register("checkIn")}
            />
          </Field>

          <Field id="check-out" label="Check-out time">
            <input
              id="check-out"
              type="time"
              className={inputClass}
              {...register("checkOut")}
            />
          </Field>
        </div>

        <Field id="cancellation-policy" label="Cancellation policy">
          <input
            id="cancellation-policy"
            placeholder="Free cancellation 24h before"
            className={inputClass}
            {...register("cancellationPolicy")}
          />
        </Field>

        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-neutral-800">
            <input
              type="checkbox"
              className="h-4 w-4 accent-black"
              {...register("available")}
            />
            Available for booking
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-neutral-800">
            <input
              type="checkbox"
              className="h-4 w-4 accent-black"
              {...register("featured")}
            />
            Featured
          </label>
        </div>
      </Section>

      {/* ---------- Reviews ---------- */}
      <Section title="Reviews">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            id="rating"
            label="Rating (0-5)"
            error={errors.rating?.message}
          >
            <input
              id="rating"
              type="number"
              step="0.1"
              className={inputClass}
              {...register("rating", {
                valueAsNumber: true,
                min: { value: 0, message: "Rating must be at least 0" },
                max: { value: 5, message: "Rating can be at most 5" },
              })}
            />
          </Field>

          <Field
            id="reviews-count"
            label="Number of reviews"
            error={errors.reviewsCount?.message}
          >
            <input
              id="reviews-count"
              type="number"
              min={0}
              className={inputClass}
              {...register("reviewsCount", { valueAsNumber: true })}
            />
          </Field>
        </div>
      </Section>

      {/* ---------- Contact ---------- */}
      <Section title="Contact">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field id="phone" label="Phone">
            <input
              id="phone"
              type="tel"
              className={inputClass}
              {...register("phone")}
            />
          </Field>

          <Field id="email" label="Email">
            <input
              id="email"
              type="email"
              className={inputClass}
              {...register("email")}
            />
          </Field>
        </div>

        <Field id="website" label="Website">
          <input
            id="website"
            type="url"
            placeholder="https://"
            className={inputClass}
            {...register("website")}
          />
        </Field>
      </Section>

      {/* ---------- Images ---------- */}
      <Section title="Images">
        <div className="flex flex-col gap-1">
          {/* Edit page only: the images already saved on the server */}
          {defaultValues?.images?.length ? (
            <div className="flex flex-wrap gap-2">
              {defaultValues.images.map((url) => (
                <img
                  key={url}
                  src={url}
                  alt="Current hotel image"
                  className="h-16 w-16 rounded-lg object-cover"
                />
              ))}
            </div>
          ) : null}
          <input
            id="image"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            multiple
            className={inputClass}
            {...register("images", {
              // required on Add only; on Edit the user may keep the old images
              required: defaultValues
                ? false
                : "At least one image is required",
              // server limits: max 10 files, 5 MB each
              validate: (files) => {
                // nothing picked (allowed on Edit); "required" decides if that's OK
                if (!files || files.length === 0) return true;
                if (files.length > 10) {
                  return `You can upload up to 10 images`;
                }
                if (
                  Array.from(files).some((file) => file.size > 5 * 1024 * 1024)
                ) {
                  return "Each image must be 5 MB or smaller";
                }
                return true;
              },
            })}
          />
          {defaultValues && (
            <p className="text-xs text-neutral-500">
              New images are added to the current ones.
            </p>
          )}
          {errors.images && (
            <p className={errorClass}>{errors.images.message}</p>
          )}
        </div>
      </Section>

      {/* disabled while saving; the text changes for Add vs Edit */}
      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded-full bg-black py-2.5 font-medium text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isPending ? "Saving..." : defaultValues ? "Save Changes" : "Add Hotel"}
      </button>
    </form>
  );
}
