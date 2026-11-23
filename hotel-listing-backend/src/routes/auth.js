const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../db");
const { signToken } = require("../middleware/auth");

const router = express.Router();

// DB row (snake_case, has password) -> API user (camelCase, no password)
const toUser = (row) => ({
  id: row.id,
  email: row.email,
  name: row.name,
  role: row.role,
  createdAt: row.created_at,
});

router.post("/register", async (req, res, next) => {
  try {
    const { email, password, name, role } = req.body || {};
    if (!email || !password || !name || !role) {
      return res
        .status(400)
        .json({ message: "email, password, name and role are required" });
    }
    if (String(password).length < 4) {
      return res.status(400).json({ message: "Password is too short" });
    }
    if (role !== "traveler" && role !== "manager") {
      return res
        .status(400)
        .json({ message: "Role can only be traveler or manager" });
    }

    const normalized = String(email).trim().toLowerCase();
    const hash = await bcrypt.hash(String(password), 10);

    let row;
    try {
      const result = await db.query(
        `INSERT INTO users (email, name, password, role)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [normalized, String(name).trim(), hash, role],
      );
      row = result.rows[0];
    } catch (err) {
      // 23505 = unique_violation (the email already exists)
      if (err.code === "23505") {
        return res.status(400).json({ message: "Email already exists" });
      }
      throw err;
    }

    const user = toUser(row);
    res.status(201).json({ accessToken: signToken(user), user });
  } catch (err) {
    next(err);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "email and password are required" });
    }

    const result = await db.query("SELECT * FROM users WHERE email = $1", [
      String(email).trim().toLowerCase(),
    ]);
    const row = result.rows[0];

    if (!row || !(await bcrypt.compare(String(password), row.password))) {
      return res.status(400).json({ message: "Incorrect email or password" });
    }

    const user = toUser(row);
    res.json({ accessToken: signToken(user), user });
  } catch (err) {
    next(err);
  }
});

module.exports = { router };
