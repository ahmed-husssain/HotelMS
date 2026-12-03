# LuxuryStay Hotel Management System — Technical Requirements Document (TRD)

---

## 1. System Overview & Technology Stack

* **Architecture Pattern:** Decoupled Client-Server (RESTful JSON API + WebSocket Real-Time Event Hub)
* **Backend:** Node.js (v24 LTS), Express.js (v4.21+)
* **Database:** MongoDB (v7+) with Mongoose ODM (v8.9+)
* **Frontend:** React (v18/19), Vite, Tailwind CSS, Lucide React Icons
* **Real-Time Communication:** Socket.IO (v4.8+)
* **Payment Integration:** Safepay API (Hosted Checkout + Webhook Verification)
* **Document Generation:** PDFKit (Server-Side Advance Receipts & Final Tax Invoices)

---

## 2. Database Schema Specifications (Mongoose)

### 2.1 Collection: `users`
```typescript
interface IUser {
  _id: ObjectId;
  name: string;
  email: string; // unique, lowercase, indexed
  password: string; // select: false, bcrypt hashed (cost 10)
  role: 'guest' | 'receptionist' | 'housekeeping' | 'admin';
  phone?: string;
  address?: string;
  isActive: boolean; // default: true
  createdAt: Date;
  updatedAt: Date;
}
```

### 2.2 Collection: `rooms`
```typescript
interface IRoom {
  _id: ObjectId;
  roomNumber: string; // unique, e.g. "101", "302"
  roomType: 'Deluxe Room' | 'Executive Suite' | 'Presidential Suite' | 'Family Suite';
  floor: number;
  baseNightlyRate: number; // in PKR
  capacity: {
    adults: number;
    children: number;
  };
  amenities: string[]; // ["High-speed WiFi", "Jacuzzi", "King Bed", "Balcony"]
  images: string[]; // paths / URLs
  description: string;
  status: 'AVAILABLE' | 'OCCUPIED' | 'DIRTY' | 'CLEANING' | 'MAINTENANCE';
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}
// Indexes: { roomType: 1, status: 1 }, { roomNumber: 1 }
```

### 2.3 Collection: `bookings`
```typescript
interface IBooking {
  _id: ObjectId;
  bookingReference: string; // unique, e.g. "LS-202611-9821"
  guest: ObjectId; // ref: 'User'
  room: ObjectId; // ref: 'Room'
  checkInDate: Date;
  checkOutDate: Date;
  numberOfNights: number;
  guestDetails: {
    name: string;
    email: string;
    phone: string;
    specialRequests?: string;
  };
  pricingSnapshot: {
    nightlyRate: number;
    subtotal: number;
    taxPercent: number; // 0% All-Inclusive Tariff
    taxAmount: number;
    totalAmount: number;
    advancePercent: number; // 30%
    advanceAmount: number;
    advancePaid: number;
    balanceDue: number;
    currency: 'PKR';
  };
  status: 'AWAITING_PAYMENT' | 'CONFIRMED' | 'CHECKED_IN' | 'CHECKED_OUT' | 'CANCELLED' | 'EXPIRED' | 'NO_SHOW';
  holdExpiresAt?: Date; // 5 minutes TTL lock
  checkedInAt?: Date;
  checkedOutAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}
// Indexes: { room: 1, checkInDate: 1, checkOutDate: 1, status: 1 }
```

### 2.4 Collection: `payments`
```typescript
interface IPayment {
  _id: ObjectId;
  bookingId: ObjectId; // ref: 'Booking'
  guestId: ObjectId; // ref: 'User'
  collectedBy?: ObjectId; // ref: 'User' (Staff who received desk payment)
  transactionType: 'ADVANCE_30' | 'BALANCE_70' | 'EXTRA_SERVICE' | 'REFUND';
  paymentMethod: 'SAFEPAY_ONLINE' | 'CASH_AT_DESK' | 'CARD_POS' | 'BANK_TRANSFER';
  amount: number;
  currency: 'PKR';
  status: 'PENDING' | 'SUCCEEDED' | 'FAILED' | 'REFUNDED';
  idempotencyKey: string; // unique index
  safepayReference?: string; // unique index
  safepaySignature?: string;
  receiptNumber: string; // unique, e.g. "RCP-2026-4401"
  notes?: string;
  paidAt: Date;
  createdAt: Date;
}
```

### 2.5 Embedded `Booking.incidentals[]` & On-Demand PDF Invoices
Extra folio items (dining, spa, housekeeping, concierge) are embedded directly in `Booking.incidentals[]` (`id`, `title`, `price`, `category`, `time`, `addedBy`, `status`, `deliveredAt`, `deliveredBy`). Official Advance Deposit Receipts and Final Tax Invoices are generated on demand in memory by `invoiceService.js` (`PDFKit`) with zero disk footprint.

