// A hotel exactly as the API returns it
// Only the fields the form requires are non-optional; the rest may be missing on older hotels.
export interface Hotel {
  id: number;
  userId: number; // id of the user who owns this hotel
  name: string;
  city: string;
  address: string;
  price: number; // price per night
  rooms: number;
  description: string;
  images: string[]; // full URLs from the server
  image: string | null; // first image, set by the server

  // Basic
  propertyType: string; // hotel, resort, villa, apartment, hostel, guest-house
  stars: number; // 1-5

  // Location
  state: string;
  country: string;
  zipCode: string;
  latitude: number;
  longitude: number;

  // Price & rooms
  currency: string;
  discount?: number; // percent off
  maxGuests: number;
  bedrooms: number;
  bathrooms: number;

  // Features
  amenities: string[];
  checkIn: string; // "14:00"
  checkOut: string; // "11:00"
  cancellationPolicy: string;
  available: boolean;
  featured: boolean;

  // Reviews
  rating?: number; // 0-5
  reviewsCount?: number;

  // Contact
  phone: string;
  email: string;
  website?: string;

  managerName: string | null; // added by the API on GET /hotels/:id
  managerPhone?: string | null; // added by the API on GET /hotels/:id
}
