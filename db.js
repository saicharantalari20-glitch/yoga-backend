"use strict";

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const DATA_DIR = path.join(__dirname, "data");
const STORE_PATH = path.join(DATA_DIR, "store.json");
const HOLD_DURATION_MS = 15 * 60 * 1000;
const DEFAULT_MAX_MATS = 14;

/**
 * Seed data mirroring the frontend's 8 workshops (4 featured) and 12 weekly
 * schedule classes, plus one sample guest booking for immediate testing.
 */
function buildSeedData() {
  const now = new Date().toISOString();

  const workshops = [
    // Featured Workshops (4)
    {
      id: "ws-dawn-surya",
      kind: "workshop",
      featured: true,
      mood: "dawn",
      category: "Solar Vinyasa",
      title: "12 Rounds of Sunrise Surya",
      teacher: "Anjali Rao",
      day: "Sun",
      dateLabel: "Sun, 27 Dec",
      timeLabel: "6:30 AM – 8:30 AM",
      duration: "120 min",
      room: "Terracotta Hall",
      level: "All Levels",
      maxMats: 14,
      price: 1200,
      emblem: "sun",
      description:
        "Refine alignment, drishti, and breath transitions across twelve meditative cycles of traditional Surya Namaskaram.",
      inclusions: [
        "Cork mat, bolsters & linen strap",
        "Warm ginger-tulsi herbal infusion",
        "Printed 12-pose home sequence card"
      ],
      archived: false,
      status: "active",
      createdAt: now,
      updatedAt: now
    },
    {
      id: "ws-forest-yin",
      kind: "workshop",
      featured: true,
      mood: "forest",
      category: "Yin & Fascia",
      title: "Forest Canopy Yin & Breath",
      teacher: "Kabir Menon",
      day: "Sat",
      dateLabel: "Sat, 2 Jan",
      timeLabel: "4:30 PM – 6:30 PM",
      duration: "120 min",
      room: "Moss Courtyard",
      level: "Gentle / All Levels",
      maxMats: 12,
      price: 1350,
      emblem: "leaf",
      description:
        "Long, unhurried floor holds targeting deep connective tissue, paired with quiet nasal pranayama among indoor ferns.",
      inclusions: [
        "Two buckwheat bolsters & wool blanket",
        "Eucalyptus-vetiver cool eye towel",
        "Guided 10-minute breathwork audio notes"
      ],
      archived: false,
      status: "active",
      createdAt: now,
      updatedAt: now
    },
    {
      id: "ws-evening-nidra",
      kind: "workshop",
      featured: true,
      mood: "evening",
      category: "Sound & Rest",
      title: "Twilight Yoga Nidra & Bowls",
      teacher: "Nandini Deshmukh",
      day: "Fri",
      dateLabel: "Fri, 8 Jan",
      timeLabel: "7:00 PM – 8:45 PM",
      duration: "105 min",
      room: "Dusk Clay Room",
      level: "Zero Experience Needed",
      maxMats: 14,
      price: 1500,
      emblem: "moon",
      description:
        "Drift into deep nervous-system rest beneath candlelit clay walls with hand-hammered bronze bowls and guided nidra.",
      inclusions: [
        "Plush savasana mat & lavender eye pillow",
        "Live bronze singing bowl sound bath",
        "Chamomile-cardamom tisane post session"
      ],
      archived: false,
      status: "active",
      createdAt: now,
      updatedAt: now
    },
    {
      id: "ws-ocean-flow",
      kind: "workshop",
      featured: true,
      mood: "ocean",
      category: "Fluid Movement",
      title: "Tidal Spine & Ocean Breath",
      teacher: "Rohan Kulkarni",
      day: "Sun",
      dateLabel: "Sun, 10 Jan",
      timeLabel: "9:00 AM – 11:00 AM",
      duration: "120 min",
      room: "Mist Studio",
      level: "Open / Intermediate",
      maxMats: 14,
      price: 1250,
      emblem: "wave",
      description:
        "Explore wavelike spinal articulation, hip spirals, and cooling sheetali breath patterns for effortless fluid flow.",
      inclusions: [
        "All props including wooden blocks",
        "Electrolyte coconut-mint refresher",
        "Post-class mobility checklist"
      ],
      archived: false,
      status: "active",
      createdAt: now,
      updatedAt: now
    },
    // Additional Workshops (4)
    {
      id: "ws-dawn-clay-breath",
      kind: "workshop",
      featured: false,
      mood: "dawn",
      category: "Pranayama",
      title: "Clay Vessel Breath & Mantra",
      teacher: "Anjali Rao",
      day: "Sat",
      dateLabel: "Sat, 16 Jan",
      timeLabel: "7:00 AM – 8:30 AM",
      duration: "90 min",
      room: "Terracotta Hall",
      level: "Beginners Welcome",
      maxMats: 12,
      price: 950,
      emblem: "sun",
      description:
        "Classical Nadi Shodhana, Brahmari humming, and soft morning chanting designed to cultivate clarity before the workday.",
      inclusions: [
        "Kapok meditation cushion & shawl",
        "Warm saffron-turmeric almond milk",
        "Take-home daily practice card"
      ],
      archived: false,
      status: "active",
      createdAt: now,
      updatedAt: now
    },
    {
      id: "ws-forest-grounding",
      kind: "workshop",
      featured: false,
      mood: "forest",
      category: "Somatic Hatha",
      title: "Roots, Balance & Standing",
      teacher: "Meera Shetty",
      day: "Sun",
      dateLabel: "Sun, 17 Jan",
      timeLabel: "8:00 AM – 10:00 AM",
      duration: "120 min",
      room: "Moss Courtyard",
      level: "All Levels",
      maxMats: 14,
      price: 1150,
      emblem: "leaf",
      description:
        "Build steady ankle strength, grounded feet, and calm equilibrium through classical standing asanas and slow transitions.",
      inclusions: [
        "Natural rubber mat & cork wedges",
        "Lemongrass herbal infusion",
        "Personal posture alignment notes"
      ],
      archived: false,
      status: "active",
      createdAt: now,
      updatedAt: now
    },
    {
      id: "ws-evening-restorative",
      kind: "workshop",
      featured: false,
      mood: "evening",
      category: "Restorative",
      title: "Candlelit Restorative Unwind",
      teacher: "Nandini Deshmukh",
      day: "Sat",
      dateLabel: "Sat, 23 Jan",
      timeLabel: "6:30 PM – 8:15 PM",
      duration: "105 min",
      room: "Dusk Clay Room",
      level: "Gentle / Recovery",
      maxMats: 10,
      price: 1400,
      emblem: "moon",
      description:
        "Five fully supported shapes held for 10 minutes each so shoulders, jaw, and lower back release deep tension.",
      inclusions: [
        "Full restorative bolster & chair setup",
        "Warm sandalwood towel finish",
        "Small-batch herbal sleep tea"
      ],
      archived: false,
      status: "active",
      createdAt: now,
      updatedAt: now
    },
    {
      id: "ws-ocean-core",
      kind: "workshop",
      featured: false,
      mood: "ocean",
      category: "Slow Power",
      title: "Buoyant Core & Backbends",
      teacher: "Rohan Kulkarni",
      day: "Sun",
      dateLabel: "Sun, 24 Jan",
      timeLabel: "9:30 AM – 11:30 AM",
      duration: "120 min",
      room: "Mist Studio",
      level: "Intermediate",
      maxMats: 12,
      price: 1300,
      emblem: "wave",
      description:
        "Develop quiet diaphragmatic support and shoulder opening to approach wheel, camel, and floating transitions safely.",
      inclusions: [
        "Cork blocks, strap & cotton blanket",
        "Chilled cucumber-basil tonic",
        "Step-by-step warm-up booklet"
      ],
      archived: false,
      status: "active",
      createdAt: now,
      updatedAt: now
    },
    // Weekly Schedule Drop-in Classes (12)
    {
      id: "sc-mon-dawn",
      kind: "class",
      featured: false,
      mood: "dawn",
      day: "Mon",
      dateLabel: "Monday",
      timeLabel: "6:45 AM",
      duration: "60 min",
      title: "Morning Surya & Flow",
      teacher: "Anjali Rao",
      category: "Vinyasa",
      room: "Terracotta Hall",
      level: "All Levels",
      maxMats: DEFAULT_MAX_MATS,
      price: 550,
      archived: false,
      status: "active",
      createdAt: now,
      updatedAt: now
    },
    {
      id: "sc-mon-eve",
      kind: "class",
      featured: false,
      mood: "evening",
      day: "Mon",
      dateLabel: "Monday",
      timeLabel: "6:30 PM",
      duration: "60 min",
      title: "Unwind & Hip Release",
      teacher: "Nandini Deshmukh",
      category: "Restorative",
      room: "Dusk Clay Room",
      level: "Gentle / All Levels",
      maxMats: DEFAULT_MAX_MATS,
      price: 550,
      archived: false,
      status: "active",
      createdAt: now,
      updatedAt: now
    },
    {
      id: "sc-tue-hatha",
      kind: "class",
      featured: false,
      mood: "forest",
      day: "Tue",
      dateLabel: "Tuesday",
      timeLabel: "7:30 AM",
      duration: "75 min",
      title: "Classical Grounded Hatha",
      teacher: "Meera Shetty",
      category: "Hatha",
      room: "Moss Courtyard",
      level: "All Levels",
      maxMats: DEFAULT_MAX_MATS,
      price: 600,
      archived: false,
      status: "active",
      createdAt: now,
      updatedAt: now
    },
    {
      id: "sc-tue-breath",
      kind: "class",
      featured: false,
      mood: "ocean",
      day: "Tue",
      dateLabel: "Tuesday",
      timeLabel: "5:45 PM",
      duration: "45 min",
      title: "Pranayama & Nervous System",
      teacher: "Kabir Menon",
      category: "Breathwork",
      room: "Mist Studio",
      level: "All Levels",
      maxMats: DEFAULT_MAX_MATS,
      price: 450,
      archived: false,
      status: "active",
      createdAt: now,
      updatedAt: now
    },
    {
      id: "sc-wed-vinyasa",
      kind: "class",
      featured: false,
      mood: "ocean",
      day: "Wed",
      dateLabel: "Wednesday",
      timeLabel: "6:45 AM",
      duration: "60 min",
      title: "Oceanic Slow Vinyasa",
      teacher: "Rohan Kulkarni",
      category: "Vinyasa",
      room: "Mist Studio",
      level: "All Levels",
      maxMats: DEFAULT_MAX_MATS,
      price: 550,
      archived: false,
      status: "active",
      createdAt: now,
      updatedAt: now
    },
    {
      id: "sc-wed-sound",
      kind: "class",
      featured: false,
      mood: "evening",
      day: "Wed",
      dateLabel: "Wednesday",
      timeLabel: "7:15 PM",
      duration: "60 min",
      title: "Midweek Singing Bowls",
      teacher: "Nandini Deshmukh",
      category: "Sound",
      room: "Dusk Clay Room",
      level: "All Levels",
      maxMats: DEFAULT_MAX_MATS,
      price: 700,
      archived: false,
      status: "active",
      createdAt: now,
      updatedAt: now
    },
    {
      id: "sc-thu-hatha",
      kind: "class",
      featured: false,
      mood: "dawn",
      day: "Thu",
      dateLabel: "Thursday",
      timeLabel: "7:00 AM",
      duration: "75 min",
      title: "Alignment & Prop Hatha",
      teacher: "Meera Shetty",
      category: "Hatha",
      room: "Terracotta Hall",
      level: "All Levels",
      maxMats: DEFAULT_MAX_MATS,
      price: 600,
      archived: false,
      status: "active",
      createdAt: now,
      updatedAt: now
    },
    {
      id: "sc-thu-rest",
      kind: "class",
      featured: false,
      mood: "forest",
      day: "Thu",
      dateLabel: "Thursday",
      timeLabel: "6:15 PM",
      duration: "60 min",
      title: "Deep Forest Yin",
      teacher: "Kabir Menon",
      category: "Restorative",
      room: "Moss Courtyard",
      level: "All Levels",
      maxMats: DEFAULT_MAX_MATS,
      price: 550,
      archived: false,
      status: "active",
      createdAt: now,
      updatedAt: now
    },
    {
      id: "sc-fri-breath",
      kind: "class",
      featured: false,
      mood: "dawn",
      day: "Fri",
      dateLabel: "Friday",
      timeLabel: "6:45 AM",
      duration: "45 min",
      title: "Sunrise Kapalabhati & Stillness",
      teacher: "Anjali Rao",
      category: "Breathwork",
      room: "Terracotta Hall",
      level: "All Levels",
      maxMats: DEFAULT_MAX_MATS,
      price: 450,
      archived: false,
      status: "active",
      createdAt: now,
      updatedAt: now
    },
    {
      id: "sc-fri-sound",
      kind: "class",
      featured: false,
      mood: "evening",
      day: "Fri",
      dateLabel: "Friday",
      timeLabel: "7:00 PM",
      duration: "75 min",
      title: "Friday Candlelit Sound Bath",
      teacher: "Nandini Deshmukh",
      category: "Sound",
      room: "Dusk Clay Room",
      level: "All Levels",
      maxMats: DEFAULT_MAX_MATS,
      price: 750,
      archived: false,
      status: "active",
      createdAt: now,
      updatedAt: now
    },
    {
      id: "sc-sat-flow",
      kind: "class",
      featured: false,
      mood: "ocean",
      day: "Sat",
      dateLabel: "Saturday",
      timeLabel: "8:00 AM",
      duration: "75 min",
      title: "Weekend Tidal Vinyasa",
      teacher: "Rohan Kulkarni",
      category: "Vinyasa",
      room: "Mist Studio",
      level: "All Levels",
      maxMats: DEFAULT_MAX_MATS,
      price: 650,
      archived: false,
      status: "active",
      createdAt: now,
      updatedAt: now
    },
    {
      id: "sc-sun-hatha",
      kind: "class",
      featured: false,
      mood: "forest",
      day: "Sun",
      dateLabel: "Sunday",
      timeLabel: "9:00 AM",
      duration: "75 min",
      title: "Sunday Gentle Hatha & Tea",
      teacher: "Kabir Menon",
      category: "Hatha",
      room: "Moss Courtyard",
      level: "All Levels",
      maxMats: DEFAULT_MAX_MATS,
      price: 650,
      archived: false,
      status: "active",
      createdAt: now,
      updatedAt: now
    }
  ];

  const bookings = [
    {
      bookingId: "PC-4812",
      workshopId: "ws-dawn-surya",
      kind: "workshop",
      sessionTitle: "12 Rounds of Sunrise Surya",
      dateLabel: "Sun, 27 Dec",
      timeLabel: "6:30 AM – 8:30 AM",
      room: "Terracotta Hall",
      teacher: "Anjali Rao",
      name: "Ananya Iyer",
      phone: "9876543210",
      email: "ananya@example.com",
      mats: 1,
      unitPrice: 1200,
      totalAmount: 1200,
      upiMethod: "GPay",
      utr: "435190284716",
      status: "paid",
      createdAt: "2026-12-18T09:15:00+05:30",
      verifiedAt: "2026-12-18T09:18:00+05:30"
    }
  ];

  return {
    meta: { schemaVersion: 1, createdAt: now },
    workshops,
    holds: [],
    bookings
  };
}

function ensureStoreFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    writeStore(buildSeedData());
  }
}

function readStore() {
  ensureStoreFile();
  const raw = fs.readFileSync(STORE_PATH, "utf8");
  const parsed = JSON.parse(raw);
  return {
    meta: parsed.meta || { schemaVersion: 1 },
    workshops: Array.isArray(parsed.workshops) ? parsed.workshops : [],
    holds: Array.isArray(parsed.holds) ? parsed.holds : [],
    bookings: Array.isArray(parsed.bookings) ? parsed.bookings : []
  };
}

function writeStore(data) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), "utf8");
  fs.renameSync(tmpPath, STORE_PATH);
}

function normalizePhone(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1);
  }
  return digits;
}

function slugifyId(prefix, title) {
  const slug = String(title || "session")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 28);
  const rand = crypto.randomBytes(2).toString("hex");
  return `${prefix}-${slug || "slot"}-${rand}`;
}

function generateBookingId(existingBookings) {
  const used = new Set(existingBookings.map((b) => b.bookingId));
  let id = "";
  do {
    const num = Math.floor(1000 + Math.random() * 9000);
    id = `PC-${num}`;
  } while (used.has(id));
  return id;
}

/**
 * Removes expired seat holds from storage.
 * Returns the number of holds released.
 */
