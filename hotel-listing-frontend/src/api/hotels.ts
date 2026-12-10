import type { Hotel } from "../types/Hotel";
import type { HotelFormValues } from "../types/HotelFormValues";

// All hotel API calls. Reads are used with useQuery, changes with useMutation.
// Protected requests (add, edit, delete) send the JWT token in the Authorization header.

// The API takes multipart/form-data so images can be uploaded.
// Every file goes under the same "images" key.
function buildHotelFormData(
  data: HotelFormValues,
  { clearEmpty = false } = {},
): FormData {
  const form = new FormData();

  // Text fields: always sent, so on Edit a cleared field is saved as empty.
  const textFields = [
    "name",
    "description",
    "propertyType",
    "address",
    "city",
    "state",
    "country",
    "zipCode",
    "currency",
    "checkIn",
    "checkOut",
    "cancellationPolicy",
    "phone",
    "email",
    "website",
  ] as const;
  for (const key of textFields) {
    form.append(key, data[key] ?? "");
  }

  // Number fields: an empty optional input gives NaN, so those are skipped
  // (the server would otherwise store an empty string where a number is expected).
  const numberFields = [
    "price",
    "rooms",
    "stars",
    "latitude",
    "longitude",
    "discount",
    "maxGuests",
    "bedrooms",
    "bathrooms",
    "rating",
    "reviewsCount",
  ] as const;
  for (const key of numberFields) {
    const value = data[key];
    if (typeof value === "number" && !Number.isNaN(value)) {
      form.append(key, String(value));
    } else if (clearEmpty) {
      form.append(key, ""); // server stores NULL
    }
  }

  // Booleans go as "true" / "false"; the server turns them back into booleans.
  form.append("available", String(Boolean(data.available)));
  form.append("featured", String(Boolean(data.featured)));

  // Arrays go as JSON. An empty array "[]" clears the amenities on Edit.
  // (RHF can return false/undefined instead of [] when nothing is checked.)
  const amenities = Array.isArray(data.amenities) ? data.amenities : [];
  form.append("amenities", JSON.stringify(amenities));

  // On Edit with no new files nothing is appended under "images",
  // so the server keeps the old images (an empty value would delete them all).
  if (data.images) {
    for (const file of Array.from(data.images)) {
      form.append("images", file);
    }
  }
  return form;
}

// GET /hotels -> every hotel (landing page)
export const getHotels = async (q = ""): Promise<Hotel[]> => {
  const qs = new URLSearchParams();
  if (q) qs.set("q", q);
  const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/hotels?${qs}`);
  if (!res.ok) throw new Error(`Failed to fetch hotels (status ${res.status})`);
  return res.json();
};

// GET /hotels?userId=3 -> only the hotels of one user (dashboard)
export const getHotelsByUser = async (id: number, q = ""): Promise<Hotel[]> => {
  const qs = new URLSearchParams({ userId: String(id) });
  if (q) qs.set("q", q);
  const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/hotels?${qs}`);
  if (!res.ok) throw new Error(`Failed to fetch hotels (status ${res.status})`);
  return res.json();
};

// DELETE /hotels/:id -> only the owner can delete
export const deleteHotel = async (id: number, token: string): Promise<void> => {
  const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/hotels/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`Failed to delete hotel (status ${res.status})`);
  return res.json();
};

// POST /hotels -> the API needs userId in the body and it must match the logged-in user
export const createHotel = async (
  data: HotelFormValues,
  userId: number,
  token: string,
): Promise<Hotel> => {
  const form = buildHotelFormData(data);
  form.append("userId", String(userId));

  const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/hotels`, {
    method: "POST",
    // no Content-Type here: the browser sets it, including the multipart boundary
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  if (!res.ok) throw new Error(`Failed to create hotel (status ${res.status})`);
  return res.json();
};

// GET /hotels/:id -> one hotel (used to fill the edit form and the booking page)
export const getHotelById = async (id: number): Promise<Hotel> => {
  const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/hotels/${id}`);
  if (!res.ok) throw new Error(`Failed to fetch hotel (status ${res.status})`);
  return res.json();
};

// PATCH /hotels/:id -> only the fields we send are changed; new images are appended
export const updateHotel = async (
  data: HotelFormValues,
  id: number,
  token: string,
): Promise<Hotel> => {
  const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/hotels/${id}`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token}` },
    body: buildHotelFormData(data, { clearEmpty: true }),
  });
  if (!res.ok) throw new Error(`Failed to update hotel (status ${res.status})`);
  return res.json();
};