### 2.6 Collection: `housekeepingtasks`
```typescript
interface IHousekeepingTask {
  _id: ObjectId;
  room: ObjectId; // ref: 'Room'
  roomNumber: string;
  assignedTo?: ObjectId; // ref: 'User'
  taskType: 'CLEAN_TURNOVER' | 'DAILY_TIDY' | 'DEEP_CLEAN' | 'INSPECTION';
  priority: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'INSPECTED';
  completedAt?: Date;
  createdAt: Date;
}
```

### 2.7 Collection: `maintenancerequests`
```typescript
interface IMaintenanceRequest {
  _id: ObjectId;
  room: ObjectId; // ref: 'Room'
  roomNumber: string;
  reportedBy?: ObjectId; // ref: 'User'
  assignedTechnician?: string;
  issueCategory: string;
  issueDescription: string;
  priority: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  status: 'REPORTED' | 'IN_PROGRESS' | 'RESOLVED';
  resolutionNotes?: string;
  resolvedAt?: Date;
  createdAt: Date;
}
```

### 2.8 Collection: `inventoryitems`
```typescript
interface IInventoryItem {
  _id: ObjectId;
  name: string;
  category: string;
  stockCount: number;
  minThreshold: number;
  unit: string;
  lastRestockedAt?: Date;
}
```

### 2.9 Collection: `activitylogs`
```typescript
interface IActivityLog {
  _id: ObjectId;
  userId?: ObjectId; // ref: 'User'
  actorName: string;
  action: string;
  category: 'RESERVATION' | 'PMS_FRONT_DESK' | 'HOUSEKEEPING' | 'BILLING' | 'MAINTENANCE' | 'SECURITY' | 'EMAIL' | 'SETTINGS' | 'INVENTORY' | 'SYSTEM';
  details: string;
  targetModel: 'Booking' | 'Room' | 'Payment' | 'User' | 'System';
  targetId: string;
  ipAddress?: string;
  createdAt: Date;
}
```

---

## 3. Core Technical Algorithms

### 3.1 Date Overlap Availability Engine
Given a search window $[S_{\text{in}}, S_{\text{out}}]$, a room is available if it has **zero** overlapping active bookings:
```javascript
const conflictingBookings = await Booking.find({
  room: roomId,
  checkInDate: { $lt: searchCheckOutDate },
  checkOutDate: { $gt: searchCheckInDate },
  $or: [
    { status: { $in: ['CONFIRMED', 'CHECKED_IN'] } },
    { status: 'AWAITING_PAYMENT', holdExpiresAt: { $gt: new Date() } }
  ]
}).select('room');
```

### 3.2 5-Minute Dynamic Pessimistic Lock
When a user initiates booking:
```javascript
const session = await mongoose.startSession();
session.startTransaction();
try {
  // Check room status and conflict in one atomic step
  const conflict = await Booking.findOne({
    room: roomId,
    checkInDate: { $lt: checkOutDate },
    checkOutDate: { $gt: checkInDate },
    $or: [
      { status: { $in: ['CONFIRMED', 'CHECKED_IN'] } },
      { status: 'AWAITING_PAYMENT', holdExpiresAt: { $gt: new Date() } }
    ]
  }).session(session);

  if (conflict) {
    throw new Error('Room is no longer available for these dates.');
  }

  const booking = await Booking.create([{
    bookingReference: generateRef(),
    guest: userId,
    room: roomId,
    checkInDate,
    checkOutDate,
    pricingSnapshot: calculatePrices(room.baseNightlyRate, checkInDate, checkOutDate),
    status: 'AWAITING_PAYMENT',
    holdExpiresAt: new Date(Date.now() + 5 * 60 * 1000) // 5 minutes
  }], { session });

  await session.commitTransaction();
  return booking[0];
} catch (err) {
  await session.abortTransaction();
  throw err;
} finally {
  session.endSession();
}
```

### 3.3 Idempotent Safepay Webhook Handling
```javascript
exports.handleSafepayWebhook = async (req, res) => {
  const signature = req.headers['x-sfpy-signature'];
  const isValid = verifySafepayHmac(req.rawBody, signature, process.env.SAFEPAY_WEBHOOK_SECRET);
  if (!isValid) return res.status(401).json({ error: 'Invalid HMAC signature' });

  const { tracker, reference, amount, currency, status } = req.body.data;
  
  // Idempotency: Check if already processed
  const existing = await Payment.findOne({ safepayReference: reference });
  if (existing && existing.status === 'SUCCEEDED') {
    return res.status(200).json({ status: 'ALREADY_PROCESSED' });
  }

  // Update payment and booking
  const payment = await Payment.create({
    bookingId: req.body.data.metadata.bookingId,
    guestId: req.body.data.metadata.guestId,
    transactionType: 'ADVANCE_30',
    paymentMethod: 'SAFEPAY_ONLINE',
    amount,
    currency,
    status: 'SUCCEEDED',
    safepayReference: reference,
    idempotencyKey: `IDEMP-${reference}`,
    receiptNumber: generateReceiptNum(),
    paidAt: new Date()
  });

  await Booking.findByIdAndUpdate(payment.bookingId, {
    status: 'CONFIRMED',
    $unset: { holdExpiresAt: 1 }
  });

  // Real-time broadcast to front-desk
  io.to('receptionists').emit('booking:confirmed', { bookingId: payment.bookingId });

  return res.status(200).json({ status: 'SUCCESS' });
};
```

