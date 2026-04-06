import jwt from "jsonwebtoken";
import db from "../db.js";

const JWT_SECRET = process.env.JWT_SECRET;

export const protect = async (req, res, next) => {
  try {
    let token;

    // check Authorization: Bearer header (primary)
    if (req.headers.authorization?.startsWith("Bearer ")) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    // verify token signature and expiry
    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch (err) {
      if (err.name === "TokenExpiredError") {
        return res.status(401).json({ error: "Session expired. Please log in again." });
      }
      return res.status(401).json({ error: "Invalid token" });
    }

    // fetch user from DB to make sure they still exist
    const [rows] = await db.execute(
      "SELECT id, full_name, email, phone FROM users WHERE id = ?",
      [decoded.id]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: "User no longer exists" });
    }

    // attach user to request — available in all route handlers
    req.user = rows[0];
    next();

  } catch (err) {
    res.status(401).json({ error: "Unauthorized" });
  }
};