function cleanupExpiredHolds() {
  const store = readStore();
  const nowMs = Date.now();
  const before = store.holds.length;
  store.holds = store.holds.filter((hold) => {
    const expiryMs = Date.parse(hold.expiresAt);
    return Number.isFinite(expiryMs) && expiryMs > nowMs;
  });
  const released = before - store.holds.length;
  if (released > 0) {
    writeStore(store);
  }
  return released;
}

function computeAvailability(store, workshop) {
  const maxMats = Math.max(0, Number(workshop.maxMats) || DEFAULT_MAX_MATS);
  const nowMs = Date.now();

  const bookedMats = store.bookings
    .filter((b) => b.workshopId === workshop.id && b.status !== "cancelled")
    .reduce((sum, b) => sum + (Number(b.mats) || 1), 0);

  const heldMats = store.holds
    .filter((h) => {
      const exp = Date.parse(h.expiresAt);
      return h.workshopId === workshop.id && Number.isFinite(exp) && exp > nowMs;
    })
    .reduce((sum, h) => sum + (Number(h.mats) || 1), 0);

  const availableMats = Math.max(0, maxMats - bookedMats - heldMats);
  return {
    ...workshop,
    maxMats,
    bookedMats,
    heldMats,
    availableMats
  };
}

function listWorkshops({ includeArchived = false, kind, mood, day, featured } = {}) {
  cleanupExpiredHolds();
  const store = readStore();
  return store.workshops
    .filter((ws) => {
      if (!includeArchived && ws.archived) return false;
      if (kind && ws.kind !== kind) return false;
      if (mood && ws.mood !== mood) return false;
      if (day && ws.day !== day) return false;
      if (typeof featured === "boolean" && Boolean(ws.featured) !== featured) return false;
      return true;
    })
    .map((ws) => computeAvailability(store, ws));
}

