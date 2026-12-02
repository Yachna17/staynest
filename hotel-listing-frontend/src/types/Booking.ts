import type { BookingStatus } from "./BookingStatus";

// A booking exactly as the API returns it
export interface Booking {
  id: number;
  hotelId: number;
  name: string; // traveler who booked
  email: string;
  contactInfo: string;
  hotelName: string;
  hotelImage: string | null;
  checkIn: string; // ISO date
  checkOut: string; // ISO date
  guests: number;
  totalPrice: number;
  status: BookingStatus;
}
