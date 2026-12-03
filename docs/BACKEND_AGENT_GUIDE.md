# LuxuryStay Hospitality — Backend Architecture & Agent Implementation Blueprint

This document serves as the **definitive engineering specification** for developing the LuxuryStay Hotel Management System backend. Any AI agent or developer implementing features must strictly follow the conventions, schemas, business logic, and API contracts defined herein.

---

## 1. Directory Structure & File Map

```
d:\Hotel-Management\server\
├── package.json
├── .env.example
├── vercel.json
├── api/
│   └── index.js                   # Vercel serverless Express entrypoint
├── server.js                      # Express bootstrap, HTTP server & Socket.IO initialization
└── src\
    ├── config\
    │   ├── db.js                  # Mongoose MongoDB connection handler (MONGODB_URI)
    │   └── locations.js           # 4-branch registry (Sindh Coast, Hunza, Lahore, Murree)
    ├── models\
    │   ├── User.js                # Guest, Admin, Receptionist, Housekeeping profiles
    │   ├── Room.js                # Room inventory, types, amenities, checklist, operational status
    │   ├── Booking.js             # Reservations, dates, price snapshot, embedded incidentals[], status
    │   ├── Payment.js             # Financial ledger (30% advance, 70% balance, refunds)
    │   ├── HousekeepingTask.js    # Housekeeping cleaning & inspection queues
    │   ├── MaintenanceRequest.js  # Engineering defect tickets & room lock tracking
    │   ├── InventoryItem.js       # Linens & room amenity stock inventory
    │   └── ActivityLog.js         # Immutable system audit trail
    ├── middleware\
    │   ├── auth.js                # JWT verification, booking owner/invoice access guards
    │   ├── rateLimiter.js         # Sliding-window rate limiters for auth endpoints
    │   └── rbac.js                # Role-based authorization (`authorize('admin', 'receptionist')`)
    ├── controllers\
    │   ├── authController.js           # Register, login, profile, password update & OTP reset
    │   ├── roomController.js           # Room catalog, date availability & status/checklist updates
    │   ├── bookingController.js        # Quote, 5-min hold, confirm, lookup, /my-stay actions, PDF invoice
    │   ├── paymentController.js        # Safepay checkout session, verify-session, cancel, webhook
    │   ├── staffOperationsController.js# Front desk dashboard, check-in/out, folio, no-show, email dispatch, shifts
    │   ├── housekeepingController.js   # Cleaning checklist steps, certify, maintenance tickets, inventory
    │   └── adminController.js          # Analytics, staff CRUD, suite CRUD/rates, guests CRM, audit logs
    ├── routes\
    │   ├── authRoutes.js
    │   ├── roomRoutes.js
    │   ├── bookingRoutes.js
    │   ├── paymentRoutes.js
    │   ├── staffRoutes.js
    │   ├── housekeepingRoutes.js
    │   └── adminRoutes.js
    ├── services\
    │   ├── availabilityService.js      # Overlap query logic & 5-minute hold availability check
    │   ├── pricingService.js           # Server-side pricing: nights, 0% all-inclusive tariff, 30%/70% splits
    │   ├── invoiceService.js           # PDFKit generator (stream & buffer) for receipts and final invoices
    │   └── emailService.js             # Nodemailer SMTP confirmation, check-out invoice & OTP emails
    ├── tests\
    │   ├── test_password_otp.js        # Password update & OTP unit/integration checks
    │   └── test_priority2.js           # Housekeeping & inventory integration suite
    └── utils\
        └── seedData.js                 # 18 suites, 4 locations, accounts & inventory seeder
```

---

## 2. MongoDB Mongoose Schemas (Exact Definitions)

### 2.1 `User.js`
* **Roles:** `'guest'`, `'receptionist'`, `'housekeeping'`, `'admin'`
* **Fields:**
  * `name`: `{ type: String, required: true, trim: true }`
  * `email`: `{ type: String, required: true, unique: true, lowercase: true, trim: true }`
  * `password`: `{ type: String, required: true, minlength: 6, select: false }`
  * `role`: `{ type: String, enum: ['guest', 'receptionist', 'housekeeping', 'admin'], default: 'guest' }`
  * `phone`: `{ type: String, trim: true }`
  * `address`: `{ type: String }`
  * `isActive`: `{ type: Boolean, default: true }`
  * `timestamps`: `true`