function getWorkshopById(id, { includeArchived = false } = {}) {
  cleanupExpiredHolds();
  const store = readStore();
  const ws = store.workshops.find((w) => w.id === id);
  if (!ws || (!includeArchived && ws.archived)) return null;
  return computeAvailability(store, ws);
}

function createHold({ workshopId, mats }) {
  cleanupExpiredHolds();
  const store = readStore();
  const workshop = store.workshops.find((w) => w.id === workshopId && !w.archived);
  if (!workshop) {
    return { error: "Workshop or class not found.", status: 404 };
  }

  const matCount = Number(mats);
  if (!Number.isInteger(matCount) || matCount < 1) {
    return { error: "mats must be a positive whole number.", status: 400 };
  }

  const live = computeAvailability(store, workshop);
  if (matCount > live.availableMats) {
    return {
      error: `Only ${live.availableMats} mat${live.availableMats === 1 ? "" : "s"} currently available.`,
      status: 409,
      availableMats: live.availableMats
    };
  }

  const nowMs = Date.now();
  const expiresMs = nowMs + HOLD_DURATION_MS;
  const hold = {
    holdId: `hold-${crypto.randomBytes(6).toString("hex")}`,
    workshopId: workshop.id,
    mats: matCount,
    createdAt: new Date(nowMs).toISOString(),
    expiresAt: new Date(expiresMs).toISOString()
  };

  store.holds.push(hold);
  writeStore(store);

  return {
    data: {
      holdId: hold.holdId,
      workshopId: workshop.id,
      sessionTitle: workshop.title,
      mats: hold.mats,
      unitPrice: workshop.price,
      totalAmount: workshop.price * hold.mats,
      expiresAt: hold.expiresAt,
      remainingSeconds: Math.ceil(HOLD_DURATION_MS / 1000),
      availableMats: live.availableMats - hold.mats
    }
  };
}

