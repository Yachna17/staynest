const express = require("express");
const multer = require("multer");
const storage = require("../storage");
const db = require("../db");
const { requireAuth, requireRole } = require("../middleware/auth");
const { buildHotelQuery, toHotel, pickFields } = require("../hotelQuery");
const { validateHotel } = require("../hotelValidation");

const router = express.Router();

// Only these types are accepted (SVG is deliberately excluded: it can contain scripts)
const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

// Max 5 MB per image, up to 10 images per request.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 10 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_MIME.has(file.mimetype)) return cb(null, true);
    cb(
      Object.assign(
        new Error("Only JPG, PNG, WebP or AVIF images are allowed"),
        { status: 400 },
      ),
    );
  },
}).fields([
  { name: "images", maxCount: 10 },
  { name: "image", maxCount: 10 },
]);

// multipart/form-data sends everything as strings — turn numbers, booleans and JSON back into values
function coerce(value) {
  if (Array.isArray(value)) return value.map(coerce);
  if (typeof value !== "string") return value;
  const v = value.trim();
  if (v === "true") return true;
  if (v === "false") return false;
  if (/^-?(0|[1-9]\d*)(\.\d+)?$/.test(v)) return Number(v);
  if (
    (v.startsWith("[") && v.endsWith("]")) ||
    (v.startsWith("{") && v.endsWith("}"))
  ) {
    try {
      return JSON.parse(v);
    } catch {
      /* keep as string */
    }
  }
  return value;
}

// Fields that always stay text, even when they look like numbers (e.g. zipCode "403001")
const TEXT_FIELDS = new Set([
  "name",
  "description",
  "address",
  "city",
  "state",
  "country",
  "zipCode",
  "phone",
  "checkIn",
  "checkOut",
]);

function parseBody(body = {}) {
  const out = {};
  for (const [k, v] of Object.entries(body)) {
    const key = k.replace(/\[\]$/, "");
    if (TEXT_FIELDS.has(key)) {
      out[key] = typeof v === "number" ? String(v) : v;
    } else {
      const value = coerce(v);
      out[key] = value === "" ? null : value; // "" on a number field = clear it
    }
  }
  return out;
}

function uploadedFiles(req) {
  const f = req.files || {};
  return [...(f.images || []), ...(f.image || [])];
}

const baseUrl = (req) => {
  const protocol = req.protocol;
  const host = req.get("host");

  return `${protocol}://${host}`;
};

const toUrlList = (v) =>
  (v == null || v === "" ? [] : Array.isArray(v) ? v : [v]).filter(
    (x) => typeof x === "string" && x,
  );

// Convert old absolute localhost image URLs into relative paths.
// External image URLs are preserved.
function toStoredImagePath(value) {
  if (typeof value !== "string" || !value) return value;

  try {
    const url = new URL(value);

    if (url.pathname.startsWith("/uploads/")) {
      return url.pathname;
    }
  } catch {
    // Already a relative path
  }

  return value;
}

// Generate image URLs using the host that made the API request.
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
    // Relative image path
  }

  if (pathname.startsWith("/uploads/")) {
    return `${baseUrl(req)}${pathname}`;
  }

  return value;
}

// Normalize the hotel response without changing other fields.
function serializeHotel(req, hotel) {
  const images = toUrlList(hotel.images ?? hotel.image).map((img) =>
    getImageUrl(req, img),
  );

  return {
    ...hotel,
    images,
    image: getImageUrl(req, hotel.image || hotel.images?.[0] || null),
  };
}

// GET /hotels — public, supports filter / search / sort / pagination
router.get("/", async (req, res, next) => {
  try {
    const { whereSql, orderSql, params, pagination } = buildHotelQuery(
      req.query,
    );

    // total number of matches (::int because COUNT returns a string otherwise)
    const countResult = await db.query(
      `SELECT COUNT(*)::int AS total FROM hotels ${whereSql}`,
      params,
    );
    const total = countResult.rows[0].total;

    let sql = `SELECT * FROM hotels ${whereSql} ${orderSql}`;
    const listParams = [...params];
    let meta = { total, page: null, limit: null, pages: null };

    if (pagination) {
      const { page, limit } = pagination;
      listParams.push(limit, (page - 1) * limit);
      sql += ` LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`;
      meta = { total, page, limit, pages: Math.ceil(total / limit) };
    }

    const result = await db.query(sql, listParams);

    res.set("X-Total-Count", String(meta.total));
    if (meta.page) {
      // keep your existing Link header block here, unchanged
    }
    res.json(result.rows.map((row) => serializeHotel(req, toHotel(row))));
  } catch (err) {
    next(err);
  }
});

// GET /hotels/:id — public
router.get("/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id))
      return res.status(404).json({ message: "Hotel not found" });

    const result = await db.query(
      `SELECT h.*, u.name AS manager_name, u.phone AS manager_phone
       FROM hotels h
       LEFT JOIN users u ON u.id = h.user_id
       WHERE h.id = $1`,
      [id],
    );
    const row = result.rows[0];
    if (!row) return res.status(404).json({ message: "Hotel not found" });

    res.json({
      ...serializeHotel(req, toHotel(row)),
      managerName: row.manager_name ?? null,
      managerPhone: row.manager_phone ?? null,
    });
  } catch (err) {
    next(err);
  }
});

