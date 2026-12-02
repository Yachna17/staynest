// The fields the Add / Edit form works with (no id or userId, the server sets those)
// Number inputs use valueAsNumber, so an empty optional number arrives as NaN.
export interface HotelFormValues {
  name: string;
  description: string;
  propertyType: string;
  stars?: number;

  address: string;
  city: string;
  state: string;
  country: string;
  zipCode: string;
  latitude?: number;
  longitude?: number;

  price: number;
  currency: string;
  discount?: number;
  rooms: number;
  maxGuests?: number;
  bedrooms?: number;
  bathrooms?: number;

  amenities: string[];
  checkIn: string;
  checkOut: string;
  cancellationPolicy: string;
  available: boolean;
  featured: boolean;

  rating?: number;
  reviewsCount?: number;

  phone: string;
  email: string;
  website: string;

  images: FileList; // files picked in the form
}