function releaseHold(holdId) {
  cleanupExpiredHolds();
  const store = readStore();
  const idx = store.holds.findIndex((h) => h.holdId === holdId);
  if (idx === -1) {
    return { error: "Hold not found or already expired.", status: 404 };
  }
  const [removed] = store.holds.splice(idx, 1);
  writeStore(store);

  const workshop = store.workshops.find((w) => w.id === removed.workshopId);
  const updatedAvailability = workshop ? computeAvailability(store, workshop) : null;

  return {
    data: {
      released: true,
      holdId: removed.holdId,
      workshopId: removed.workshopId,
      releasedMats: removed.mats,
      availability: updatedAvailability
        ? {
            maxMats: updatedAvailability.maxMats,
            bookedMats: updatedAvailability.bookedMats,
            heldMats: updatedAvailability.heldMats,
            availableMats: updatedAvailability.availableMats
          }
        : null
    }
  };
}

function createBooking({ holdId, name, phone, email, mats, upiMethod, utr, status }) {
  cleanupExpiredHolds();
  const store = readStore();

  const holdIdx = store.holds.findIndex((h) => h.holdId === holdId);
  if (holdIdx === -1) {
    return { error: "Seat hold is invalid or has expired. Please start a new hold.", status: 409 };
  }

  const hold = store.holds[holdIdx];
  const workshop = store.workshops.find((w) => w.id === hold.workshopId && !w.archived);
  if (!workshop) {
    store.holds.splice(holdIdx, 1);
    writeStore(store);
    return { error: "Workshop is no longer available.", status: 404 };
  }

  const requestedMats = mats !== undefined ? Number(mats) : hold.mats;
  if (!Number.isInteger(requestedMats) || requestedMats < 1) {
    return { error: "mats must be a positive whole number.", status: 400 };
  }
  if (requestedMats > hold.mats) {
    const live = computeAvailability(store, workshop);
    const extraNeeded = requestedMats - hold.mats;
    if (extraNeeded > live.availableMats) {
      return {
        error: `Hold covers ${hold.mats} mat(s); only ${live.availableMats} extra mat(s) available.`,
        status: 409
      };
    }
  }

  const cleanStatus = status === "paid" ? "paid" : "pending_verification";
  const nowIso = new Date().toISOString();

  const booking = {
    bookingId: generateBookingId(store.bookings),
    workshopId: workshop.id,
    kind: workshop.kind,
    sessionTitle: workshop.title,
    dateLabel: workshop.dateLabel,
    timeLabel: workshop.timeLabel,
    room: workshop.room,
    teacher: workshop.teacher,
    name: String(name).trim(),
    phone: normalizePhone(phone),
    email: email ? String(email).trim().toLowerCase() : "",
    mats: requestedMats,
    unitPrice: workshop.price,
    totalAmount: workshop.price * requestedMats,
    upiMethod: String(upiMethod || "UPI").trim(),
    utr: utr ? String(utr).trim() : "",
    status: cleanStatus,
    createdAt: nowIso,
    verifiedAt: cleanStatus === "paid" ? nowIso : null
  };

  // Convert held mats into booked mats atomically
  store.holds.splice(holdIdx, 1);
  store.bookings.unshift(booking);
  writeStore(store);

  return { data: booking };
}