// POST /hotels — auth, body must include userId (must be the logged-in user)
router.post(
  "/",
  requireAuth,
  requireRole("manager"),
  upload,
  async (req, res, next) => {
    try {
      const body = parseBody(req.body);
      if (
        body.userId === undefined ||
        body.userId === null ||
        body.userId === ""
      ) {
        return res.status(400).json({ message: "userId is required" });
      }
      if (Number(body.userId) !== req.userId) {
        return res
          .status(403)
          .json({ message: "userId must match the logged-in user" });
      }
      validateHotel(body);

      // validate the fields first, so nothing is saved to disk if the body is bad
      const fields = pickFields(body);

      const images = toUrlList(body.images ?? body.image).map(
        toStoredImagePath,
      );
      images.push(...(await storage.saveImages(uploadedFiles(req))));

      const columns = ["user_id", ...fields.map(([col]) => col), "images"];
      const values = [req.userId, ...fields.map(([, val]) => val), images];
      const placeholders = values.map((_, i) => `$${i + 1}`);

      // column names come from the whitelist, values go through placeholders
      const result = await db.query(
        `INSERT INTO hotels (${columns.join(", ")})
         VALUES (${placeholders.join(", ")})
         RETURNING *`,
        values,
      );

      res.status(201).json(serializeHotel(req, toHotel(result.rows[0])));
    } catch (err) {
      next(err);
    }
  },
);

// PATCH /hotels/:id — auth + owner only (PUT behaves the same)
// Images: send `images` (list of existing URLs to keep) and/or upload new files; new files are appended.
async function editHotel(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id))
      return res.status(404).json({ message: "Hotel not found" });

    const found = await db.query("SELECT * FROM hotels WHERE id = $1", [id]);
    const existing = found.rows[0];
    if (!existing) return res.status(404).json({ message: "Hotel not found" });
    if (existing.user_id !== req.userId) {
      return res
        .status(403)
        .json({ message: "You can only edit your own properties" });
    }

    const body = parseBody(req.body);
    validateHotel(body, { partial: true });
    const fields = pickFields(body); // validate before touching any files

    const keepGiven = body.images !== undefined || body.image !== undefined;

    const newUrls = await storage.saveImages(uploadedFiles(req));

    const oldImages = toUrlList(existing.images).map(toStoredImagePath);
    const kept = keepGiven
      ? toUrlList(body.images ?? body.image).map(toStoredImagePath)
      : oldImages;
    const images = [...kept, ...newUrls];
    const removed = oldImages.filter((url) => !images.includes(url));

    // build: UPDATE hotels SET name = $1, price = $2, images = $3, updated_at = now() WHERE id = $4
    const sets = fields.map(([col], i) => `${col} = $${i + 1}`);
    const values = fields.map(([, val]) => val);
    sets.push(`images = $${values.length + 1}`);
    values.push(images);
    sets.push("updated_at = now()");
    values.push(id);

    const result = await db.query(
      `UPDATE hotels SET ${sets.join(", ")} WHERE id = $${values.length} RETURNING *`,
      values,
    );

    await storage.deleteImages(removed);
    res.json(serializeHotel(req, toHotel(result.rows[0])));
  } catch (err) {
    next(err);
  }
}
router.patch("/:id", requireAuth, requireRole("manager"), upload, editHotel);
router.put("/:id", requireAuth, requireRole("manager"), upload, editHotel);

// DELETE /hotels/:id — auth + owner only
router.delete(
  "/:id",
  requireAuth,
  requireRole("manager"),
  async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id))
        return res.status(404).json({ message: "Hotel not found" });

      const result = await db.withTransaction(async (client) => {
        const found = await client.query(
          "SELECT * FROM hotels WHERE id = $1 FOR UPDATE",
          [id],
        );
        const hotel = found.rows[0];
        if (!hotel) return null;
        if (hotel.user_id !== req.userId) return "forbidden";

        const active = await client.query(
          `SELECT 1 FROM bookings
         WHERE hotel_id = $1 AND status IN ('pending', 'confirmed') LIMIT 1`,
          [id],
        );
        if (active.rowCount > 0) return "activeBooking";

        await client.query("DELETE FROM hotels WHERE id = $1", [id]);
        return hotel;
      });

      if (!result) return res.status(404).json({ message: "Hotel not found" });
      if (result === "forbidden")
        return res
          .status(403)
          .json({ message: "You can only delete your own properties" });
      if (result === "activeBooking")
        return res
          .status(409)
          .json({ message: "This hotel has active bookings" });

      await storage.deleteImages(result.images);
      res.json({});
    } catch (err) {
      next(err);
    }
  },
);

module.exports = router;
