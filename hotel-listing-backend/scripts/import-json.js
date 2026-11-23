// One-time import: data/db.json -> PostgreSQL
require("dotenv").config({ quiet: true });
const fs = require("fs");
const path = require("path");
const { pool } = require("../src/db");

const data = JSON.parse(
  fs.readFileSync(path.join(__dirname, "..", "data", "db.json"), "utf8"),
);

// http://localhost:4000/uploads/x.jpg -> /uploads/x.jpg (same idea as toStoredImagePath)
function toStoredImagePath(value) {
  if (typeof value !== "string" || !value) return value;
  try {
    const url = new URL(value);
    if (url.pathname.startsWith("/uploads/")) return url.pathname;
  } catch {
    /* already relative */
  }
  return value;
}

// Table name -> its id sequence needs resetting after inserting explicit ids
const TABLES = ["users", "hotels", "bookings"];

async function run() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // 1. users first (hotels and bookings point at them)
    for (const u of data.users) {
      await client.query(
        `INSERT INTO users (id, email, name, password, role, created_at)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [u.id, u.email, u.name, u.password, u.role, u.createdAt],
      );
    }

    // 2. hotels
    for (const h of data.hotels) {
      const images = (
        h.images?.length ? h.images : h.image ? [h.image] : []
      ).map(toStoredImagePath);
      await client.query(
        `INSERT INTO hotels (
           id, user_id, name, description, property_type, stars,
           address, city, state, country, zip_code, latitude, longitude,
           price, currency, discount, rooms, max_guests, bedrooms, bathrooms,
           amenities, check_in, check_out, cancellation_policy,
           available, featured, rating, reviews_count,
           phone, email, website, images, created_at, updated_at
         ) VALUES (
           $1, $2, $3, $4, $5, $6,
           $7, $8, $9, $10, $11, $12, $13,
           $14, $15, $16, $17, $18, $19, $20,
           $21, $22, $23, $24,
           $25, $26, $27, $28,
           $29, $30, $31, $32, $33, $34
         )`,
        [
          h.id,
          h.userId,
          h.name,
          h.description ?? null,
          h.propertyType ?? null,
          h.stars ?? null,
          h.address ?? null,
          h.city ?? null,
          h.state ?? null,
          h.country ?? null,
          h.zipCode ?? null,
          h.latitude ?? null,
          h.longitude ?? null,
          h.price ?? null,
          h.currency ?? "INR",
          h.discount ?? 0,
          h.rooms ?? null,
          h.maxGuests ?? null,
          h.bedrooms ?? null,
          h.bathrooms ?? null,
          h.amenities ?? [],
          h.checkIn ?? null,
          h.checkOut ?? null,
          h.cancellationPolicy ?? null,
          h.available ?? true,
          h.featured ?? false,
          h.rating ?? null,
          h.reviewsCount ?? 0,
          h.phone ?? null,
          h.email ?? null,
          h.website ?? null,
          images,
          h.createdAt,
          h.updatedAt ?? h.createdAt,
        ],
      );
    }

    // 3. bookings
    for (const b of data.bookings) {
      await client.query(
        `INSERT INTO bookings (
           id, hotel_id, traveler_id, manager_id, name, email, contact_info,
           hotel_name, hotel_image, check_in, check_out, guests, total_price,
           status, created_at, updated_at
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,
        [
          b.id,
          b.hotelId,
          b.travelerId,
          b.managerId,
          b.name,
          b.email,
          b.contactInfo,
          b.hotelName,
          toStoredImagePath(b.hotelImage ?? null),
          b.checkIn,
          b.checkOut,
          b.guests,
          b.totalPrice,
          b.status,
          b.createdAt,
          b.updatedAt ?? b.createdAt,
        ],
      );
    }

    // 4. move each id counter past the highest imported id
    for (const table of TABLES) {
      await client.query(
        `SELECT setval(
           pg_get_serial_sequence('${table}', 'id'),
           COALESCE((SELECT MAX(id) FROM ${table}), 1),
           (SELECT COUNT(*) > 0 FROM ${table})
         )`,
      );
    }

    await client.query("COMMIT");
    console.log(
      `Imported ${data.users.length} users, ${data.hotels.length} hotels, ${data.bookings.length} bookings`,
    );
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Import failed, nothing was saved:", err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

run();
