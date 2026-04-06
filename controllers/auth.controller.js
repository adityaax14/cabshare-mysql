import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { v4 as uuidv4 } from "uuid";
import db from "../db.js";

const ALLOWED_DOMAIN = "@learner.manipal.edu";
const JWT_SECRET     = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";

// ── Helper: sign a JWT ────────────────────────────────────────────────────────
function signToken(userId) {
  return jwt.sign(
    { id: userId },      // payload — what we store in the token
    JWT_SECRET,          // secret key — used to sign + verify
    { expiresIn: JWT_EXPIRES_IN }
  );
}

// ── SIGNUP ────────────────────────────────────────────────────────────────────
export const signup = async (req, res) => {
  try {
    const { email, password, full_name, phone } = req.body;

    if (!email || !password || !full_name || !phone) {
      return res.status(400).json({ error: "All fields are required" });
    }

    if (!email.endsWith(ALLOWED_DOMAIN)) {
      return res.status(400).json({ error: `Only ${ALLOWED_DOMAIN} emails allowed` });
    }

    if (!/^\d{10}$/.test(phone)) {
      return res.status(400).json({ error: "Enter a valid 10-digit phone number" });
    }

    if (password.length < 8) {
      return res.status(400).json({ error: "Password must be at least 8 characters" });
    }

    // check if email already exists
    const [existing] = await db.execute(
      "SELECT id FROM users WHERE email = ?",
      [email]
    );

    if (existing.length > 0) {
      return res.status(400).json({ error: "An account with this email already exists" });
    }

    // hash the password — never store plain text
    // bcrypt automatically generates a salt and hashes the password
    // 12 = cost factor (higher = slower = more secure)
    const hashedPassword = await bcrypt.hash(password, 12);

    const userId = uuidv4();

    await db.execute(
      "INSERT INTO users (id, full_name, email, phone, password) VALUES (?, ?, ?, ?, ?)",
      [userId, full_name, email, phone, hashedPassword]
    );

    // fetch the created user (without password)
    const [rows] = await db.execute(
      "SELECT id, full_name, email, phone, created_at FROM users WHERE id = ?",
      [userId]
    );

    const token = signToken(userId);

    res.status(201).json({
      message:      "Account created",
      access_token: token,
      user:         rows[0],
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ── LOGIN ─────────────────────────────────────────────────────────────────────
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    // fetch user including password hash
    const [rows] = await db.execute(
      "SELECT * FROM users WHERE email = ?",
      [email]
    );

    if (rows.length === 0) {
      // don't reveal whether email exists — generic message
      return res.status(400).json({ error: "Invalid email or password" });
    }

    const user = rows[0];

    // compare entered password against stored hash
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(400).json({ error: "Invalid email or password" });
    }

    const token = signToken(user.id);

    // return user without password field
    const { password: _, ...userWithoutPassword } = user;

    res.json({
      message:      "Logged in",
      access_token: token,
      user:         userWithoutPassword,
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ── LOGOUT ────────────────────────────────────────────────────────────────────
// with JWT there's nothing to invalidate server-side —
// the frontend just deletes the token from localStorage
export const logout = (req, res) => {
  res.json({ message: "Logged out" });
};

// ── FORGOT PASSWORD ───────────────────────────────────────────────────────────
// simplified for local demo — just checks email exists and returns a reset token
// in production you'd email this token to the user
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    const [rows] = await db.execute(
      "SELECT id FROM users WHERE email = ?",
      [email]
    );

    // always return same message — don't reveal if email exists
    if (rows.length === 0) {
      return res.json({ message: "If that email exists, a reset link has been sent" });
    }

    // for local demo: generate a short-lived reset token
    const resetToken = jwt.sign(
      { id: rows[0].id, type: "reset" },
      JWT_SECRET,
      { expiresIn: "1h" }
    );

    // in production: email this token to the user
    // for local demo: return it in the response so you can test it
    res.json({
      message:     "Password reset token generated",
      reset_token: resetToken,  // in prod, this goes to email not response
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ── RESET PASSWORD ────────────────────────────────────────────────────────────
export const resetPassword = async (req, res) => {
  try {
    const { reset_token, password } = req.body;

    if (!reset_token || !password) {
      return res.status(400).json({ error: "Token and password are required" });
    }

    if (password.length < 8) {
      return res.status(400).json({ error: "Minimum 8 characters" });
    }

    // verify the reset token
    let decoded;
    try {
      decoded = jwt.verify(reset_token, JWT_SECRET);
    } catch {
      return res.status(401).json({ error: "Invalid or expired reset token" });
    }

    if (decoded.type !== "reset") {
      return res.status(401).json({ error: "Invalid token type" });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await db.execute(
      "UPDATE users SET password = ? WHERE id = ?",
      [hashedPassword, decoded.id]
    );

    res.json({ message: "Password updated successfully" });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};