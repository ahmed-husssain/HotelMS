# Stayza — Luxury Hotel Management System (HMS)

> **A full-stack hotel booking, guest stay portal, and property operations platform built with the MERN stack.**  
> Supports 4 luxury properties (18 suites across Sindh Coast, Hunza, Lahore, and Murree) with real-time availability, 5-minute checkout holds, 30% Safepay online advance deposits, automated PDF receipts & transactional emails, front desk PMS, housekeeping workflows, and executive analytics.

[![MERN Stack](https://img.shields.io/badge/Stack-MERN-064E3B?style=for-the-badge)](https://mongodb.com)
[![React 19](https://img.shields.io/badge/React-19-0F172A?style=for-the-badge&logo=react)](https://react.dev)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind-v4-38BDF8?style=for-the-badge&logo=tailwindcss)](https://tailwindcss.com)
[![Node.js](https://img.shields.io/badge/Node.js-v20+-339933?style=for-the-badge&logo=node.js)](https://nodejs.org)
[![MongoDB Atlas](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb)](https://mongodb.com)
[![Safepay](https://img.shields.io/badge/Payments-Safepay_30%25-D4AF37?style=for-the-badge)](https://getsafepay.com)

---

## Live Deployments

* **Frontend Web Application:** [https://stayza.web.app](https://stayza.web.app) *(Mirror: [https://habittas.web.app](https://habittas.web.app))*
* **Backend REST API:** [https://hotel-ms-mu.vercel.app](https://hotel-ms-mu.vercel.app)
* **GitHub Repository:** [https://github.com/ahmed-husssain/HotelMS](https://github.com/ahmed-husssain/HotelMS)

---

## Properties & Suites

Stayza manages **18 suites across 4 locations** configured in [`server/src/config/locations.js`](server/src/config/locations.js) and [`client/src/data/locations.js`](client/src/data/locations.js):

| Branch Code | Property | City / Region | Suites |
| :--- | :--- | :--- | :---: |
| `SC` (`sindh-coast`) | Stayza Coastal Sanctuary | Karachi, Sindh | 5 |
| `HZ` (`hunza`) | Stayza Mountain Pavilion | Karimabad, Hunza | 5 |
| `LH` (`lahore`) | Stayza Lahore | Walled City, Lahore | 4 |
| `MR` (`murree`) | Stayza Murree | Bhurban, Murree Hills | 4 |

---

## Key Features

### 1. Guest Booking & In-Stay Portal
* **Suites & Estate Discovery (`/suites`, `/estate`):** Filter suites by property, review capacity/amenities, and launch reservations directly.
* **5-Minute Temporary Hold (`/reserve`):** Creating a hold places the booking in `AWAITING_PAYMENT` with `holdExpiresAt` (+5 minutes) in MongoDB (`availabilityService.js`) to prevent double-booking.
* **Server-Side Zero-Trust Pricing (`pricingService.js`):** Nightly rates, date math, 0% all-inclusive tariff (`taxPercent: 0`), 30% online advance deposit, and 70% remaining balance are calculated exclusively on the backend.
* **Safepay Checkout & Verification (`/payment/verify`, `/confirmation`):** Hosted 30% advance payment with session verification and webhook support (`paymentController.js`).
* **Guest Portal (`/my-stay`):** Self-service hub with digital room key toggle, climate/DND settings, dining/spa/concierge service orders, live folio summary, checkout request, and guest feedback.

### 2. Front Desk Operations (`/reception`, alias `/front-desk`, `/pms`)
* **Arrivals & Departures Queue (`ArrivalsList.jsx`):** View arriving guests (including guest email address on every row), filter by branch or search query, check guests in/out, and mark no-shows.
* **One-Click Email Receipt Re-Dispatch:** Receptionists can send or resend official PDF advance receipts and final tax invoices to the guest's email from the Arrivals row (`[ ✉ Receipt ]`) or the Settlement Modal (`[ ✉ Email to Guest ]`).
* **Visual Room Rack (`RoomRack.jsx`):** Live grid across room statuses (`AVAILABLE`, `OCCUPIED`, `DIRTY`, `CLEANING`, `MAINTENANCE`).
* **Folio Charges & Shift Summary:** Post extra service charges (`AddChargeModal.jsx`), settle remaining balance at check-out (`CheckoutInvoiceModal.jsx`), and view daily cashier shift reconciliation (`ShiftClosingModal.jsx`).

### 3. Housekeeping Operations (`/housekeeping`)
* **Turnover Cleaning Queue (`CleaningQueue.jsx`):** Step-by-step 4-point room checklist that auto-deducts supplies and certifies rooms back to `AVAILABLE`.
* **Guest Service Requests (`GuestRequests.jsx`):** Real-time queue of in-stay dining, spa, and housekeeping orders.
* **Maintenance Tickets (`MaintenanceList.jsx`):** Report room defects (automatically locking the room to `MAINTENANCE`) and resolve repairs.
* **Supplies Inventory (`SuppliesInventory.jsx`):** Track and restock hotel linens and amenities.

### 4. Manager & Admin Console (`/admin`)
* **Executive Analytics (`AnalyticsReport.jsx`):** Occupancy rate, ADR, RevPAR, and revenue metrics across properties.
* **Staff Management (`StaffList.jsx`):** Full CRUD and status toggles for `receptionist`, `housekeeping`, and `admin` accounts.
* **Suite & Pricing Governance (`SuiteBuilder.jsx`, `RoomPricing.jsx`):** Create, edit, delete suites, and update nightly rates directly in MongoDB.
* **Guest Directory & Audit Logs (`GuestList.jsx`, `ActivityLog.jsx`):** Inspect guest history and filter/export immutable system activity logs.

### 5. Automated PDF Invoices & Transactional Emails
* **In-Memory PDF Generation (`invoiceService.js`):** Generates branded Stayza advance deposit receipts and final tax invoices via PDFKit (`GET /api/bookings/:reference/invoice`) alongside a printable web modal (`InvoicePreviewModal.jsx`).
* **Transactional SMTP Emails (`emailService.js`):** Sends booking confirmation PDFs, check-out invoices, and 6-digit password reset OTP codes via Nodemailer (with Ethereal fallback if SMTP credentials are absent in local dev).

---

## User Roles & Access

| Role | Route | Permissions |
| :--- | :--- | :--- |
| **Guest** | `/my-stay` | Browse suites, book rooms, pay 30% deposit, unlock digital key, order in-stay services, submit feedback. |
| **Receptionist** | `/reception` | Manage arrivals/departures, check-in/out guests, post folio charges, send PDF receipt emails, close shifts. |
| **Housekeeping** | `/housekeeping` | Update cleaning checklists, certify clean rooms, fulfill guest orders, log maintenance, restock supplies. |
| **Admin** | `/admin` | Full executive dashboard access: analytics, staff CRUD, suite/rate management, guest directory, audit logs. |

---

## Technology Stack

| Layer | Tools |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, Tailwind CSS v4, React Router v7, Lenis, GSAP, Embla Carousel, Socket.IO Client |
| **Backend** | Node.js, Express 4.21, JWT (`jsonwebtoken`), `bcryptjs`, PDFKit, Nodemailer, Socket.IO |
| **Database** | MongoDB Atlas with Mongoose 8.9 |
| **Payments** | Safepay Sandbox (30% Online Advance Deposit + Webhook Verification) |
| **Media & Hosting** | Cloudinary CDN · Firebase Hosting (Frontend) · Vercel Serverless (Backend API) |

---

## Project Structure

```
Hotel-Management/
├── api/
│   └── index.js                  # Vercel root serverless entrypoint
├── client/                       # Frontend React + Vite application
│   ├── public/                   # Static assets, videos, robots.txt, sitemap.xml
│   └── src/
│       ├── components/           # admin, booking, housekeeping, invoice, navigation, pms, stay, suites
│       ├── context/              # AuthContext, HotelDataContext, ToastContext
│       ├── data/                 # locations.js, residences.js
│       ├── hooks/                # useSmoothScroll.js
│       ├── pages/                # Route pages (Landing, Rooms, Estate, Booking, GuestPortal, FrontDesk, Housekeeping, Admin)
│       ├── services/             # api.js, socket.js
│       └── utils/                # cloudinary.js
├── server/                       # Backend Express API & Socket.IO server
│   ├── api/index.js              # Vercel backend entrypoint
│   ├── server.js                 # Express app + HTTP/Socket.IO bootstrap
│   └── src/
│       ├── config/               # db.js, locations.js
│       ├── controllers/          # admin, auth, booking, housekeeping, payment, room, staffOperations
│       ├── middleware/           # auth.js, rateLimiter.js, rbac.js
│       ├── models/               # ActivityLog, Booking, HousekeepingTask, InventoryItem, MaintenanceRequest, Payment, Room, User
│       ├── routes/               # adminRoutes, authRoutes, bookingRoutes, housekeepingRoutes, paymentRoutes, roomRoutes, staffRoutes
│       ├── services/             # availabilityService, emailService, invoiceService, pricingService
│       ├── tests/                # test_password_otp.js, test_priority2.js
│       └── utils/                # seedData.js
├── docs/                         # PRD, TRD, architecture, agent & security guides
├── postman/                      # Postman collection & local/prod environments
├── firebase.json                 # Firebase Hosting config (stayza & habittas)
└── vercel.json                   # Vercel serverless rewrite config
```

---

## Local Setup & Installation

### 1. Clone Repository
```bash
git clone https://github.com/ahmed-husssain/HotelMS.git
cd HotelMS
```

### 2. Backend Setup
```bash
cd server
npm install
copy .env.example .env
```

Configure `server/.env`:
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGODB_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_secret_jwt_key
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

Seed initial database (18 suites, staff/guest accounts, sample stay, inventory):
```bash
npm run seed
```

Start backend server:
```bash
npm run dev
# Server runs on http://localhost:5000
```

### 3. Frontend Setup
In another terminal:
```bash
cd client
npm install
```

Create `client/.env`:
```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

Start Vite dev server:
```bash
npm run dev
# App opens on http://localhost:5173
```

---

## Pre-Configured Test Accounts

After running `npm run seed` in `server/`, the following accounts are available:

| Role | Primary Email | Legacy Alias | Password | Route |
| :--- | :--- | :--- | :--- | :--- |
| **Admin (GM)** | `admin@gmail.com` | `admin@stayza.com` | `admin123` | `/admin` |
| **Front Desk** | `reception@gmail.com` | `reception@stayza.com` | `reception123` | `/reception` |
| **Housekeeping** | `housekeeping@gmail.com` | `cleaning@stayza.com` | `housekeeping123` | `/housekeeping` |
| **Guest** | `guest@gmail.com` | `guest@stayza.com` | `guest123` | `/my-stay` |

*(Active seeded guest reservation reference: `TH-301-9041` on Suite `SC-301`)*
