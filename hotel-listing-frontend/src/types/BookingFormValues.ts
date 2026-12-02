// The fields the booking form works with. hotelId is added when the request is sent,
// and the server fills in the rest (name, email, hotel details, price, status).
export interface BookingFormValues {
  contactInfo: string;
  checkIn: string;
  checkOut: string;
  guests: number;
}
