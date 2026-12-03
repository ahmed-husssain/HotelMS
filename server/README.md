# Stayza — Server API & Real-Time Engine

> **Backend REST API, Socket.IO Server, Email Dispatcher & PDF Invoice Engine**  
> Built with Node.js, Express 4.21, MongoDB Atlas (Mongoose 8.9), JWT, PDFKit, Nodemailer, and Socket.IO.

[![Node.js](https://img.shields.io/badge/Node.js-v20+-339933?style=for-the-badge&logo=node.js)](https://nodejs.org)
[![Express.js](https://img.shields.io/badge/Express-4.21-000000?style=for-the-badge&logo=express)](https://expressjs.com)
[![MongoDB Atlas](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb)](https://mongodb.com)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-4.8-010101?style=for-the-badge&logo=socket.io)](https://socket.io)

---

## Core Architecture Principles

1. **Zero-Trust Server Pricing (`src/services/pricingService.js`):**  
   Nightly rates, night count, 0% all-inclusive tariff (`taxPercent: 0`, `taxAmount: 0`), 30% online advance deposit, and 70% front-desk balance are calculated strictly on the backend.
2. **5-Minute Pessimistic Room Hold (`src/services/availabilityService.js`):**  
   Initiating checkout places a 5-minute lock (`AWAITING_PAYMENT`, `holdExpiresAt`) in MongoDB to prevent concurrent double-booking.
3. **Authentication & RBAC (`src/middleware/auth.js`, `src/middleware/rbac.js`, `src/middleware/rateLimiter.js`):**  
   Verifies JWT signatures, enforces rate limits on login/register/password recovery, and guards routes across 4 roles: `guest`, `receptionist`, `housekeeping`, and `admin`.
4. **In-Memory PDF Generation (`src/services/invoiceService.js`):**  
   Generates branded Stayza Advance Deposit Receipts and Official Tax Invoices in memory with PDFKit (`generateInvoicePDF` for HTTP stream, `generateInvoicePDFBuffer` for email attachments).
5. **Transactional Email Pipeline (`src/services/emailService.js`):**  
   Dispatches booking confirmations, check-out tax invoices, and password reset OTP codes via Nodemailer SMTP (with trimmed environment variables and Ethereal test fallback when SMTP credentials are absent).
6. **Real-Time Socket.IO Server (`server.js`):**  
   Emits booking confirmations, room status updates, folio charges, and housekeeping certifications when running in stateful Node server mode (`!process.env.VERCEL`).

---

## Database Models (`server/src/models/`)

| Model | Collection | Purpose |
| :--- | :--- | :--- |
| **`User`** | `users` | Stakeholder accounts (`guest`, `receptionist`, `housekeeping`, `admin`), bcrypt password hash, location assignment, OTP fields. |
| **`Room`** | `rooms` | 18 suites across 4 locations (`sindh-coast`, `hunza`, `lahore`, `murree`), rates, cleaning checklist state, maintenance flags, operational status. |
| **`Booking`** | `bookings` | Reservation dates, guest dossier, immutable `pricingSnapshot`, 5-min hold expiry, embedded `incidentals[]` folio items, digital key & climate settings, feedback. |
| **`Payment`** | `payments` | Financial ledger (`ADVANCE_30`, `BALANCE_70`, `EXTRA_SERVICE`, `REFUND`) with Safepay references, idempotency key, and receipt numbers. |
| **`HousekeepingTask`** | `housekeepingtasks` | Room turnover tasks, 4-step checklists, priority, and certification completion timestamps. |
| **`MaintenanceRequest`** | `maintenancerequests` | Maintenance issues, urgency levels, room lock tracking, and resolution notes. |
| **`InventoryItem`** | `inventoryitems` | Hotel linens and amenity stock counts with restock thresholds. |
| **`ActivityLog`** | `activitylogs` | System audit trail for reservations, front-desk actions, billing, housekeeping, security, and settings. |

---

## API Endpoints Overview

Healthcheck: `GET /health` & `GET /api/health`

### 1. Authentication (`/api/auth`)
* `POST /api/auth/register` — Register a new `guest` account (rate-limited).
* `POST /api/auth/login` — Sign in and receive JWT token (rate-limited).
* `POST /api/auth/forgot-password` — Request 6-digit password reset OTP by email.
* `POST /api/auth/reset-forgot-password` — Reset password using email OTP.
* `GET  /api/auth/me` — Get current authenticated user profile (`protect`).
* `POST /api/auth/update-password` — Update password using current password (`protect`).
* `POST /api/auth/send-password-otp` — Send OTP to authenticated user's email (`protect`).
* `POST /api/auth/reset-password-otp` — Reset password via authenticated OTP (`protect`).

### 2. Rooms (`/api/rooms`)
* `GET   /api/rooms` — List suites (supports optional location, type, and date availability query).
* `GET   /api/rooms/:id` — Get full specifications for a single suite.
* `PATCH /api/rooms/:id/status` — Update room status (`receptionist`, `housekeeping`, `admin`).
* `PATCH /api/rooms/:id/checklist` — Update room cleaning checklist (`receptionist`, `housekeeping`, `admin`).

### 3. Bookings & Guest Portal (`/api/bookings`)
* `POST   /api/bookings/quote` — Calculate server-side quote & check availability.
* `POST   /api/bookings/hold` — Create/renew a 5-minute temporary room hold (`AWAITING_PAYMENT`).
* `POST   /api/bookings/:reference/release-hold` — Release an active hold.
* `POST   /api/bookings/:reference/confirm` — Confirm booking and dispatch confirmation email.
* `GET    /api/bookings/lookup` — Look up reservation by booking reference.
* `GET    /api/bookings/:reference/invoice` — Download official PDF invoice/receipt (`verifyInvoiceAccess`).
* `POST   /api/bookings/:reference/unlock` — Toggle guest digital room key (`verifyBookingOwnerOrStaff`).
* `PATCH  /api/bookings/:reference/settings` — Update DND / climate mode (`verifyBookingOwnerOrStaff`).
* `POST   /api/bookings/:reference/incidentals` — Order dining, spa, or concierge service (`verifyBookingOwnerOrStaff`).
* `DELETE /api/bookings/:reference/incidentals/:incidentalId` — Cancel pending incidental (`verifyBookingOwnerOrStaff`).
* `PATCH  /api/bookings/:reference/incidentals/:incidentalId/status` — Update service delivery status (`housekeeping`, `receptionist`, `admin`).
* `POST   /api/bookings/:reference/request-checkout` — Notify front desk of guest departure (`verifyBookingOwnerOrStaff`).
* `POST   /api/bookings/:reference/feedback` — Submit stay rating & feedback (`verifyBookingOwnerOrStaff`).

### 4. Payments (`/api/payments`)
* `POST /api/payments/checkout-session` — Initialize Safepay 30% advance checkout session.
* `POST /api/payments/verify-session` — Verify payment, confirm booking, record ledger entry, and email PDF receipt.
* `POST /api/payments/cancel-session` — Cancel checkout session and release hold lock.
* `POST /api/payments/webhook` — Safepay server-to-server webhook listener (HMAC SHA-256 verified in production).

### 5. Front Desk Staff (`/api/staff` — `receptionist`, `admin`)
* `GET  /api/staff/dashboard` — Live rooms, in-house guests, and arrivals queue (includes `guestEmail`).
* `POST /api/staff/check-in/:bookingRef` — Check in arriving guest and mark suite `OCCUPIED`.
* `POST /api/staff/no-show/:bookingRef` — Mark no-show and release room to `AVAILABLE`.
* `POST /api/staff/folio/:bookingRef/add` — Post extra service charge to guest folio.
* `POST /api/staff/check-out/:bookingRef` — Settle remaining balance, mark room `DIRTY`, and email final tax invoice.
* `POST /api/staff/bookings/:bookingRef/send-email` — Re-dispatch official PDF receipt or invoice email to guest.
* `GET  /api/staff/shifts/current` — Today's cashier shift cash/card reconciliation summary.

### 6. Housekeeping & Maintenance (`/api/housekeeping`)
* `GET   /api/housekeeping/dashboard` — Cleaning queue, maintenance tickets, and supplies inventory (`housekeeping`, `receptionist`, `admin`).
* `PATCH /api/housekeeping/tasks/:id/step` — Toggle checklist step and auto-deduct supplies (`housekeeping`, `admin`).
* `POST  /api/housekeeping/tasks/:id/certify` — Certify turnover complete and mark room `AVAILABLE` (`housekeeping`, `admin`).
* `POST  /api/housekeeping/maintenance` — Report defect and lock room to `MAINTENANCE` (`housekeeping`, `receptionist`, `admin`).
* `PATCH /api/housekeeping/maintenance/:id/resolve` — Resolve ticket and return room to `AVAILABLE` (`housekeeping`, `admin`).
* `PATCH /api/housekeeping/inventory/:id/restock` — Restock hotel supplies (`housekeeping`, `admin`).

### 7. Executive Admin (`/api/admin` — `admin` only)
* `GET    /api/admin/analytics` — Live occupancy %, ADR, RevPAR, and revenue metrics.
* `GET    /api/admin/staff` — List staff accounts.
* `POST   /api/admin/staff` — Create staff account.
* `PUT    /api/admin/staff/:id` — Update staff profile/role.
* `PATCH  /api/admin/staff/:id/status` — Activate/deactivate staff account.
* `DELETE /api/admin/staff/:id` — Delete staff account.
* `GET    /api/admin/guests` — Guest CRM directory & stay totals.
* `POST   /api/admin/rooms` — Create new suite.
* `PUT    /api/admin/rooms/:id` — Update suite details.
* `DELETE /api/admin/rooms/:id` — Delete suite.
* `PATCH  /api/admin/rooms/:id/rate` — Update nightly suite rate.
* `GET    /api/admin/audit-logs` — Fetch system activity audit trail.

---

## Local Setup & Running

### 1. Install Dependencies
```bash
cd server
npm install
```

### 2. Environment Variables
Copy `server/.env.example` to `server/.env` and set:
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/luxurystay?retryWrites=true&w=majority
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRES_IN=7d
HOLD_DURATION_MINUTES=5

SAFEPAY_API_KEY=your_safepay_api_key
SAFEPAY_SECRET_KEY=your_safepay_secret_key
SAFEPAY_ENVIRONMENT=sandbox
SAFEPAY_WEBHOOK_SECRET=your_safepay_webhook_secret

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_smtp_email
SMTP_PASS=your_smtp_app_password
SMTP_FROM="Stayza Hotel & Resort" <your_smtp_email>
```

### 3. Seed Database & Start Server
```bash
# Seed 18 suites, 4 locations, accounts, inventory, and sample stay
npm run seed

# Run with nodemon
npm run dev

# Run in production mode
npm start
```
