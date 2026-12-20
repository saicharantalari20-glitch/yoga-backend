"use strict";

require("dotenv").config();

const crypto = require("crypto");
const express = require("express");
const cors = require("cors");

const db = require("./db");
const { isSmtpConfigured, sendBookingConfirmationEmail } = require("./mailer");

const app = express();
const PORT = Number(process.env.PORT) || 4000;
const CLEANUP_INTERVAL_MS = 30 * 1000;

/* --------------------------------------------------------------------------
   Middleware & CORS
   -------------------------------------------------------------------------- */
const configuredOrigins = String(process.env.FRONTEND_URL || "")
  .split(",")
  .map((o) => o.trim().replace(/\/+$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow non-browser tools (curl, Postman) or same-origin requests with no Origin header
      if (!origin) return callback(null, true);
      const cleanOrigin = origin.replace(/\/+$/, "");
      if (configuredOrigins.length === 0 || configuredOrigins.includes(cleanOrigin)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "x-admin-passcode"]
  })
);

app.use(express.json({ limit: "256kb" }));

/* --------------------------------------------------------------------------
   Helpers
   -------------------------------------------------------------------------- */
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ALLOWED_UPI_METHODS = new Set(["GPay", "PhonePe", "Paytm", "BHIM", "QR", "UPI ID"]);

function requireAdmin(req, res, next) {
  const expected = process.env.ADMIN_PASSCODE || "";
  if (!expected) {
    return res.status(503).json({
      error: "Admin API is disabled because ADMIN_PASSCODE is not configured in .env."
    });
  }

  const supplied = String(req.get("x-admin-passcode") || "");
  const expectedBuf = Buffer.from(expected, "utf8");
  const suppliedBuf = Buffer.from(supplied, "utf8");

  if (
    expectedBuf.length !== suppliedBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, suppliedBuf)
  ) {
    return res.status(401).json({ error: "Invalid or missing x-admin-passcode header." });
  }

  return next();
}

function normalizeUpiMethod(raw) {
  const val = String(raw || "").trim();
  if (!val) return "QR";
  for (const allowed of ALLOWED_UPI_METHODS) {
    if (allowed.toLowerCase() === val.toLowerCase()) return allowed;
  }
  return val.slice(0, 40);
}

/* --------------------------------------------------------------------------
   Health Check
   -------------------------------------------------------------------------- */
app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    service: "Prana & Clay Booking API",
    studioUpiId: process.env.STUDIO_UPI_ID || "pranaandclay@upi",
    smtpConfigured: isSmtpConfigured(),
    timestamp: new Date().toISOString()
  });
});

/* --------------------------------------------------------------------------
   1. Workshops & Schedule
   -------------------------------------------------------------------------- */
app.get("/api/workshops", (req, res) => {
  const { kind, mood, day, featured } = req.query;
  const featuredFilter =
    featured === "true" ? true : featured === "false" ? false : undefined;

  const workshops = db.listWorkshops({
    kind: kind ? String(kind) : undefined,
    mood: mood ? String(mood) : undefined,
    day: day ? String(day) : undefined,
    featured: featuredFilter
  });

  res.json({
    count: workshops.length,
    studioUpiId: process.env.STUDIO_UPI_ID || "pranaandclay@upi",
    workshops
  });
});

app.get("/api/workshops/:id", (req, res) => {
  const workshop = db.getWorkshopById(req.params.id);
  if (!workshop) {
    return res.status(404).json({ error: "Workshop or schedule slot not found." });
  }
  return res.json({ workshop });
});

/* --------------------------------------------------------------------------
   2. 15-Minute Seat-Hold System
   -------------------------------------------------------------------------- */
app.post("/api/holds", (req, res) => {
  const workshopId = String(req.body?.workshopId || req.body?.sessionId || "").trim();
  const mats = req.body?.mats ?? 1;

  if (!workshopId) {
    return res.status(400).json({ error: "workshopId is required." });
  }

  const result = db.createHold({ workshopId, mats });
  if (result.error) {
    return res.status(result.status).json({
      error: result.error,
      ...(result.availableMats !== undefined ? { availableMats: result.availableMats } : {})
    });
  }

  return res.status(201).json(result.data);
});

app.delete("/api/holds/:holdId", (req, res) => {
  const result = db.releaseHold(req.params.holdId);
  if (result.error) {
    return res.status(result.status).json({ error: result.error });
  }
  return res.json(result.data);
});

/* --------------------------------------------------------------------------
   3. Guest Booking & UPI Payment Verification
   -------------------------------------------------------------------------- */
app.post("/api/bookings", async (req, res) => {
  const {
    holdId,
    name,
    phone,
    email = "",
    mats,
    upiMethod,
    utr = "",
    status
  } = req.body || {};

  if (!holdId) {
    return res.status(400).json({ error: "holdId is required to confirm a booking." });
  }

  const cleanName = String(name || "").trim();
  if (cleanName.length < 2) {
    return res.status(400).json({ error: "Please provide a valid guest name." });
  }

  const cleanPhone = db.normalizePhone(phone);
  if (!/^\d{10}$/.test(cleanPhone)) {
    return res.status(400).json({ error: "Please provide a valid 10-digit phone/WhatsApp number." });
  }

  const cleanEmail = String(email || "").trim().toLowerCase();
  if (cleanEmail.length > 0 && !EMAIL_REGEX.test(cleanEmail)) {
    return res.status(400).json({ error: "Please provide a valid email address or leave it blank." });
  }

  const cleanUtr = String(utr || "").trim().replace(/\s+/g, "");
  if (cleanUtr.length > 0 && !/^[A-Za-z0-9]{8,24}$/.test(cleanUtr)) {
    return res.status(400).json({ error: "UTR reference must be 8–24 alphanumeric characters." });
  }

  const bookingStatus = status === "paid" ? "paid" : "pending_verification";

  const result = db.createBooking({
    holdId: String(holdId).trim(),
    name: cleanName,
    phone: cleanPhone,
    email: cleanEmail,
    mats,
    upiMethod: normalizeUpiMethod(upiMethod),
    utr: cleanUtr,
    status: bookingStatus
  });

  if (result.error) {
    return res.status(result.status).json({ error: result.error });
  }

  let emailResult = null;
  if (result.data.status === "paid" && result.data.email) {
    emailResult = await sendBookingConfirmationEmail(result.data);
  }

  return res.status(201).json({
    booking: result.data,
    emailNotification: emailResult
  });
});