* **Hooks:** Pre-save bcrypt hashing (salt rounds: 10). Method `comparePassword(candidatePassword)`.

### 2.2 `Room.js`
* **Operational Statuses:**
  * `'AVAILABLE'` — Clean and ready for occupancy.
  * `'OCCUPIED'` — Guest has checked in.
  * `'DIRTY'` — Guest checked out or cleaning scheduled.
  * `'CLEANING'` — Housekeeper actively servicing the room.
  * `'MAINTENANCE'` — Out of order / under repair.
* **Fields:**
  * `roomNumber`: `{ type: String, required: true, unique: true, trim: true }`
  * `title`: `{ type: String, required: true }` (e.g., "Presidential Suite - Ocean View")
  * `type`: `{ type: String, enum: ['Single', 'Double', 'Deluxe', 'Executive Suite', 'Presidential Suite'], required: true }`
  * `capacity`: `{ adults: { type: Number, required: true, default: 2 }, children: { type: Number, default: 0 } }`
  * `baseNightlyRate`: `{ type: Number, required: true, min: 0 }` (PKR currency standard)
  * `amenities`: `[{ type: String }]` (e.g. `['WiFi', 'Jacuzzi', 'Mini Bar', 'King Bed', 'City View', 'Balcony']`)
  * `images`: `[{ type: String }]` (URLs or asset paths)
  * `description`: `{ type: String }`
  * `floor`: `{ type: Number, required: true }`
  * `status`: `{ type: String, enum: ['AVAILABLE', 'OCCUPIED', 'DIRTY', 'CLEANING', 'MAINTENANCE'], default: 'AVAILABLE' }`
  * `isPublished`: `{ type: Boolean, default: true }`
  * `timestamps`: `true`

### 2.3 `Booking.js`
* **Booking Statuses:**
  * `'AWAITING_PAYMENT'` — Temporary hold (5-min TTL) while paying advance.
  * `'CONFIRMED'` — 30% advance verified by Safepay session or webhook.
  * `'CHECKED_IN'` — Guest arrived; verified by receptionist.
  * `'CHECKED_OUT'` — Remaining 70% paid, final invoice generated, guest left.
  * `'CANCELLED'` — Cancelled by guest or staff.
  * `'NO_SHOW'` — Marked no-show by front desk; suite released to `AVAILABLE`.
  * `'EXPIRED'` — Payment window elapsed without completion.
* **Fields:**
  * `bookingReference`: `{ type: String, required: true, unique: true, uppercase: true }` (e.g., `TH-301-9041`)
  * `guest`: `{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }`
  * `room`: `{ type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true }`
  * `locationId`: `{ type: String, enum: ['sindh-coast', 'hunza', 'lahore', 'murree'], default: 'sindh-coast' }`
  * `checkInDate`: `{ type: Date, required: true }`
  * `checkOutDate`: `{ type: Date, required: true }`
  * `numberOfNights`: `{ type: Number, required: true }`
  * `guestDetails`: `{ name: String, email: String, phone: String, identificationNumber: String, specialRequests: String }`
  * `pricingSnapshot`: `{
      nightlyRate: Number,
      subtotal: Number,
      taxPercent: { type: Number, default: 0 },
      taxAmount: Number,
      totalAmount: Number,
      advancePercent: { type: Number, default: 30 },
      advanceAmount: Number,
      advancePaid: { type: Number, default: 0 },
      balanceDue: Number,
      currency: { type: String, default: 'PKR' }
    }`
  * `incidentals`: Embedded array of in-stay orders (`id`, `title`, `price`, `category`, `status`, `addedBy`)
  * `status`: `{ type: String, enum: ['AWAITING_PAYMENT', 'CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED', 'NO_SHOW', 'EXPIRED'], default: 'AWAITING_PAYMENT' }`
  * `holdExpiresAt`: `{ type: Date }` (Created as `now + 5 minutes`)
  * `checkedInAt`: `{ type: Date }`
  * `checkedOutAt`: `{ type: Date }`
  * `timestamps`: `true`

