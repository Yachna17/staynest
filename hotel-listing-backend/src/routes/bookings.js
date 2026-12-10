const express = require("express");
const db = require("../db");
const { discountedPrice } = require("../pricing");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();

// Backend URL based on the address used to access the API.
const baseUrl = (req) => `${req.protocol}://${req.get("host")}`;

// Convert old localhost image URLs into relative paths.
// Leave external image URLs unchanged.
function toStoredImagePath(value) {
  if (typeof value !== "string" || !value) return value;

  try {
    const url = new URL(value);

    if (url.pathname.startsWith("/uploads/")) {
      return url.pathname;
    }
  } catch {
    // Already a relative path.
  }

  return value;
}

// Generate an image URL for the current request.
function getImageUrl(req, value) {
  if (typeof value !== "string" || !value) return value;

  let pathname = value;

  try {
    const url = new URL(value);

    if (!url.pathname.startsWith("/uploads/")) {
      return value;
    }

    pathname = url.pathname;
  } catch {
    // Relative path.
  }

  if (pathname.startsWith("/uploads/")) {
    return `${baseUrl(req)}${pathname}`;
  }

  return value;
}

// Convert booking image URL without modifying other booking fields.
function serializeBooking(req, booking) {
  return {
    ...booking,
    hotelImage: getImageUrl(req, booking.hotelImage),
  };
}

// DB row (snake_case) -> API booking (camelCase)
const toBooking = (row) => ({
  id: row.id,
  hotelId: row.hotel_id,
  travelerId: row.traveler_id,
  managerId: row.manager_id,
  name: row.name,
  email: row.email,
  contactInfo: row.contact_info,
  hotelName: row.hotel_name,
  hotelImage: row.hotel_image,
  checkIn: row.check_in,
  checkOut: row.check_out,
  guests: row.guests,
  totalPrice: row.total_price,
  status: row.status,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

function isValidDate(dateString) {
  if (typeof dateString !== "string") {
    return false;
  }

  // Require YYYY-MM-DD format
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    return false;
  }

  const date = new Date(`${dateString}T00:00:00.000Z`);

  // Check whether it is a real calendar date
  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === dateString
  );
}

const OVERLAP_MESSAGE =
  "You already have a booking request for overlapping dates at this hotel";

// POST /bookings — traveler only: request a stay, it starts as "pending"
router.post(
  "/",
  requireAuth,
  requireRole("traveler"),
  async (req, res, next) => {
    try {
      const { hotelId, checkIn, checkOut, guests } = req.body || {};
      if (!hotelId || !checkIn || !checkOut || !guests) {
        return res.status(400).json({
          message: "hotelId, checkIn, checkOut, guests are required",
        });
      }

      if (!isValidDate(checkIn) || !isValidDate(checkOut)) {
        return res.status(400).json({
          message:
            "Check-in and check-out must be valid dates in YYYY-MM-DD format",
        });
      }
      // YYYY-MM-DD texts can be compared directly; equal dates would be 0 nights
      if (checkOut <= checkIn) {
        return res.status(400).json({
          message: "Check-out must be after check-in",
        });
      }
      if (!Number.isInteger(Number(guests)) || Number(guests) < 1) {
        return res.status(400).json({
          message: "Guests must be a whole number of at least 1",
        });
      }

      // reject check-in dates in the past (compared in Indian time, as YYYY-MM-DD)
      const today = new Date().toLocaleDateString("en-CA", {
        timeZone: "Asia/Kolkata",
      });
      if (checkIn < today) {
        return res
          .status(400)
          .json({ message: "Check-in cannot be in the past" });
      }

      const nights = Math.round(
        (new Date(checkOut) - new Date(checkIn)) / 86_400_000,
      );

      const hotelId_ = Number.isInteger(Number(hotelId)) ? Number(hotelId) : 0;

      // Everything runs in ONE transaction so the availability check and the
      // insert can't be separated by another request.
      const result = await db.withTransaction(async (client) => {
        // FOR UPDATE locks this hotel row. A second request for the same hotel
        // waits here until we COMMIT, so two people can't both grab the last room.
        const hotelResult = await client.query(
          `SELECT id, user_id, name, price, discount, rooms, available, images
           FROM hotels WHERE id = $1 FOR UPDATE`,
          [hotelId_],
        );
        const hotel = hotelResult.rows[0];
        if (!hotel) return { status: 404, message: "Hotel not found" };
        if (hotel.price == null)
          return { status: 400, message: "This hotel has no price set" };
        if (!hotel.available)
          return {
            status: 409,
            message: "This hotel is not accepting bookings right now",
          };

        // This traveler can't hold two active bookings with overlapping dates
        // at the same hotel. It has to run here, after `hotel` is loaded.
        // Equal dates are fine: checking out on the 12th and in on the 12th doesn't overlap.
        const ownOverlap = await client.query(
          `SELECT 1 FROM bookings
           WHERE traveler_id = $1
             AND hotel_id = $2
             AND status IN ('pending', 'confirmed')
             AND check_in < $4
             AND check_out > $3
           LIMIT 1`,
          [req.userId, hotel.id, checkIn, checkOut],
        );
        if (ownOverlap.rowCount > 0) {
          return { status: 409, message: OVERLAP_MESSAGE };
        }

        // Count bookings (by anyone) that overlap the requested dates.
        // Two ranges overlap when each starts before the other ends.
        // Using < and > (not <= / >=) lets someone check in on the day another guest checks out.
        const overlap = await client.query(
          `SELECT COUNT(*)::int AS taken
           FROM bookings
           WHERE hotel_id = $1
             AND status IN ('pending', 'confirmed')
             AND check_in < $3
             AND check_out > $2`,
          [hotel.id, checkIn, checkOut],
        );
        if (overlap.rows[0].taken >= (hotel.rooms ?? 1)) {
          return {
            status: 409,
            message: "No rooms available for these dates. Try different dates.",
          };
        }

        const userResult = await client.query(
          "SELECT name, email, phone FROM users WHERE id = $1",
          [req.userId],
        );
        const user = userResult.rows[0];
        if (!user) return { status: 401, message: "User not found" };
        if (!user.phone)
          return {
            status: 400,
            message: "Add a phone number to your account before booking",
          };

        // price is calculated here, from the database, never from the client
        const nightly = discountedPrice(hotel.price, hotel.discount);

        const inserted = await client.query(
          `INSERT INTO bookings
             (hotel_id, traveler_id, manager_id, name, email,phone
              hotel_name, hotel_image, check_in, check_out, guests, total_price)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
           RETURNING *`,
          [
            hotel.id,
            req.userId,
            hotel.user_id,
            user.name,
            user.email,
            user.phone,
            hotel.name,
            toStoredImagePath(hotel.images?.[0] ?? null),
            checkIn,
            checkOut,
            Number(guests),
            nights * nightly,
          ],
        );
        return { booking: inserted.rows[0] };
      });

      if (result.message)
        return res.status(result.status).json({ message: result.message });

      res.status(201).json(serializeBooking(req, toBooking(result.booking)));
    } catch (err) {
      // 23P01 = exclusion_violation (the bookings_no_overlap constraint).
      // withTransaction already rolled back, so just send a clean 409.
      if (err.code === "23P01") {
        return res.status(409).json({ message: OVERLAP_MESSAGE });
      }
      next(err);
    }
  },
);

