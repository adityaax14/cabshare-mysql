import { v4 as uuidv4 } from "uuid";
import db from "../db.js";

// ── CREATE RIDE ───────────────────────────────────────────────────────────────
export const createRide = async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      flight_number,
      departure_date,
      departure_time,
      leave_campus_at,
      pool_size,
      note,
    } = req.body;

    if (!departure_date || !departure_time || !leave_campus_at || !pool_size) {
      return res.status(400).json({ error: "Date, flight time, leave time and pool size are required" });
    }

    if (pool_size < 2 || pool_size > 10) {
      return res.status(400).json({ error: "Pool size must be between 2 and 10" });
    }

    // check for duplicate open ride on same date
    const [existing] = await db.execute(
      `SELECT id FROM rides 
       WHERE user_id = ? AND departure_date = ? AND status = 'open'`,
      [userId, departure_date]
    );

    if (existing.length > 0) {
      return res.status(400).json({
        error: "You already have an open ride for this date. Cancel it first.",
      });
    }

    const rideId = uuidv4();

    await db.execute(
      `INSERT INTO rides 
       (id, user_id, flight_number, departure_date, departure_time, leave_campus_at, pool_size, filled_seats, status, note)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1, 'open', ?)`,
      [rideId, userId, flight_number || null, departure_date, departure_time, leave_campus_at, parseInt(pool_size), note || null]
    );

    const [rows] = await db.execute("SELECT * FROM rides WHERE id = ?", [rideId]);

    res.status(201).json({ message: "Ride posted", ride: rows[0] });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ── GET ALL OPEN RIDES (today + future) ───────────────────────────────────────
export const getRides = async (req, res) => {
  try {
    const { date } = req.query;

    // CURDATE() returns today's date in MySQL
    let query = `
      SELECT 
        r.*,
        u.full_name,
        u.phone
      FROM rides r
      JOIN users u ON r.user_id = u.id
      WHERE r.status = 'open'
        AND r.departure_date >= CURDATE()
    `;

    const params = [];

    if (date) {
      query += " AND r.departure_date = ?";
      params.push(date);
    }

    query += " ORDER BY r.departure_date ASC, r.leave_campus_at ASC";

    const [rows] = await db.execute(query, params);

    // reshape to match Supabase format the frontend expects
    // frontend uses ride.profiles.full_name — keep same shape
    const rides = rows.map(row => ({
      ...row,
      profiles: {
        full_name: row.full_name,
        phone:     row.phone,
      },
    }));

    res.json(rides);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ── GET MY RIDES ──────────────────────────────────────────────────────────────
export const getMyRides = async (req, res) => {
  try {
    const [rows] = await db.execute(
      "SELECT * FROM rides WHERE user_id = ? ORDER BY departure_date ASC",
      [req.user.id]
    );

    res.json(rows);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ── UPDATE FILLED SEATS ───────────────────────────────────────────────────────
export const updateFilledSeats = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { filled_seats } = req.body;

    if (filled_seats === undefined || filled_seats === null) {
      return res.status(400).json({ error: "filled_seats is required" });
    }

    const [rows] = await db.execute(
      "SELECT user_id, pool_size, status FROM rides WHERE id = ?",
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: "Ride not found" });
    }

    const ride = rows[0];

    if (ride.user_id !== userId) {
      return res.status(403).json({ error: "You can only update your own rides" });
    }

    if (ride.status === "cancelled") {
      return res.status(400).json({ error: "Cannot update a cancelled ride" });
    }

    const newFilled = parseInt(filled_seats);

    if (newFilled < 1) {
      return res.status(400).json({ error: "Minimum 1 person (you)" });
    }

    if (newFilled > ride.pool_size) {
      return res.status(400).json({ error: `Cannot exceed pool size of ${ride.pool_size}` });
    }

    const newStatus = newFilled >= ride.pool_size ? "full" : "open";

    await db.execute(
      "UPDATE rides SET filled_seats = ?, status = ? WHERE id = ?",
      [newFilled, newStatus, id]
    );

    const [updated] = await db.execute("SELECT * FROM rides WHERE id = ?", [id]);

    res.json({ message: "Updated", ride: updated[0] });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ── CANCEL RIDE ───────────────────────────────────────────────────────────────
export const cancelRide = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const [rows] = await db.execute(
      "SELECT user_id FROM rides WHERE id = ?",
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: "Ride not found" });
    }

    if (rows[0].user_id !== userId) {
      return res.status(403).json({ error: "You can only cancel your own rides" });
    }

    await db.execute(
      "UPDATE rides SET status = 'cancelled' WHERE id = ?",
      [id]
    );

    res.json({ message: "Ride cancelled" });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};