// Builds SQL for GET /hotels and converts DB rows <-> API objects.

// API field name -> DB column. This is also the WHITELIST: only these names
// can ever reach the SQL text. Values always go through $1, $2... placeholders.
const COLUMNS = {
  id: "id",
  userId: "user_id",
  name: "name",
  description: "description",
  propertyType: "property_type",
  stars: "stars",
  address: "address",
  city: "city",
  state: "state",
  country: "country",
  zipCode: "zip_code",
  latitude: "latitude",
  longitude: "longitude",
  price: "price",
  currency: "currency",
  discount: "discount",
  rooms: "rooms",
  maxGuests: "max_guests",
  bedrooms: "bedrooms",
  bathrooms: "bathrooms",
  amenities: "amenities",
  checkIn: "check_in",
  checkOut: "check_out",
  cancellationPolicy: "cancellation_policy",
  available: "available",
  featured: "featured",
  rating: "rating",
  reviewsCount: "reviews_count",
  phone: "phone",
  email: "email",
  website: "website",
  createdAt: "created_at",
  updatedAt: "updated_at",
};

// Fields a client may never set directly
const READ_ONLY = new Set(["id", "userId", "createdAt", "updatedAt"]);

const NUMBER_FIELDS = new Set([
  "id",
  "userId",
  "stars",
  "latitude",
  "longitude",
  "price",
  "discount",
  "rooms",
  "maxGuests",
  "bedrooms",
  "bathrooms",
  "rating",
  "reviewsCount",
]);
const ARRAY_FIELDS = new Set(["amenities"]);

const RESERVED = new Set([
  "q",
  "search",
  "_sort",
  "sort",
  "_order",
  "order",
  "_page",
  "page",
  "_limit",
  "limit",
]);
const SQL_OPS = { gte: ">=", lte: "<=", gt: ">", lt: "<" };

// Searched by ?q= (the old code searched every field)
const SEARCH_SQL = `concat_ws(' ', name, description, property_type, address, city,
  state, country, zip_code, currency, cancellation_policy, phone, email, website,
  array_to_string(amenities, ' '))`;

const badRequest = (message) =>
  Object.assign(new Error(message), { status: 400 });
const toArr = (v) => (Array.isArray(v) ? v : [v]);
const escapeLike = (s) => s.replace(/[\\%_]/g, "\\$&");

function buildHotelQuery(query) {
  const params = [];
  const where = [];
  // pushes a value and returns its placeholder: $1, $2, ...
  const param = (value) => {
    params.push(value);
    return `$${params.length}`;
  };

  // ---- search ----
  const q = query.q ?? query.search;
  if (q)
    where.push(
      `${SEARCH_SQL} ILIKE ${param(`%${escapeLike(String(q).trim())}%`)}`,
    );

  // ---- filters ----
  for (const [rawKey, rawVal] of Object.entries(query)) {
    if (RESERVED.has(rawKey)) continue;

    const m = rawKey.match(/^(.+)_(gte|lte|gt|lt|ne|like)$/);
    const key = m ? m[1] : rawKey;
    const op = m ? m[2] : "eq";

    const column = COLUMNS[key];
    if (!column) throw badRequest(`Unknown field: ${key}`);

    const values = toArr(rawVal).map(String);
    const isNumber = NUMBER_FIELDS.has(key);

    if (
      isNumber &&
      op !== "like" &&
      values.some((v) => v.trim() === "" || Number.isNaN(Number(v)))
    ) {
      throw badRequest(`${key} must be a number`);
    }

    // amenities (a text[] column): match if ANY element equals ANY given value
    if (ARRAY_FIELDS.has(key)) {
      if (op !== "eq" && op !== "ne")
        throw badRequest(`${op} is not supported on ${key}`);
      const test = `EXISTS (SELECT 1 FROM unnest(${column}) AS a WHERE LOWER(a) = ANY(${param(values.map((v) => v.toLowerCase()))}))`;
      where.push(op === "eq" ? test : `NOT ${test}`);
      continue;
    }

    if (op === "like") {
      where.push(
        `${column}::text ILIKE ANY(${param(values.map((v) => `%${escapeLike(v)}%`))})`,
      );
    } else if (op === "eq" || op === "ne") {
      // repeated key = OR (?city=Goa&city=Jaipur)
      const test = isNumber
        ? `${column} = ANY(${param(values.map(Number))}::float8[])`
        : `LOWER(${column}::text) = ANY(${param(values.map((v) => v.toLowerCase()))})`;
      // COALESCE keeps rows where the column is NULL for "not equal", like the old code
      where.push(op === "eq" ? test : `NOT COALESCE(${test}, false)`);
    } else {
      // gte / lte / gt / lt: every given value must hold
      for (const v of values) {
        where.push(
          `${column} ${SQL_OPS[op]} ${param(isNumber ? Number(v) : v)}${isNumber ? "::float8" : ""}`,
        );
      }
    }
  }

  // ---- sorting ----
  const orderParts = [];
  const sort = query._sort ?? query.sort;
  if (sort) {
    const keys = String(sort).split(",");
    const orders = String(query._order ?? query.order ?? "").split(",");
    keys.forEach((raw, i) => {
      let key = raw.trim();
      let desc = (orders[i] || orders[0] || "asc").toLowerCase() === "desc";
      if (key.startsWith("-")) {
        key = key.slice(1);
        desc = true;
      }
      const column = COLUMNS[key];
      if (!column) throw badRequest(`Cannot sort by ${key}`);
      orderParts.push(`${column} ${desc ? "DESC" : "ASC"}`);
    });
  }
  orderParts.push("id ASC"); // tie-breaker: keeps page 1, 2, 3 stable

  // ---- pagination ----
  const page = query._page ?? query.page;
  const limitParam = query._limit ?? query.limit;
  const pagination =
    page || limitParam
      ? {
          page: Math.max(1, Number(page) || 1),
          limit: Math.max(1, Number(limitParam) || 10),
        }
      : null;

  return {
    whereSql: where.length ? `WHERE ${where.join(" AND ")}` : "",
    orderSql: `ORDER BY ${orderParts.join(", ")}`,
    params,
    pagination,
  };
}

// DB row (snake_case) -> API hotel (camelCase)
function toHotel(row) {
  const hotel = {};
  for (const [key, column] of Object.entries(COLUMNS)) {
    // NULL columns are left out, like missing fields in db.json. The React code
    // uses defaults such as `maxGuests = 2`, which only work for undefined, not null.
    if (row[column] !== null && row[column] !== undefined)
      hotel[key] = row[column];
  }
  hotel.images = row.images ?? [];
  hotel.image = hotel.images[0] ?? null;
  return hotel;
}

// Request body -> [[column, value], ...] for INSERT / UPDATE (whitelisted only)
function pickFields(body) {
  const out = [];
  for (const [key, column] of Object.entries(COLUMNS)) {
    if (READ_ONLY.has(key) || body[key] === undefined) continue;
    if (ARRAY_FIELDS.has(key) && !Array.isArray(body[key])) {
      throw badRequest(`${key} must be a list`);
    }
    out.push([column, body[key]]);
  }
  return out;
}

module.exports = { buildHotelQuery, toHotel, pickFields };