### 2.4 `Payment.js`
* **Fields:**
  * `booking`: `{ type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true }`
  * `transactionType`: `{ type: String, enum: ['ADVANCE_30', 'BALANCE_70', 'EXTRA_CHARGES', 'REFUND'], required: true }`
  * `paymentMethod`: `{ type: String, enum: ['SAFEPAY_CHECKOUT', 'CASH_AT_DESK', 'CARD_AT_DESK', 'BANK_TRANSFER'], required: true }`
  * `amount`: `{ type: Number, required: true }`
  * `currency`: `{ type: String, default: 'PKR' }`
  * `status`: `{ type: String, enum: ['PENDING', 'SUCCEEDED', 'FAILED', 'EXPIRED', 'REFUNDED'], default: 'PENDING' }`
  * `safepayToken`: `{ type: String }` (Safepay tracker / session token)
  * `safepayReference`: `{ type: String }` (Safepay payment reference ID)
  * `safepaySignature`: `{ type: String }` (Webhook verification signature)
  * `collectedBy`: `{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }` (Staff ID who recorded desk balance)
  * `receiptNumber`: `{ type: String, unique: true }`
  * `paidAt`: `{ type: Date }`
  * `timestamps`: `true`

### 2.5 `HousekeepingTask.js`, `MaintenanceRequest.js`, `InventoryItem.js`, & `ActivityLog.js`
* **`HousekeepingTask`:** `room`, `roomNumber`, `assignedTo`, `taskType` (`CLEAN_TURNOVER`, `DAILY_TIDY`, `DEEP_CLEAN`, `INSPECTION`), `priority`, `status` (`PENDING`, `IN_PROGRESS`, `COMPLETED`, `INSPECTED`), `checklist`, `completedAt`.
* **`MaintenanceRequest`:** `room`, `roomNumber`, `reportedBy`, `assignedTechnician`, `issueCategory`, `issueDescription`, `priority`, `status` (`REPORTED`, `IN_PROGRESS`, `RESOLVED`), `resolutionNotes`, `resolvedAt`.
* **`InventoryItem`:** `name`, `category`, `stockCount`, `minThreshold`, `unit`, `lastRestockedAt`.
* **`ActivityLog`:** `userId`, `actorName`, `action`, `category`, `details`, `targetModel` (`Booking`, `Room`, `Payment`, `User`, `System`), `targetId`, `ipAddress`.
* *(Note: Invoices are generated dynamically in memory by `invoiceService.js` using PDFKit rather than persisted in a separate `invoices` collection; extra stay services live in `Booking.incidentals[]`; shift cash/card totals are aggregated dynamically from `Payment` records via `GET /api/staff/shifts/current`.)*

---

## 3. Core Algorithms & Business Rules

### 3.1 Date Overlap & Availability Algorithm
A room $R$ is unavailable during target search range $[S_{in}, S_{out}]$ if there is ANY existing active booking $[B_{in}, B_{out}]$ that satisfies:
$$\text{Overlaps} \iff B_{in} < S_{out} \quad \text{AND} \quad B_{out} > S_{in}$$
* **Active Statuses that Block a Room:**
  * `'CONFIRMED'`, `'CHECKED_IN'`
  * `'AWAITING_PAYMENT'` **IF AND ONLY IF** `holdExpiresAt > new Date()`
* **Mongoose Implementation:**
  ```javascript
  const overlappingBookings = await Booking.find({
    room: roomId,
    status: { $in: ['CONFIRMED', 'CHECKED_IN', 'AWAITING_PAYMENT'] },
    $or: [
      { status: { $in: ['CONFIRMED', 'CHECKED_IN'] } },
      { status: 'AWAITING_PAYMENT', holdExpiresAt: { $gt: new Date() } }
    ],
    checkInDate: { $lt: searchCheckOut },
    checkOutDate: { $gt: searchCheckIn }
  }).select('room');
  ```