// GET /bookings — traveler: their own bookings, manager: bookings of their hotels (newest first)
router.get("/", requireAuth, async (req, res, next) => {
  try {
    // a manager sees bookings of their hotels, a traveler sees their own
    const column = req.role === "manager" ? "manager_id" : "traveler_id";
    const result = await db.query(
      `SELECT * FROM bookings WHERE ${column} = $1 ORDER BY id DESC`,
      [req.userId],
    );
    res.json(result.rows.map((row) => serializeBooking(req, toBooking(row))));
  } catch (err) {
    next(err);
  }
});

// PATCH /bookings/:id — manager: confirm or reject, traveler: cancel (pending bookings only)
router.patch("/:id", requireAuth, async (req, res, next) => {
  try {
    const { status } = req.body || {};

    if (!["confirmed", "rejected", "cancelled"].includes(status)) {
      return res.status(400).json({
        message: "status must be confirmed, rejected or cancelled",
      });
    }

    const id = Number(req.params.id);
    if (!Number.isInteger(id))
      return res.status(404).json({ message: "Booking not found" });

    // FOR UPDATE locks the row so two requests can't change the same booking at once
    const result = await db.withTransaction(async (client) => {
      const found = await client.query(
        "SELECT * FROM bookings WHERE id = $1 FOR UPDATE",
        [id],
      );
      const booking = found.rows[0];
      if (!booking) return "notFound";

      const isHotelManager =
        req.role === "manager" && booking.manager_id === req.userId;
      const isBookingTraveler =
        req.role === "traveler" && booking.traveler_id === req.userId;
      if (!isHotelManager && !isBookingTraveler) return "forbidden";

      // a manager can only confirm or reject, a traveler can only cancel
      if (isHotelManager && status === "cancelled") return "notAllowed";
      if (isBookingTraveler && status !== "cancelled") return "notAllowed";

      if (booking.status !== "pending") return "notPending";

      const updated = await client.query(
        "UPDATE bookings SET status = $1, updated_at = now() WHERE id = $2 RETURNING *",
        [status, id],
      );
      return updated.rows[0];
    });

    if (result === "notFound")
      return res.status(404).json({ message: "Booking not found" });
    if (result === "forbidden")
      return res
        .status(403)
        .json({ message: "You can only change your own bookings" });
    if (result === "notAllowed")
      return res
        .status(409)
        .json({ message: `You cannot set a booking to ${status}` });
    if (result === "notPending")
      return res
        .status(409)
        .json({ message: "Only pending bookings can be changed" });

    res.json(serializeBooking(req, toBooking(result)));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
