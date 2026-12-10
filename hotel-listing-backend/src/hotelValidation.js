const badRequest = (message) =>
  Object.assign(new Error(message), { status: 400 });

const REQUIRED_TEXT = ["name", "description", "address", "city"];
const REQUIRED_INT = { price: 1, rooms: 1 }; // field -> minimum value

// partial = true (PATCH): only check the fields that were actually sent
function validateHotel(body, { partial = false } = {}) {
  for (const key of REQUIRED_TEXT) {
    if (partial && body[key] === undefined) continue;
    if (typeof body[key] !== "string" || !body[key].trim()) {
      throw badRequest(`${key} is required`);
    }
  }
  for (const [key, min] of Object.entries(REQUIRED_INT)) {
    if (partial && body[key] === undefined) continue;
    if (!Number.isInteger(body[key]) || body[key] < min) {
      throw badRequest(`${key} must be a whole number of at least ${min}`);
    }
  }
}

module.exports = { validateHotel };