### 3.2 Server-Side Pricing & 30% / 70% Calculation
**Rule:** The client-side browser is NEVER trusted with calculations. Implemented in `server/src/services/pricingService.js`:
```javascript
function calculatePricing(baseNightlyRate, checkInDate, checkOutDate) {
  const nights = Math.round((new Date(checkOutDate) - new Date(checkInDate)) / (1000 * 60 * 60 * 24));
  if (nights < 1) throw new Error('Check-out date must be at least 1 night after check-in date');

  const nightlyRate = Math.max(0, Math.round(baseNightlyRate));
  const subtotal = nightlyRate * nights;
  const taxPercent = 0; // Direct All-Inclusive Tariff
  const taxAmount = 0;
  const totalAmount = subtotal;

  const advancePercent = 30;
  const advanceAmount = Math.round((totalAmount * advancePercent) / 100);
  const balanceDue = totalAmount - advanceAmount;

  return {
    nightlyRate,
    numberOfNights: nights,
    subtotal,
    taxPercent,
    taxAmount,
    totalAmount,
    advancePercent,
    advanceAmount,
    advancePaid: 0,
    balanceDue,
    currency: 'PKR'
  };
}
```

### 3.3 Safepay Checkout & Webhook Verification
1. **Frontend Request:** `POST /api/payments/create-checkout` with `{ bookingId }`.
2. **Backend Action:**
   * Validate booking is in `AWAITING_PAYMENT` and `holdExpiresAt > now`.
   * Initialize Safepay payment tracker with `amount = pricingSnapshot.advanceAmountRequired` and currency `PKR`.
   * Return the hosted checkout URL or checkout token to frontend.
3. **Webhook Listener:** `POST /api/payments/webhook`.
   * Must verify Safepay signature using the secret key from `.env`.
   * Verify amount and currency match the booking record.
   * If verified, update `Payment` to `SUCCEEDED`, update `Booking` to `CONFIRMED`, and emit Socket.IO notification to Reception.

---

## 4. API Endpoints Contract (Implemented Routes)

See [`server/README.md`](../server/README.md) and [`docs/TRD.md`](TRD.md) for the complete verified endpoint contract across:
* `/api/auth` (`authRoutes.js`)
* `/api/rooms` (`roomRoutes.js`)
* `/api/bookings` (`bookingRoutes.js`)
* `/api/payments` (`paymentRoutes.js`)
* `/api/staff` (`staffRoutes.js`)
* `/api/housekeeping` (`housekeepingRoutes.js`)
* `/api/admin` (`adminRoutes.js`)

---

## 5. Socket.IO Real-Time Event Architecture (`server/server.js`)

| Event Name | Emitter | Target | Purpose |
| :--- | :--- | :--- | :--- |
| `booking:confirmed` | Payment verification / webhook | `receptionists` room | Alerts Front Desk of newly confirmed reservation |
| `booking:checked_in` | Front Desk check-in | Connected clients | Syncs occupied status & guest check-in |
| `booking:checked_out` | Front Desk check-out | Connected clients | Syncs `DIRTY` room turnover |
| `booking:no_show` | Front Desk no-show | Connected clients | Alerts reservation cancellation & room release |
| `room:status_changed` | Room / Housekeeping / Staff | Connected clients | Live status update across Room Rack & Housekeeping |
| `room:checklist_updated` | Housekeeping checklist toggle | Connected clients | Real-time 4-step turnover progress |
| `folio:charge_added` | Front Desk / Guest Portal | Connected clients | Live folio & service order updates |

---

## 6. Implemented Modules Overview

1. **Core Server & DB:** Express (`server.js`), MongoDB Atlas (`db.js` via `MONGODB_URI`), 4-branch registry (`locations.js`).
2. **Models & Seeding:** 8 Mongoose models + `seedData.js` (18 suites, 4 locations, staff/guest accounts, inventory).
3. **Auth & RBAC:** `auth.js`, `rbac.js`, `rateLimiter.js`, OTP password recovery.
4. **Pricing & 5-Minute Hold:** `pricingService.js`, `availabilityService.js`, `bookingController.js`.
5. **Safepay & Email/PDF Pipeline:** `paymentController.js`, `invoiceService.js`, `emailService.js`.
6. **Front Desk, Housekeeping & Admin:** `staffOperationsController.js`, `housekeepingController.js`, `adminController.js`.