function findBookingsByPhone(phone) {
  const normalized = normalizePhone(phone);
  if (!/^\d{10}$/.test(normalized)) {
    return [];
  }
  const store = readStore();
  return store.bookings.filter((b) => normalizePhone(b.phone) === normalized);
}

function getBookingById(bookingId) {
  const store = readStore();
  return store.bookings.find((b) => b.bookingId.toUpperCase() === String(bookingId).toUpperCase()) || null;
}

function listAllBookings({ status } = {}) {
  const store = readStore();
  const filtered = status
    ? store.bookings.filter((b) => b.status === status)
    : store.bookings;

  const summary = {
    totalBookings: store.bookings.length,
    paidBookings: store.bookings.filter((b) => b.status === "paid").length,
    pendingVerification: store.bookings.filter((b) => b.status === "pending_verification").length,
    cancelledBookings: store.bookings.filter((b) => b.status === "cancelled").length,
    totalRevenue: store.bookings
      .filter((b) => b.status === "paid")
      .reduce((sum, b) => sum + (Number(b.totalAmount) || 0), 0)
  };

  return { bookings: filtered, summary };
}

function updateBookingStatus(bookingId, nextStatus, { utr } = {}) {
  const allowed = new Set(["paid", "pending_verification", "cancelled"]);
  if (!allowed.has(nextStatus)) {
    return { error: "Status must be paid, pending_verification, or cancelled.", status: 400 };
  }

  const store = readStore();
  const idx = store.bookings.findIndex(
    (b) => b.bookingId.toUpperCase() === String(bookingId).toUpperCase()
  );
  if (idx === -1) {
    return { error: "Booking not found.", status: 404 };
  }

  const booking = store.bookings[idx];
  const previousStatus = booking.status;
  booking.status = nextStatus;
  if (utr !== undefined && String(utr).trim().length > 0) {
    booking.utr = String(utr).trim();
  }
  if (nextStatus === "paid" && !booking.verifiedAt) {
    booking.verifiedAt = new Date().toISOString();
  }
  if (nextStatus === "cancelled") {
    booking.cancelledAt = new Date().toISOString();
  }

  store.bookings[idx] = booking;
  writeStore(store);

  return {
    data: booking,
    previousStatus,
    becamePaid: previousStatus !== "paid" && nextStatus === "paid"
  };
}

