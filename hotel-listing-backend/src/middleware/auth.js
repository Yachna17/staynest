const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";

function signToken(user) {
  return jwt.sign(
    { sub: String(user.id), email: user.email, role: user.role },
    JWT_SECRET,
    {
      expiresIn: JWT_EXPIRES_IN,
    },
  );
}

// Requires "Authorization: Bearer <accessToken>"
function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ message: "Missing token" });
  }
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.userId = Number(payload.sub);
    req.role = payload.role;
    next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

// Usage: requireRole("manager") or requireRole("traveler"), always after requireAuth
function requireRole(allowedRole) {
  return (req, res, next) => {
    if (req.role !== allowedRole) {
      return res
        .status(403)
        .json({ message: `Only a ${allowedRole} can do this` });
    }
    next();
  };
}

module.exports = { signToken, requireAuth, requireRole };
