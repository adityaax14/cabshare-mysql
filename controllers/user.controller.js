import db from "../db.js";

// ── GET CURRENT USER ──────────────────────────────────────────────────────────
export const getMe = async (req, res) => {
  try {
    // req.user is already set by middleware — no need to query again
    res.json(req.user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ── UPDATE PROFILE ────────────────────────────────────────────────────────────
export const updateProfile = async (req, res) => {
  try {
    const { full_name, phone } = req.body;
    const userId = req.user.id;

    await db.execute(
      "UPDATE users SET full_name = ?, phone = ? WHERE id = ?",
      [full_name, phone, userId]
    );

    const [rows] = await db.execute(
      "SELECT id, full_name, email, phone, created_at FROM users WHERE id = ?",
      [userId]
    );

    res.json(rows[0]);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};