function createWorkshop(payload) {
  const store = readStore();
  const now = new Date().toISOString();
  const kind = payload.kind === "class" ? "class" : "workshop";
  const prefix = kind === "class" ? "sc" : "ws";

  const workshop = {
    id: payload.id ? String(payload.id).trim() : slugifyId(prefix, payload.title),
    kind,
    featured: Boolean(payload.featured),
    mood: ["dawn", "forest", "evening", "ocean"].includes(payload.mood) ? payload.mood : "dawn",
    category: String(payload.category || "Yoga").trim(),
    title: String(payload.title).trim(),
    teacher: String(payload.teacher || "Prana & Clay Faculty").trim(),
    day: String(payload.day || "").trim(),
    dateLabel: String(payload.dateLabel || payload.day || "Upcoming").trim(),
    timeLabel: String(payload.timeLabel || "7:00 AM").trim(),
    duration: String(payload.duration || "60 min").trim(),
    room: String(payload.room || "Terracotta Hall").trim(),
    level: String(payload.level || "All Levels").trim(),
    maxMats: Math.max(1, Number(payload.maxMats) || DEFAULT_MAX_MATS),
    price: Math.max(0, Number(payload.price) || 0),
    emblem: ["sun", "leaf", "moon", "wave"].includes(payload.emblem) ? payload.emblem : "sun",
    description: String(payload.description || "").trim(),
    inclusions: Array.isArray(payload.inclusions) ? payload.inclusions.map(String) : [],
    archived: false,
    status: "active",
    createdAt: now,
    updatedAt: now
  };

  if (store.workshops.some((w) => w.id === workshop.id)) {
    return { error: `A workshop with id "${workshop.id}" already exists.`, status: 409 };
  }

  store.workshops.push(workshop);
  writeStore(store);

  return { data: computeAvailability(store, workshop) };
}

function updateWorkshop(id, updates) {
  const store = readStore();
  const idx = store.workshops.findIndex((w) => w.id === id);
  if (idx === -1) {
    return { error: "Workshop not found.", status: 404 };
  }

  const current = store.workshops[idx];
  const editableFields = [
    "kind",
    "featured",
    "mood",
    "category",
    "title",
    "teacher",
    "day",
    "dateLabel",
    "timeLabel",
    "duration",
    "room",
    "level",
    "maxMats",
    "price",
    "emblem",
    "description",
    "inclusions",
    "archived",
    "status"
  ];

  const next = { ...current };
  for (const field of editableFields) {
    if (updates[field] === undefined) continue;
    if (field === "maxMats") {
      const val = Number(updates.maxMats);
      if (!Number.isInteger(val) || val < 1) {
        return { error: "maxMats must be a positive whole number.", status: 400 };
      }
      next.maxMats = val;
    } else if (field === "price") {
      const val = Number(updates.price);
      if (!Number.isFinite(val) || val < 0) {
        return { error: "price must be a non-negative number.", status: 400 };
      }
      next.price = val;
    } else if (field === "featured" || field === "archived") {
      next[field] = Boolean(updates[field]);
    } else if (field === "inclusions" && Array.isArray(updates.inclusions)) {
      next.inclusions = updates.inclusions.map(String);
    } else {
      next[field] = updates[field];
    }
  }
  next.updatedAt = new Date().toISOString();

  store.workshops[idx] = next;
  writeStore(store);

  return { data: computeAvailability(store, next) };
}

function archiveWorkshop(id) {
  const store = readStore();
  const idx = store.workshops.findIndex((w) => w.id === id);
  if (idx === -1) {
    return { error: "Workshop not found.", status: 404 };
  }

  store.workshops[idx].archived = true;
  store.workshops[idx].status = "cancelled";
  store.workshops[idx].updatedAt = new Date().toISOString();

  // Release any active holds belonging to the archived workshop
  const beforeHolds = store.holds.length;
  store.holds = store.holds.filter((h) => h.workshopId !== id);
  const releasedHolds = beforeHolds - store.holds.length;

  writeStore(store);

  return {
    data: {
      archived: true,
      workshop: store.workshops[idx],
      releasedHolds
    }
  };
}

module.exports = {
  STORE_PATH,
  HOLD_DURATION_MS,
  DEFAULT_MAX_MATS,
  ensureStoreFile,
  normalizePhone,
  cleanupExpiredHolds,
  listWorkshops,
  getWorkshopById,
  createHold,
  releaseHold,
  createBooking,
  findBookingsByPhone,
  getBookingById,
  listAllBookings,
  updateBookingStatus,
  createWorkshop,
  updateWorkshop,
  archiveWorkshop
};
