// PostgreSQL connection pool, shared by all routes.
const { Pool, types } = require("pg");

// Postgres DATE (type id 1082) normally becomes a JS Date, which turns
// "2026-11-16" into a full timestamp in JSON. Keep it as a plain string.
types.setTypeParser(1082, (value) => value);

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// query("SELECT * FROM users WHERE id = $1", [1])
const query = (text, params) => pool.query(text, params);

// Runs fn(client) inside BEGIN / COMMIT. Any error rolls everything back.
async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { pool, query, withTransaction };
