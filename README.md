# Prana & Clay — Backend API

Lightweight Node.js + Express backend with atomic JSON file storage (`backend/data/store.json` — zero native compilation needed on Windows/VS Code), 15-minute seat-hold expiry, guest-only booking & UPI verification, outbound-only Nodemailer ticket confirmations, and a passcode-gated Admin API.

## 3-Step Quick Start

1. Open a terminal in `backend/` and install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and update `FRONTEND_URL`, `ADMIN_PASSCODE`, and optional `SMTP_*` keys:
   ```bash
   cp .env.example .env
   ```
   *(On Windows PowerShell: `Copy-Item .env.example .env`)*
3. Start the server (default `http://localhost:4000`):
   ```bash
   npm start
   ```
   *(Use `npm run dev` for auto-reload via Node's built-in `--watch` mode on Node 18+.)*

> **Privacy note:** `mailer.js` only sends outbound transactional ticket emails via your configured SMTP credentials. It never reads or scans user email inboxes. If SMTP credentials are left blank, the server runs in local preview mode and logs email previews to the terminal.

## Files

- `server.js` — Express server, CORS setup, 30-second expired hold cleanup loop, and all API routes.
- `db.js` — Atomic JSON store schema, seed data (matching the 4 featured workshops, 4 additional workshops, 12 weekly schedule classes, and 1 sample booking `PC-4812`), and availability helpers.
- `mailer.js` — Outbound Nodemailer confirmation ticket helper (HTML + plain text).
- `.env.example` — Environment template.
- `package.json` — Scripts (`start`, `dev`) and minimal dependencies (`express`, `cors`, `dotenv`, `nodemailer`).

## API Endpoints

### Public
| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Server health, UPI ID, and SMTP status |
| `GET` | `/api/workshops` | List active workshops/classes with live `maxMats`, `bookedMats`, `heldMats`, `availableMats` (supports `?kind=`, `?mood=`, `?day=`, `?featured=true`) |
| `GET` | `/api/workshops/:id` | Single workshop/class details + live availability |
| `POST` | `/api/holds` | Body: `{ workshopId, mats }` → returns `{ holdId, expiresAt, remainingSeconds, totalAmount, availableMats }` (15-min hold) |
| `DELETE` | `/api/holds/:holdId` | Manually release a hold and return updated availability |
| `POST` | `/api/bookings` | Body: `{ holdId, name, phone, email?, mats?, upiMethod, utr?, status? }` → generates `PC-XXXX`, converts held mats to booked mats |
| `GET` | `/api/bookings?phone=` | Guest lookup by 10-digit phone/WhatsApp number (no login) |
| `POST` | `/api/bookings/:id/verify-payment` | Marks booking `paid` and sends confirmation email via `mailer.js` (if guest email provided) |

### Admin (requires header `x-admin-passcode: <ADMIN_PASSCODE>`)
| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `POST` | `/api/admin/workshops` | Create a new workshop or weekly schedule slot |
| `PUT` | `/api/admin/workshops/:id` | Edit workshop details, time, price, or `maxMats` |
| `DELETE` | `/api/admin/workshops/:id` | Archive/cancel a workshop and release its active holds |
| `GET` | `/api/admin/bookings` | List all guest bookings + revenue/status summary (optional `?status=`) |
| `PATCH` | `/api/admin/bookings/:id/status` | Set `paid` (sends email), `pending_verification`, or `cancelled` (restores mat capacity) |

## Frontend Integration Notes

1. Set `FRONTEND_URL` in `.env` to match the origin serving the frontend (for example, VS Code Live Server `http://127.0.0.1:5500` — multiple comma-separated origins are supported).
2. In your frontend script, point API calls at `http://localhost:4000/api`:
   - Fetch live seats via `GET /api/workshops`.
   - Call `POST /api/holds` when opening the booking modal and store `holdId` + `expiresAt`.
   - Call `DELETE /api/holds/:holdId` if the guest closes/cancels before paying.
   - Submit the checkout form to `POST /api/bookings` with `holdId`, guest details, `upiMethod`, and `utr`.
   - Call `POST /api/bookings/:bookingId/verify-payment` when simulating/confirming instant UPI ID payment.
   - Look up passes with `GET /api/bookings?phone=<10-digit-number>`.