app.get("/api/bookings", (req, res) => {
  const rawPhone = String(req.query.phone || "").trim();
  if (!rawPhone) {
    return res.status(400).json({ error: "Query parameter 'phone' is required." });
  }

  const normalized = db.normalizePhone(rawPhone);
  if (!/^\d{10}$/.test(normalized)) {
    return res.status(400).json({ error: "Please enter a valid 10-digit phone/WhatsApp number." });
  }

  const bookings = db.findBookingsByPhone(normalized);
  return res.json({
    phone: normalized,
    count: bookings.length,
    bookings
  });
});

app.post("/api/bookings/:id/verify-payment", async (req, res) => {
  const { utr, resend = false } = req.body || {};
  const result = db.updateBookingStatus(req.params.id, "paid", { utr });

  if (result.error) {
    return res.status(result.status).json({ error: result.error });
  }

  let emailResult = { sent: false, skipped: true, reason: "already_verified" };
  if (result.becamePaid || resend) {
    emailResult = await sendBookingConfirmationEmail(result.data);
  }

  return res.json({
    booking: result.data,
    emailNotification: emailResult
  });
});

/* --------------------------------------------------------------------------
   4. Admin Portal API (Passcode-Gated via x-admin-passcode)
   -------------------------------------------------------------------------- */
app.post("/api/admin/workshops", requireAdmin, (req, res) => {
  const { title, price } = req.body || {};
  if (!title || String(title).trim().length < 2) {
    return res.status(400).json({ error: "Workshop title is required." });
  }
  if (price === undefined || !Number.isFinite(Number(price)) || Number(price) < 0) {
    return res.status(400).json({ error: "A valid non-negative price is required." });
  }

  const result = db.createWorkshop(req.body);
  if (result.error) {
    return res.status(result.status).json({ error: result.error });
  }
  return res.status(201).json({ workshop: result.data });
});

app.put("/api/admin/workshops/:id", requireAdmin, (req, res) => {
  const result = db.updateWorkshop(req.params.id, req.body || {});
  if (result.error) {
    return res.status(result.status).json({ error: result.error });
  }
  return res.json({ workshop: result.data });
});

app.delete("/api/admin/workshops/:id", requireAdmin, (req, res) => {
  const result = db.archiveWorkshop(req.params.id);
  if (result.error) {
    return res.status(result.status).json({ error: result.error });
  }
  return res.json(result.data);
});

app.get("/api/admin/bookings", requireAdmin, (req, res) => {
  const statusFilter = req.query.status ? String(req.query.status) : undefined;
  const { bookings, summary } = db.listAllBookings({ status: statusFilter });
  return res.json({
    summary,
    count: bookings.length,
    bookings
  });
});

app.patch("/api/admin/bookings/:id/status", requireAdmin, async (req, res) => {
  const { status, utr } = req.body || {};
  if (!status) {
    return res.status(400).json({ error: "status is required (paid, pending_verification, or cancelled)." });
  }

  const result = db.updateBookingStatus(req.params.id, String(status), { utr });
  if (result.error) {
    return res.status(result.status).json({ error: result.error });
  }

  let emailResult = null;
  if (result.becamePaid) {
    emailResult = await sendBookingConfirmationEmail(result.data);
  }

  return res.json({
    booking: result.data,
    previousStatus: result.previousStatus,
    emailNotification: emailResult
  });
});

/* --------------------------------------------------------------------------
   404 & Error Handlers
   -------------------------------------------------------------------------- */
app.use("/api/*", (_req, res) => {
  res.status(404).json({ error: "API route not found." });
});

app.use((err, _req, res, _next) => {
  if (err && String(err.message || "").includes("CORS")) {
    return res.status(403).json({ error: err.message });
  }
  console.error("[server] Unhandled error:", err);
  return res.status(500).json({ error: "Internal server error." });
});

/* --------------------------------------------------------------------------
   Boot & Periodic 30s Hold Cleanup
   -------------------------------------------------------------------------- */
db.ensureStoreFile();
db.cleanupExpiredHolds();

const cleanupTimer = setInterval(() => {
  const released = db.cleanupExpiredHolds();
  if (released > 0) {
    console.log(`[holds] Auto-released ${released} expired hold(s).`);
  }
}, CLEANUP_INTERVAL_MS);

// Do not keep process alive solely for cleanup timer on shutdown
cleanupTimer.unref();

app.listen(PORT, () => {
  console.log(`Prana & Clay backend running on http://localhost:${PORT}`);
  console.log(`Data store: ${db.STORE_PATH}`);
  console.log(`CORS allowed origins: ${configuredOrigins.length ? configuredOrigins.join(", ") : "any (set FRONTEND_URL in .env)"}`);
  console.log(`SMTP email confirmation: ${isSmtpConfigured() ? "configured" : "preview mode (console log only)"}`);
});