---

## 4. Implemented API Endpoints Map (Verified)

| Method | Route | Description | Auth / Role |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register new guest | Public (Rate-limited) |
| `POST` | `/api/auth/login` | Login user, return JWT | Public (Rate-limited) |
| `POST` | `/api/auth/forgot-password` | Request password reset OTP email | Public (Rate-limited) |
| `POST` | `/api/auth/reset-forgot-password` | Reset password with OTP | Public (Rate-limited) |
| `GET` | `/api/auth/me` | Fetch authenticated profile | Any Auth |
| `POST` | `/api/auth/update-password` | Update password with current password | Any Auth |
| `GET` | `/api/rooms` | Search & filter room catalog (with dates/location) | Public |
| `GET` | `/api/rooms/:id` | Fetch suite specifications | Public |
| `POST` | `/api/bookings/quote` | Server-validated pricing & availability quote | Public |
| `POST` | `/api/bookings/hold` | Create/renew 5-min locked booking hold | Public |
| `POST` | `/api/bookings/:reference/release-hold` | Free locked room immediately | Public |
| `POST` | `/api/bookings/:reference/confirm` | Confirm booking & dispatch confirmation email | Public |
| `GET` | `/api/bookings/lookup` | Look up reservation by booking reference | Public |
| `GET` | `/api/bookings/:reference/invoice` | Download PDF receipt/invoice | Owner / Staff (`verifyInvoiceAccess`) |
| `POST` | `/api/bookings/:reference/incidentals` | Order in-stay dining/spa/concierge service | Owner / Staff |
| `POST` | `/api/payments/checkout-session` | Initialize Safepay 30% advance checkout | Public |
| `POST` | `/api/payments/verify-session` | Verify payment, confirm booking & email PDF | Public |
| `POST` | `/api/payments/cancel-session` | Cancel payment session & release hold | Public |
| `POST` | `/api/payments/webhook` | Safepay server-to-server webhook listener | Safepay HMAC (Prod) |
| `GET` | `/api/staff/dashboard` | Arrivals (with `guestEmail`), rooms & in-house guests | Receptionist / Admin |
| `POST` | `/api/staff/check-in/:bookingRef` | Check in guest & occupy room | Receptionist / Admin |
| `POST` | `/api/staff/no-show/:bookingRef` | Mark no-show & release suite | Receptionist / Admin |
| `POST` | `/api/staff/folio/:bookingRef/add` | Post extra service charge to folio | Receptionist / Admin |
| `POST` | `/api/staff/check-out/:bookingRef` | Settle folio, check out guest & email invoice | Receptionist / Admin |
| `POST` | `/api/staff/bookings/:bookingRef/send-email` | Re-dispatch PDF receipt/invoice email to guest | Receptionist / Admin |
| `GET` | `/api/staff/shifts/current` | Today's cashier shift summary | Receptionist / Admin |
| `GET` | `/api/housekeeping/dashboard` | Cleaning queue, maintenance tickets & inventory | Housekeeping / Staff / Admin |
| `PATCH` | `/api/housekeeping/tasks/:id/step` | Toggle checklist step (auto-deducts supplies) | Housekeeping / Admin |
| `POST` | `/api/housekeeping/tasks/:id/certify` | Certify room clean & mark `AVAILABLE` | Housekeeping / Admin |
| `POST` | `/api/housekeeping/maintenance` | Log defect & lock room to `MAINTENANCE` | Housekeeping / Staff / Admin |
| `PATCH` | `/api/housekeeping/maintenance/:id/resolve` | Resolve ticket & return room to `AVAILABLE` | Housekeeping / Admin |
| `PATCH` | `/api/housekeeping/inventory/:id/restock` | Restock hotel supplies | Housekeeping / Admin |
| `GET` | `/api/admin/analytics` | Occupancy, ADR, RevPAR & revenue analytics | Admin |
| `GET` | `/api/admin/staff` | List staff accounts | Admin |
| `POST` | `/api/admin/staff` | Create staff account | Admin |
| `PUT` | `/api/admin/staff/:id` | Update staff account | Admin |
| `PATCH` | `/api/admin/staff/:id/status` | Activate/deactivate staff account | Admin |
| `DELETE` | `/api/admin/staff/:id` | Delete staff account | Admin |
| `GET` | `/api/admin/guests` | Guest CRM directory | Admin |
| `POST` | `/api/admin/rooms` | Create new suite | Admin |
| `PUT` | `/api/admin/rooms/:id` | Update suite details | Admin |
| `DELETE` | `/api/admin/rooms/:id` | Delete suite | Admin |
| `PATCH` | `/api/admin/rooms/:id/rate` | Update suite nightly rate | Admin |
| `GET` | `/api/admin/audit-logs` | Review system activity audit trail | Admin |

