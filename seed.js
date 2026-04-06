// Run this once to populate your database with sample data
// Command: node seed.js

import bcrypt from "bcryptjs";
import { v4 as uuidv4 } from "uuid";
import mysql from "mysql2/promise";
import dotenv from "dotenv";
dotenv.config();

const pool = await mysql.createPool({
  host:     process.env.DB_HOST     || "localhost",
  port:     process.env.DB_PORT     || 3306,
  user:     process.env.DB_USER     || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME     || "cabtoflight",
});

// ── Sample users ──────────────────────────────────────────────────────────────
// all have password: test1234
const password = await bcrypt.hash("test1234", 12);

const users = [
  { id: uuidv4(), full_name: "Arjun Mehta",        email: "arjun.mehta@learner.manipal.edu",        phone: "9876543210" },
  { id: uuidv4(), full_name: "Priya Sharma",        email: "priya.sharma@learner.manipal.edu",        phone: "9123456789" },
  { id: uuidv4(), full_name: "Rohan Das",           email: "rohan.das@learner.manipal.edu",           phone: "8765432109" },
  { id: uuidv4(), full_name: "Sneha Pillai",        email: "sneha.pillai@learner.manipal.edu",        phone: "9988776655" },
  { id: uuidv4(), full_name: "Vikram Nair",         email: "vikram.nair@learner.manipal.edu",         phone: "7012345678" },
  { id: uuidv4(), full_name: "Aisha Khan",          email: "aisha.khan@learner.manipal.edu",          phone: "8123409876" },
];

console.log("Inserting users...");
for (const user of users) {
  await pool.execute(
    "INSERT IGNORE INTO users (id, full_name, email, phone, password) VALUES (?, ?, ?, ?, ?)",
    [user.id, user.full_name, user.email, user.phone, password]
  );
  console.log(`  ✓ ${user.full_name}`);
}

// ── Fetch inserted user IDs ───────────────────────────────────────────────────
const [insertedUsers] = await pool.execute("SELECT id, full_name FROM users");
const [u1, u2, u3, u4, u5, u6] = insertedUsers;

// ── Sample rides ──────────────────────────────────────────────────────────────
const rides = [
  {
    id:              uuidv4(),
    user_id:         u1.id,
    flight_number:   "AI302",
    departure_date:  "2026-04-10",
    departure_time:  "05:45:00",
    leave_campus_at: "03:00:00",
    pool_size:       4,
    filled_seats:    2,
    status:          "open",
    note:            "Will wait at main gate",
  },
  {
    id:              uuidv4(),
    user_id:         u2.id,
    flight_number:   "6E201",
    departure_date:  "2026-04-12",
    departure_time:  "08:10:00",
    leave_campus_at: "05:30:00",
    pool_size:       4,
    filled_seats:    3,
    status:          "open",
    note:            null,
  },
  {
    id:              uuidv4(),
    user_id:         u3.id,
    flight_number:   "IX2923",
    departure_date:  "2026-04-15",
    departure_time:  "10:25:00",
    leave_campus_at: "07:30:00",
    pool_size:       3,
    filled_seats:    1,
    status:          "open",
    note:            "Have heavy luggage",
  },
  {
    id:              uuidv4(),
    user_id:         u4.id,
    flight_number:   "SG412",
    departure_date:  "2026-04-18",
    departure_time:  "14:30:00",
    leave_campus_at: "12:00:00",
    pool_size:       4,
    filled_seats:    1,
    status:          "open",
    note:            "Girls only please",
  },
  {
    id:              uuidv4(),
    user_id:         u5.id,
    flight_number:   "AI805",
    departure_date:  "2026-04-20",
    departure_time:  "19:15:00",
    leave_campus_at: "16:30:00",
    pool_size:       4,
    filled_seats:    2,
    status:          "open",
    note:            null,
  },
  {
    id:              uuidv4(),
    user_id:         u6.id,
    flight_number:   null,
    departure_date:  "2026-04-22",
    departure_time:  "06:00:00",
    leave_campus_at: "03:30:00",
    pool_size:       2,
    filled_seats:    1,
    status:          "open",
    note:            "Early morning, need someone punctual",
  },
];

console.log("\nInserting rides...");
for (const ride of rides) {
  await pool.execute(
    `INSERT IGNORE INTO rides 
     (id, user_id, flight_number, departure_date, departure_time, leave_campus_at, pool_size, filled_seats, status, note)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [ride.id, ride.user_id, ride.flight_number, ride.departure_date, ride.departure_time,
     ride.leave_campus_at, ride.pool_size, ride.filled_seats, ride.status, ride.note]
  );
  console.log(`  ✓ ${ride.flight_number || "No flight"} on ${ride.departure_date}`);
}

console.log("\n✅ Database seeded successfully!");
console.log("\nAll users have password: test1234");
console.log("Login with any of these emails:");
users.forEach(u => console.log(`  ${u.email}`));

pool.end();