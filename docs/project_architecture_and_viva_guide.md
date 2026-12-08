# Stayza / LuxuryStay HMS — Complete Project Architecture & Viva Study Guide

> [!NOTE]
> Yeh unified master guide poore **Stayza / LuxuryStay Hotel Management System (MERN Stack)** ko zero se end tak asaan **Roman Urdu + English technical terms** mein samjhati hai. Is mein aapko cloud deployment (**Firebase + Vercel + MongoDB Atlas**), **Zero-Trust Safepay & RBAC architecture**, **Socket.io + 8s Polling sync**, **complete folder/file map**, **role-by-role portals**, **real-life story walkthroughs**, aur **Top 14 Viva Examiner Q&A** sab ek jagah milenge.

---

## 1. System Overview & Tech Stack

**Stayza HMS** ek luxury multi-location hotel management platform hai jo Pakistan ke **4 branches** (**Sindh Coast Karachi**, **Hunza Valley**, **Lahore**, aur **Murree**) aur **18 curated suites** ko ek single source of truth (**MongoDB Atlas**) par chalata hai ([locations.js](file:///d:/Hotel-Management/server/src/config/locations.js), [seedData.js](file:///d:/Hotel-Management/server/src/utils/seedData.js)).

| Layer | Technology / Library | Purpose & Location |
| :--- | :--- | :--- |
| **Frontend Hosting** | Firebase Hosting (`stayza`) | Static CDN (`client/dist`) with SPA rewrite & `VITE_API_URL` ([firebase.json](file:///d:/Hotel-Management/firebase.json)) |
| **Frontend UI** | React + Vite + React Router | Role-protected portals (`client/src/App.jsx`, `ProtectedRoute.jsx`) |
| **Global State** | React Context API | `AuthContext.jsx` (session/JWT) aur `HotelDataContext.jsx` (rooms, bookings, live sync) |
| **Real-Time Sync** | `Socket.io` + 8s Polling Fallback | `<40ms` WebSocket in Node dev; silent fallback + 8s `syncLiveDashboard` in prod ([socket.js](file:///d:/Hotel-Management/client/src/services/socket.js)) |
| **Backend Hosting** | Vercel Serverless Functions | Express app exported via `api/index.js` & URL normalizer ([vercel.json](file:///d:/Hotel-Management/vercel.json), [server.js](file:///d:/Hotel-Management/server/server.js)) |
| **Backend API** | Node.js + Express.js | 7 modular REST API groups on `/api/*` with rate limiters & JWT/RBAC guards |
| **Database** | MongoDB Atlas + Mongoose | 9 core collections with warm serverless connection reuse ([db.js](file:///d:/Hotel-Management/server/src/config/db.js)) |
| **Payments** | Safepay Sandbox + HMAC-SHA256 | Dynamic advance deposit online + S2S webhook verification (`paymentController.js`) |
| **Docs & Mail** | `pdfkit` + `nodemailer` | In-memory SRB-compliant PDF tax invoices & transactional emails (`invoiceService.js`, `emailService.js`) |

---

## 2. Production Hosting & Cloud Architecture (Firebase + Vercel + MongoDB + Zero-Trust)

Viva mein sabse important architectural sawal yeh hota hai ke **"Aap ka frontend Firebase par hai aur backend Vercel par — yeh dono aapas mein kaise baat karte hain, MongoDB se data kaise share hota hai, aur Safepay + Socket.io serverless environment mein Zero-Trust ke sath kaise chalte hain?"**

### A. Frontend on Firebase Hosting (`client/` -> `client/dist`)
1. **Static CDN Delivery ([firebase.json](file:///d:/Hotel-Management/firebase.json), [.firebaserc](file:///d:/Hotel-Management/.firebaserc)):**
   - Vite command `npm run build` React code ko optimized static HTML/CSS/JS bundles mein compile karta hai (`client/dist`, [vite.config.js](file:///d:/Hotel-Management/client/vite.config.js)).
   - Firebase Hosting (`habitas-ba07e` project, target `stayza`) in static files ko globally serve karta hai.
   - `"rewrites": [{ "source": "**", "destination": "/index.html" }]` ensure karta hai ke `/rooms`, `/reserve`, `/my-stay`, `/reception`, ya `/admin` reload karne par 404 na aaye balkay React Router handle kare.
   - `index.html` par `no-cache` aur hashed JS/CSS/images par `max-age=31536000, immutable` headers lage hain.
2. **Cross-Origin API Bridge ([client/.env.production](file:///d:/Hotel-Management/client/.env.production), [api.js](file:///d:/Hotel-Management/client/src/services/api.js)):**
   - Frontend ke paas **koi bhi secret key, DB URI, ya Safepay merchant key nahi hoti** (`Zero-Secret Frontend`).
   - Production `.env.production` mein sirf public API base URL set hota hai: `VITE_API_URL=https://hotel-ms-mu.vercel.app/api`.
   - `api.js` har request par `${API_BASE}${endpoint}` par native `fetch` bhejta hai, `localStorage` se JWT utha kar `Authorization: Bearer <token>` header mein lagata hai, aur `content-type: application/json` verify karta hai (taa-ke kabhi static fallback HTML aaye to app crash na ho).
   - *Local Dev Note:* Local development mein [vite.config.js](file:///d:/Hotel-Management/client/vite.config.js) `/api` aur `/socket.io` ko seedha `http://localhost:5000` par proxy kar deta hai.

### B. Backend on Vercel Serverless ([vercel.json](file:///d:/Hotel-Management/vercel.json), [api/index.js](file:///d:/Hotel-Management/api/index.js), [server.js](file:///d:/Hotel-Management/server/server.js))
1. **Serverless Entry & Port Rule:**
   - `vercel.json` aur `server/vercel.json` har incoming route `"/(.*)"` ko `"/api"` par rewrite karte hain, jahan [api/index.js](file:///d:/Hotel-Management/api/index.js) (`require('./server/server.js')`) aur [server/api/index.js](file:///d:/Hotel-Management/server/api/index.js) Express `app` ko export karte hain.
   - `server/server.js` ke end mein `if (!process.env.VERCEL)` likha hai: yani **local Node mode** mein `server.listen(PORT)` chalta hai, jabke **Vercel Serverless mode** (`process.env.VERCEL` true) mein port bind nahi hota balkay Vercel directly exported `app` ko request-by-request run karta hai.
2. **Vercel URL Normalizer Middleware:**
   - Jab Vercel rewrite request ko `/api/index.js` ya `/server.js` par bhejta hai, to kabhi-kabhi `req.url` badal jata hai. Is liye `server.js` mein `x-matched-path` ya `x-forwarded-uri` header parh kar `req.url` aur `req.originalUrl` ko asli path (e.g. `/api/bookings/quote`) par restore kiya jata hai.
3. **CORS & Production Secret Guard:**
   - `cors({ origin: process.env.CLIENT_URL || '*', credentials: true })` Firebase origin ko Vercel APIs call karne ki ijazat deta hai.
   - Production startup par `server.js` verify karta hai ke `JWT_SECRET` dev fallback secret na ho — warna server security violation par turant fail-safe exit kar deta hai.

### C. MongoDB Atlas Serverless Sharing ([db.js](file:///d:/Hotel-Management/server/src/config/db.js))
- Serverless lambdas har request par naya DB handshake karein to latency barh jati hai aur MongoDB connection limit hit ho sakti hai.
- Is liye `db.js` ke start mein hi check laga hai:
  - `if (mongoose.connection && mongoose.connection.readyState >= 1) return mongoose.connection`
- Is se warm Vercel containers open MongoDB Atlas socket reuse karte hain. Saare 4 portals (**Guest**, **Reception**, **Housekeeping**, **Admin**) Vercel ke zariye isi ek **MongoDB Atlas** database se read/write karte hain — zero local business state!

### D. Zero-Trust Architecture for Safepay (Firebase <-> Vercel <-> Safepay)
- **Zero Client-Trust Pricing:** Firebase frontend kabhi price, 13% Sindh tax, ya advance % calculate kar ke server ko nahi bhejta — sirf `roomId`, `checkInDate`, aur `checkOutDate` bhejta hai. Vercel [pricingService.js](file:///d:/Hotel-Management/server/src/services/pricingService.js) khud MongoDB se `Room.baseNightlyRate` aur `HotelSettings.depositRate` utha kar calculations karta hai.
- **Keys Isolated on Vercel:** `SAFEPAY_API_KEY` aur `SAFEPAY_WEBHOOK_SECRET` sirf Vercel server environment variables mein rehte hain. Vercel server `sandbox.api.getsafepay.com/order/v1/init` call kar ke checkout URL Firebase browser ko deta hai.
- **Raw Body HMAC Verification:** `server.js` mein `express.json({ verify: (req, res, buf) => { req.rawBody = buf } })` har incoming webhook ka exact raw binary buffer save karta hai. Jab Safepay `/api/payments/webhook` hit karta hai, to `paymentController.js` `req.rawBody` aur `SAFEPAY_WEBHOOK_SECRET` se **HMAC-SHA256** compute kar ke `crypto.timingSafeEqual` se `x-sfpy-signature` match karta hai (timing attacks se bachao + idempotency check).

### E. Socket.io vs Vercel Serverless Sync (`<40ms` + 8s Fallback)
- **Local / Dedicated Node Server:** `server.js` par `new Server(server)` WebSocket host karta hai aur `app.set('io', io)` ke zariye `<40ms` live events fire karta hai.
- **Firebase + Vercel Production:** Vercel serverless lambdas persistent TCP/WebSocket connections hold nahi kartin. Is liye [socket.js](file:///d:/Hotel-Management/client/src/services/socket.js) check karta hai ke agar `VITE_SOCKET_URL` set nahi hai (aur `DEV` nahi hai), to silent noop socket return kare — taa-ke Firebase console mein lagatar WebSocket failures na aayein.
- **Guaranteed Cross-Portal Sync:** Usi waqt [HotelDataContext.jsx](file:///d:/Hotel-Management/client/src/context/HotelDataContext.jsx) har **8 seconds** mein `syncLiveDashboard` polling chala kar MongoDB se fresh state sync karta hai + **`mutationSeqRef` anti-flicker lock** lagata hai taa-ke optimistic updates stale polling response se overwrite na hon.

### Cloud Deployment & Zero-Trust Interconnection Diagram

```mermaid
flowchart TD
    Browser["User Browser (Guest & Staff)"] -->|"HTTPS Static Assets"| FB["Firebase Hosting CDN (stayza / client/dist)"]
    FB -.->|"SPA Bundle (Zero Secrets, VITE_API_URL only)"| Browser

    Browser -->|"HTTPS REST + Bearer JWT (/api/*)"| Vercel["Vercel Serverless Express (api/index.js -> server/server.js)"]
    Vercel -->|"URL Normalizer (x-matched-path) + CORS + rateLimiter + protect/rbac"| Ctrl["Express Controllers & Services"]
    Ctrl <-->|"Mongoose Reuse (readyState >= 1)"| Atlas[("MongoDB Atlas (Single Source of Truth)")]

    Ctrl -->|"POST /order/v1/init (SAFEPAY_API_KEY)"| Safepay["Safepay Sandbox Gateway"]
    Safepay -->|"S2S Webhook (/api/payments/webhook + x-sfpy-signature)"| Vercel
    Ctrl -->|"In-Memory PDF (pdfkit)"| Mail["Nodemailer SMTP Email"]

    Ctrl -.->|"Node Mode: io.emit (<40ms) | Vercel Mode: 8s syncLiveDashboard Polling"| Browser
```

---

## 3. Complete Folder-by-Folder & File-by-File Map

### A. Backend (`server/`)
1. **Entry & Config:**
   - [server.js](file:///d:/Hotel-Management/server/server.js): Express app, `Socket.io` server, `rawBody` capture, Vercel URL normalizer, 7 `/api/*` route mounts, global error handler.
   - [db.js](file:///d:/Hotel-Management/server/src/config/db.js): MongoDB Atlas connection + retry + serverless connection reuse.
   - [locations.js](file:///d:/Hotel-Management/server/src/config/locations.js): 4 hotel properties (`sindh-coast`, `hunza`, `lahore`, `murree`) aur unke suite allocations.
2. **Middleware (`server/src/middleware/`):**
   - [rateLimiter.js](file:///d:/Hotel-Management/server/src/middleware/rateLimiter.js): `loginLimiter` & `registerLimiter` (HTTP `429` brute-force protection).
   - [auth.js](file:///d:/Hotel-Management/server/src/middleware/auth.js): `protect` (JWT verify + DB active check), `verifyBookingOwnerOrStaff`, `verifyInvoiceAccess`.
   - [rbac.js](file:///d:/Hotel-Management/server/src/middleware/rbac.js): `authorize(...allowedRoles)` role guard (`403 Forbidden`).
3. **Database Models (`server/src/models/` — 9 Collections):**
   - [User.js](file:///d:/Hotel-Management/server/src/models/User.js), [Room.js](file:///d:/Hotel-Management/server/src/models/Room.js), [Booking.js](file:///d:/Hotel-Management/server/src/models/Booking.js), [Payment.js](file:///d:/Hotel-Management/server/src/models/Payment.js), [HousekeepingTask.js](file:///d:/Hotel-Management/server/src/models/HousekeepingTask.js), [MaintenanceRequest.js](file:///d:/Hotel-Management/server/src/models/MaintenanceRequest.js), [InventoryItem.js](file:///d:/Hotel-Management/server/src/models/InventoryItem.js), [HotelSettings.js](file:///d:/Hotel-Management/server/src/models/HotelSettings.js), [ActivityLog.js](file:///d:/Hotel-Management/server/src/models/ActivityLog.js).
4. **Business Services (`server/src/services/`):**
   - [pricingService.js](file:///d:/Hotel-Management/server/src/services/pricingService.js): Server-only nights, 13% tax, dynamic `depositRate` split.
   - [availabilityService.js](file:///d:/Hotel-Management/server/src/services/availabilityService.js): Blocks `MAINTENANCE`, overlapping stays, aur active 5-min holds.
   - [invoiceService.js](file:///d:/Hotel-Management/server/src/services/invoiceService.js): `pdfkit` in-memory official tax invoice buffer generator.
   - [emailService.js](file:///d:/Hotel-Management/server/src/services/emailService.js): `nodemailer` confirmation aur check-out PDF email sender (SMTP ya Ethereal fallback).
5. **Routes & Controllers (`server/src/routes/` & `server/src/controllers/`):**

| Route Prefix | Route File | Controller | Key Responsibilities |
| :--- | :--- | :--- | :--- |
| `/api/auth` | [authRoutes.js](file:///d:/Hotel-Management/server/src/routes/authRoutes.js) | [authController.js](file:///d:/Hotel-Management/server/src/controllers/authController.js) | Login, Register (`role: 'guest'`), `/me`, OTP password reset |
| `/api/rooms` | [roomRoutes.js](file:///d:/Hotel-Management/server/src/routes/roomRoutes.js) | [roomController.js](file:///d:/Hotel-Management/server/src/controllers/roomController.js) | Public suites catalog, PMS status update, 4-step checklist |
| `/api/bookings` | [bookingRoutes.js](file:///d:/Hotel-Management/server/src/routes/bookingRoutes.js) | [bookingController.js](file:///d:/Hotel-Management/server/src/controllers/bookingController.js) | Quote, 5-min hold, lookup, digital key, DND, incidentals, checkout request, PDF invoice |
| `/api/payments` | [paymentRoutes.js](file:///d:/Hotel-Management/server/src/routes/paymentRoutes.js) | [paymentController.js](file:///d:/Hotel-Management/server/src/controllers/paymentController.js) | Safepay checkout session, verify redirect, S2S HMAC webhook, cancel hold |
| `/api/staff` | [staffRoutes.js](file:///d:/Hotel-Management/server/src/routes/staffRoutes.js) | [staffOperationsController.js](file:///d:/Hotel-Management/server/src/controllers/staffOperationsController.js) | Reception dashboard, check-in, check-out, no-show, PKT shift Z-report |
| `/api/housekeeping` | [housekeepingRoutes.js](file:///d:/Hotel-Management/server/src/routes/housekeepingRoutes.js) | [housekeepingController.js](file:///d:/Hotel-Management/server/src/controllers/housekeepingController.js) | Housekeeping board, checklist + inventory auto-deduct, certify, maintenance tickets, restock |
| `/api/admin` | [adminRoutes.js](file:///d:/Hotel-Management/server/src/routes/adminRoutes.js) | [adminController.js](file:///d:/Hotel-Management/server/src/controllers/adminController.js) | Executive analytics, suite CRUD, rates, staff CRUD, `HotelSettings`, audit logs |

### B. Frontend (`client/src/`)
1. **Routing & Providers ([App.jsx](file:///d:/Hotel-Management/client/src/App.jsx), [ProtectedRoute.jsx](file:///d:/Hotel-Management/client/src/components/ProtectedRoute.jsx)):**
   - Lazy-loaded routes wrapped in `BrowserRouter > ErrorBoundary > AuthProvider > ToastProvider > HotelDataProvider`.
   - `ProtectedRoute` enforces role navigation (`receptionist`/`admin` -> `/reception`, `housekeeping`/`admin` -> `/housekeeping`, `admin` -> `/admin`).
2. **State & Transport (`client/src/context/`, `services/`, `utils/`):**
   - [AuthContext.jsx](file:///d:/Hotel-Management/client/src/context/AuthContext.jsx): Auth session (`stayza_auth_token`), role detection, Staff CRUD helpers.
   - [HotelDataContext.jsx](file:///d:/Hotel-Management/client/src/context/HotelDataContext.jsx): Central operational state, Socket.io listeners, 8s `syncLiveDashboard`, `mutationSeqRef` anti-flicker lock.
   - [ToastContext.jsx](file:///d:/Hotel-Management/client/src/context/ToastContext.jsx): Live toast notifications.
   - [api.js](file:///d:/Hotel-Management/client/src/services/api.js) & [socket.js](file:///d:/Hotel-Management/client/src/services/socket.js): REST `fetch` client & Socket.io singleton.
   - [residenceCatalog.js](file:///d:/Hotel-Management/client/src/utils/residenceCatalog.js): Merges live MongoDB suites with presentation photos aur `MAINTENANCE`/unpublished rooms ko public catalog aur `stayza_public_suites_cache` se filter karta hai.
3. **Pages & Feature Components (`client/src/pages/` & `components/`):**
   - **Public Website:** `LandingPage.jsx`, `RoomsPage.jsx` (`SuiteSpecsDrawer`, `SuiteSortDropdown`, `RoomsCarousel`), `EstatePage.jsx` (`Estate3DGallery`), `BookingPage.jsx` (`StayDatesForm`, `DateRangePicker`, `GuestInfoForm`, `ExtraServices`, `BookingSummary`, `SafepayCheckoutModal`), `PaymentVerifyPage.jsx`, `ConfirmationPage.jsx` (`InvoicePreviewModal`).
   - **Auth & Guest Hub:** `LoginPage.jsx`, `RegisterPage.jsx`, `GuestPortalPage.jsx` (`BookingLookup`).
   - **Reception Terminal (`FrontDeskPage.jsx`):** `BranchSelectDropdown`, `ArrivalsList`, `RoomRack`, `StaffAvailabilityView`, `CheckInModal`, `AddChargeModal`, `CheckoutInvoiceModal`, `ShiftClosingModal`.
   - **Housekeeping Board (`HousekeepingPage.jsx`):** `CleaningQueue`, `GuestRequests`, `MaintenanceList`, `NewTicketModal`, `SuppliesInventory`.
   - **Admin Console (`AdminPage.jsx`):** `AnalyticsReport`, `StaffList`, `GuestList`, `RoomPricing`, `SuiteBuilder`, `HotelSettings`, `ActivityLog`.

---

## 4. Role-by-Role Portal Breakdown

1. **Public Visitor & Guest (`/`, `/rooms`, `/reserve`, `/my-stay`):**
   - Active non-maintenance suites browse aur compare karta hai.
   - `/reserve` par Zero-Trust quote + Safepay online advance deposit pay karta hai.
   - `/my-stay` mein booking code + email se suite connect kar ke Digital Key lock/unlock, **DND** toggle, room service orders, PDF invoice download, aur checkout request bhej sakta hai.
2. **Receptionist (`/reception` — Role: `receptionist` ya `admin`):**
   - 3 tabs (`FrontDeskPage.jsx`): `QUEUE` (**ArrivalsList** — Check-In, No-Show, Add Folio Charge, Check-Out), `RACK` (**RoomRack** & **StaffAvailabilityView** — live color-coded room grid + DND badges), `ORDERS` (guest room-service feed).
   - **Dynamic Shift Closing (`ShiftClosingModal` -> `getShiftSummary`):** PKT calendar day ke mutabiq opening float, desk cash, POS card slips, aur **aaj check-out hone wale sab guests ka expected cash drawer** (online Safepay minus karke remaining balance + delivered services) dynamically calculate karta hai.
3. **Housekeeping (`/housekeeping` — Role: `housekeeping` ya `admin`):**
   - 4 tabs (`HousekeepingPage.jsx`): `CLEANING` (4-point turnover checklist + Certify Available), `REQUESTS` (`PENDING` -> `DELIVERED` service queue), `MAINTENANCE` (create defect tickets + atomic `MAINTENANCE` room lock), `SUPPLIES` (`InventoryItem` clean stock & laundry tracking).
4. **General Manager / Admin (`/admin` — Role: `admin`):**
   - 6 tabs (`AdminPage.jsx`): `ANALYTICS`, `STAFF` (create/edit/toggle/delete staff — public signup hamesha `role: 'guest'` force karta hai), `GUESTS`, `RESIDENCES` (suite CRUD, rate update, maintenance lock), `SETTINGS` (dynamic `Online Advance Split %` saved to MongoDB `HotelSettings`), `AUDIT` (`ActivityLog` history).

---

## 5. Authentication, JWT & 4-Role RBAC

System **Zero Client-Trust** follow karta hai: `localStorage` mein stored user object sirf UI rendering ke liye hai; har protected API route par backend khud cryptographic verification karta hai.

1. **Login (`POST /api/auth/login` -> [authController.js](file:///d:/Hotel-Management/server/src/controllers/authController.js)):**
   - `loginLimiter` brute-force rokta hai -> `User.findOne({ email }).select('+password')` -> `user.comparePassword(password)` (**bcrypt** cost 10) -> `user.isActive` check (`403` if deactivated) -> `generateToken(user)` (**7-day JWT** `{ id, role }`) -> `ActivityLog.create('USER_LOGIN')`.
2. **Backend Middleware Guards ([auth.js](file:///d:/Hotel-Management/server/src/middleware/auth.js), [rbac.js](file:///d:/Hotel-Management/server/src/middleware/rbac.js)):**
   - `protect`: `Bearer <token>` verify kar ke DB se fresh user (`isActive`) load karta hai.
   - `authorize(...allowedRoles)`: Checks `req.user.role` against allowed roles (`403` on mismatch).
   - `verifyBookingOwnerOrStaff` & `verifyInvoiceAccess`: Protect `/my-stay` and invoice endpoints so guests only access their own bookings.

---

## 6. Core Business Workflows — Real-Life Kahaniyan (End-to-End Trace)

### Kahani 1: Zero-Trust Pricing, 5-Min Hold & Safepay S2S Confirmation
1. **Quote (`POST /api/bookings/quote`):** Guest `/reserve` par dates chunta hai -> [pricingService.js](file:///d:/Hotel-Management/server/src/services/pricingService.js) MongoDB se room rate aur dynamic `HotelSettings.depositRate` (default `30%`, range `1–100%`) parh kar 13% Sindh tax aur `advanceAmount` / `balanceDue` calculate karta hai.
2. **Pessimistic Hold (`POST /api/bookings/hold`):** [availabilityService.js](file:///d:/Hotel-Management/server/src/services/availabilityService.js) `checkRoomAvailability` check karta hai ke suite `MAINTENANCE` mein na ho, koi overlap stay na ho, aur koi active `holdExpiresAt > now` na ho. Clear hone par `AWAITING_PAYMENT` + `5-minute holdExpiresAt` save hota hai.
3. **Safepay Checkout (`POST /api/payments/checkout-session`):** Server `holdExpiresAt` ko **+5 min renew** karta hai taa-ke OTP dalte waqt koi suite na le le, phir `sandbox.api.getsafepay.com/order/v1/init` par order banata hai (offline network par deterministic fallback token).
4. **Dual Confirmation (Webhook + Redirect) & PDF Email:**
   - **Authoritative Webhook (`POST /api/payments/webhook`):** Safepay server-to-server hit karta hai (even agar guest tab band kar de). Backend `req.rawBody` par **HMAC-SHA256 + `crypto.timingSafeEqual`** se `x-sfpy-signature` verify karta hai aur **Idempotency Guard** (`Payment.findOne({ safepayReference, status: 'SUCCEEDED' })`) duplicate ledger rokta hai.
   - **Redirect Fast-Path (`/payment/verify` -> `verifyCheckoutSession`):** Booking `CONFIRMED`, `Payment` (`ADVANCE_30`, `SAFEPAY_ONLINE`) saved, guest auto-login JWT issued, `io.to('receptionists').emit('booking:confirmed')` fired, aur [invoiceService.js](file:///d:/Hotel-Management/server/src/services/invoiceService.js) + [emailService.js](file:///d:/Hotel-Management/server/src/services/emailService.js) **in-memory PDF Advance Receipt** email kar dete hain.

```mermaid
sequenceDiagram
    actor Guest
    participant FE as Frontend on Firebase (/reserve)
    participant API as Express on Vercel
    participant DB as MongoDB Atlas
    participant SP as Safepay Sandbox

    Guest->>FE: Select Dates & Suite
    FE->>API: POST /api/bookings/quote
    API->>DB: Read Room Rate & HotelSettings (depositRate)
    API-->>FE: Server-Calculated Total + Advance Split + 13% Tax

    Guest->>FE: Enter Details & Click Reserve
    FE->>API: POST /api/bookings/hold
    API->>DB: checkRoomAvailability (Check Overlaps, Maintenance, Active Holds)
    API->>DB: Save Booking (AWAITING_PAYMENT, holdExpiresAt = +5m)
    API-->>FE: Booking Reference + Hold Timer

    FE->>API: POST /api/payments/checkout-session
    API->>DB: Extend holdExpiresAt (+5m)
    API->>SP: POST /order/v1/init (advanceAmount)
    SP-->>API: Tracker Token & Checkout URL
    API-->>FE: Redirect Guest to Safepay

    Guest->>SP: Complete Card/Wallet Payment
    SP->>API: POST /api/payments/webhook (x-sfpy-signature HMAC)
    API->>API: Verify HMAC (req.rawBody) + Check Idempotency
    API->>DB: Booking -> CONFIRMED + Payment Ledger + ActivityLog
    API-->>Guest: Send In-Memory PDF Receipt Email
    SP-->>FE: Redirect to /payment/verify
    FE->>API: POST /api/payments/verify-session
    API-->>FE: Confirmed Booking + Guest Auto-Login JWT
```

---

### Kahani 2: In-Stay Hub (`/my-stay`), Delivery Billing aur Check-Out -> Cleaning Loop
1. **DND Toggle (`PATCH /api/bookings/:reference/settings`):** `booking.inStaySettings.isDND` update hota hai aur `io.emit('room:dnd_changed')` Reception + Housekeeping boards par live badge update karta hai.
2. **Service Order & Billing Rule (`addIncidental` -> `updateIncidentalStatus`):**
   - Order place hone par `status: 'PENDING'` aur `io.emit('service:ordered')` fire hota hai — **abhi bill nahi badhta**.
   - Jab Housekeeping ya Staff order ko **`DELIVERED`** mark karta hai, tab `totalAmount` aur `balanceDue` mein price add hota hai aur `io.emit('service:updated')` broadcast hota hai.
3. **Check-In, Checkout Request & Check-Out (`staffOperationsController.js`):**
   - `checkInGuest`: `CONFIRMED -> CHECKED_IN`, Room -> `OCCUPIED`.
   - `requestCheckout`: Guest `/my-stay` se checkout mangta hai -> `CHECKOUT_REQUESTED` + `io.emit('booking:checkout_requested')`.
   - `checkOutGuest`: Remaining balance settle hota hai, Booking `CHECKED_OUT` hoti hai, **Room automatically `DIRTY` banta hai**, `room:status_changed` & `booking:checked_out` emit hote hain, aur final **Official Tax Invoice PDF** email hota hai.
4. **Housekeeping 4-Step Turnover & Auto Inventory Deduction (`housekeepingController.js`):**
   - `toggleChecklistStep`: `linen` tick karne par **1 Bed Sheet + 2 Bath Towels** (`InventoryItem`) deduct hote hain; `bathSalts` par **1 Soap & Shampoo**; `minibar` par **2 Water Bottles + 1 Tea/Coffee Kit + 1 Snack**. 4/4 steps -> `INSPECTED`.
   - `certifyRoom`: Room ko dubara `AVAILABLE` mark karta hai -> public catalog mein bookings ke liye khul jata hai.

### Kahani 3: Maintenance Lock & Dynamic Admin Policy (`HotelSettings`)
- **Maintenance Lock (`createMaintenanceTicket` / `adminController.js`):** `Room.status = 'MAINTENANCE'` set hone par [roomController.js](file:///d:/Hotel-Management/server/src/controllers/roomController.js) aur [residenceCatalog.js](file:///d:/Hotel-Management/client/src/utils/residenceCatalog.js) us room ko public website aur cache (`stayza_public_suites_cache`) se hide kar dete hain, aur `availabilityService.js` booking hold block kar deta hai.
- **Dynamic Policy (`PUT /api/admin/settings`):** Admin `depositRate` (`1–100%`) update kare to MongoDB `HotelSettings` save hota hai, `io.emit('settings:updated')` fire hota hai, aur `/reserve` par quote + Safepay checkout turant naye percentage se calculate hota hai.

```mermaid
stateDiagram-v2
    [*] --> AVAILABLE: Suite Created / Certified
    AVAILABLE --> OCCUPIED: Reception Check-In
    OCCUPIED --> DIRTY: Guest Check-Out (checkOutGuest)
    DIRTY --> CLEANING: Checklist Step Started
    CLEANING --> INSPECTED: 4-Point Checklist Complete
    INSPECTED --> AVAILABLE: Housekeeping Certify Room
    DIRTY --> AVAILABLE: certifyRoom Override
    AVAILABLE --> MAINTENANCE: Defect Ticket / Admin Lock
    DIRTY --> MAINTENANCE: Defect Reported (createMaintenanceTicket)
    MAINTENANCE --> AVAILABLE: Ticket Resolved / Admin Unlock
```

---

## 7. Deep-Dive: `Socket.io` Cross-Site Nervous System & Anti-Flicker Sync

1. **Live WebSocket (`<40ms`):** [server.js](file:///d:/Hotel-Management/server/server.js) `app.set('io', io)` expose karta hai; [socket.js](file:///d:/Hotel-Management/client/src/services/socket.js) 5 hooks (`subscribeToRoomUpdates`, `subscribeToFolioUpdates`, `subscribeToBookingEvents`, `subscribeToServiceEvents`, `subscribeToSettingsUpdates`) ke zariye [HotelDataContext.jsx](file:///d:/Hotel-Management/client/src/context/HotelDataContext.jsx) update karta hai.
2. **Serverless Fallback & `mutationSeqRef` Guard:** Firebase + Vercel serverless prod par `socket.js` silent noop emitter return karta hai aur `HotelDataContext.jsx` har **8 seconds** mein `syncLiveDashboard` polling chala kar MongoDB se sync karta hai. Har optimistic UI click par `mutationSeqRef` increment hota hai taake raaste mein aati hui purani polling responses UI ko wapis flicker na karein.

| Event Name | Backend Emitter (File & Action) | Frontend Subscriber / Handling | Connected Portals Effect |
| :--- | :--- | :--- | :--- |
| `room:status_changed` | `roomController.js`, `staffOperationsController.js` | `subscribeToRoomUpdates` -> `HotelDataContext.jsx` | Reception rack, Housekeeping queue & public sync |
| `room:checklist_updated` | `roomController.js` (`updateCleaningTask`) | `subscribeToRoomUpdates` -> `HotelDataContext.jsx` | Housekeeping 4-step checklist & status sync |
| `folio:charge_added` | `staffOperationsController.js` | `subscribeToFolioUpdates` -> `HotelDataContext.jsx` | Reception folio & guest balance live update |
| `booking:checked_in` | `staffOperationsController.js` (`checkInGuest`) | `subscribeToBookingEvents` -> `HotelDataContext.jsx` | Arrivals list & Occupied room state |
| `booking:checked_out` | `staffOperationsController.js` (`checkOutGuest`) | `subscribeToBookingEvents` -> `HotelDataContext.jsx` | Departures complete, room flips `DIRTY` |
| `booking:checkout_requested` | `bookingController.js` (`requestCheckout`) | `subscribeToBookingEvents` -> `HotelDataContext.jsx` | Receptionist ko instant checkout alert |
| `service:ordered` | `bookingController.js` (`addIncidental`) | `subscribeToServiceEvents` -> `HotelDataContext.jsx` | Guest `/my-stay` order appears in HK & Reception |
| `service:updated` | `bookingController.js` (`updateIncidentalStatus`) | `subscribeToServiceEvents` -> `HotelDataContext.jsx` | `DELIVERED` update par Guest portal & folio sync |
| `room:dnd_changed` | `bookingController.js` (`updateInStaySettings`) | `subscribeToServiceEvents` -> `HotelDataContext.jsx` | DND badge Reception & HK par live show hota hai |
| `settings:updated` | `adminController.js` (`updateHotelSettings`) | `subscribeToSettingsUpdates` -> `HotelDataContext.jsx` | Reserve page par dynamic `depositRate` live update |

> [!TIP]
> **Extra Server-Side Events:** Backend par `booking:confirmed` (`io.to('receptionists')` in `paymentController.js`), `booking:no_show`, `service:cancelled`, aur suite CRUD events (`room:created`, `room:updated`, `room:deleted`, `room:rate_updated`) bhi emit hote hain; jab WebSocket room active na ho ya serverless mode ho to 8-second `syncLiveDashboard` polling in sab ko MongoDB se sync kar deti hai.

---

## 8. MongoDB Collections, ER Relationships & Security Invariants

```mermaid
erDiagram
    USER ||--o{ BOOKING : "books or owns"
    USER ||--o{ ACTIVITYLOG : "performs action"
    ROOM ||--o{ BOOKING : "reserved in"
    ROOM ||--o{ HOUSEKEEPINGTASK : "cleaned via"
    ROOM ||--o{ MAINTENANCEREQUEST : "locked by"
    BOOKING ||--o{ PAYMENT : "settled via"

    USER {
        ObjectId _id
        string name
        string email
        string role "guest | receptionist | housekeeping | admin"
        boolean isActive
    }
    ROOM {
        ObjectId _id
        string roomNumber
        string locationId
        number baseNightlyRate
        string status "AVAILABLE | OCCUPIED | DIRTY | CLEANING | INSPECTED | MAINTENANCE"
    }
    BOOKING {
        string bookingReference
        date checkInDate
        date checkOutDate
        object pricingSnapshot
        string status
        date holdExpiresAt
        array incidentals
    }
    PAYMENT {
        string transactionType "ADVANCE_30 | BALANCE_70 | EXTRA_SERVICE"
        string paymentMethod "SAFEPAY_ONLINE | CASH_AT_DESK | CARD_POS"
        number amount
        string safepayReference
        string status
    }
```

| Model | Key Fields | Critical Rule / Invariant |
| :--- | :--- | :--- |
| **User** | `name`, `email` (unique), `password` (`select: false`), `role`, `assignedLocation`, `isActive` | Password bcrypt cost `10`; inactive user blocked by `protect` |
| **Room** | `roomNumber`, `locationId`, `baseNightlyRate`, `status`, `cleaningTasks`, `maintenance`, `isPublished` | `MAINTENANCE` rooms public search/booking mein hide & blocked |
| **Booking** | `bookingReference`, `room`, `checkInDate`, `checkOutDate`, `pricingSnapshot`, `status`, `holdExpiresAt`, `incidentals[]` | `pricingSnapshot` sirf server calculate karta hai; `holdExpiresAt` double-booking rokta hai |
| **Payment** | `bookingId`, `transactionType`, `paymentMethod`, `amount`, `safepayReference`, `status` | Append-only financial ledger; `safepayReference` enforces idempotency |
| **HousekeepingTask** | `room`, `roomNumber`, `checklist` (`linen`, `bathSalts`, `minibar`, `inspection`), `status` | Steps check karne par `InventoryItem` stock auto-deduct hota hai |
| **MaintenanceRequest** | `room`, `issueCategory`, `priority`, `status` (`REPORTED`, `IN_PROGRESS`, `RESOLVED`) | Ticket banne par room atomically `MAINTENANCE` lock ho sakta hai |
| **InventoryItem** | `name` (unique), `category`, `inStock`, `inLaundry`, `minAlertLevel` | `inStock` / `inLaundry` non-negative validated (`min: 0`) |
| **HotelSettings** | `key: 'default'`, `depositRate` (`1..100`), `taxRate`, `checkInTime`, `checkOutTime` | Dynamic advance deposit % controlling backend quote & Safepay checkout |
| **ActivityLog** | `userId`, `actorName`, `action`, `category`, `targetModel`, `targetId`, `details` | Permanent audit trail for security & operations |

---

## 9. Top 14 Viva Examiner Questions & Crisp Answers

1. **Q: Firebase (Frontend) aur Vercel (Backend) alag hosts par hone ke bawajood securely kaise connect hote hain?**
   - **A:** Firebase static SPA (`client/dist`) sirf public `VITE_API_URL` (`https://hotel-ms-mu.vercel.app/api`) par HTTPS calls bhejta hai with `Authorization: Bearer <JWT>`. Vercel par `vercel.json` + `api/index.js` Express app chalata hai, `server.js` ka `cors` Firebase origin allow karta hai, aur `x-matched-path` middleware exact routes restore karta hai.

2. **Q: Vercel Serverless functions har request par MongoDB Atlas se dobara connect ho kar slow kyun nahi hotin?**
   - **A:** [db.js](file:///d:/Hotel-Management/server/src/config/db.js) mein `if (mongoose.connection && mongoose.connection.readyState >= 1) return mongoose.connection` check laga hai, jo warm serverless instances par existing MongoDB socket reuse karta hai.

3. **Q: Aap ke system mein "Zero-Trust Pricing" aur "Zero-Secret Frontend" kya hai?**
   - **A:** Firebase frontend ke paas na koi `SAFEPAY_API_KEY` hai, na `JWT_SECRET`, na `MONGODB_URI`, aur na hi frontend price decide kar sakta hai. Client sirf dates aur `roomId` bhejta hai; Vercel par [pricingService.js](file:///d:/Hotel-Management/server/src/services/pricingService.js) DB se rate aur `HotelSettings.depositRate` utha kar 13% tax aur advance calculate karta hai.

4. **Q: Do users ek hi waqt ek hi suite book karne ki koshish karein to double-booking kaise roki jati hai?**
   - **A:** `createHold` (`POST /api/bookings/hold`) aur [availabilityService.js](file:///d:/Hotel-Management/server/src/services/availabilityService.js) **5-minute Pessimistic Concurrency Hold (`holdExpiresAt`)** lagate hain, aur Safepay checkout initiate hone par ye hold `+5 min` renew bhi hota hai.

5. **Q: Safepay par payment ke baad agar guest browser tab band kar de to booking confirm kaise hoti hai?**
   - **A:** **Safepay S2S Webhook (`POST /api/payments/webhook`)** se! Safepay directly Vercel backend ko hit karta hai. [server.js](file:///d:/Hotel-Management/server/server.js) `express.json({ verify })` ke zariye `req.rawBody` preserve karta hai, jis par `paymentController.js` **HMAC-SHA256 + `crypto.timingSafeEqual`** se `x-sfpy-signature` verify kar ke booking confirm aur PDF email bhejta hai.

6. **Q: Agar Safepay same webhook 2 baar retry kare to double payment entry kyun nahi banti?**
   - **A:** [paymentController.js](file:///d:/Hotel-Management/server/src/controllers/paymentController.js) mein **Idempotency Guard** (`Payment.findOne({ safepayReference: trackerToken, status: 'SUCCEEDED' })`) laga hai jo duplicate webhook retries ko `200 OK` de kar ignore kar deta hai.

7. **Q: Authentication aur RBAC mein client aur server kaise kaam karte hain?**
   - **A:** Login par **bcrypt** verify aur 7-day **JWT** (`{ id, role }`) milta hai. Har private route par `protect` JWT decode kar ke DB se user + `isActive` verify karta hai, aur `authorize(...roles)` `403` guard enforce karta hai. Frontend par `ProtectedRoute.jsx` sirf UX navigation ke liye hai.

8. **Q: Kya koi user register karte waqt payload mein `role: 'admin'` bhej kar admin ban sakta hai?**
   - **A:** Nahi. Public registration strictly `role: 'guest'` force karta hai. Staff accounts sirf logged-in `admin` hi `/api/admin/staff` ke zariye create kar sakta hai.

9. **Q: `Socket.io` Vercel serverless production mein kaise behave karta hai aur sync kaise chalta hai?**
   - **A:** Local/Node mode (`!process.env.VERCEL`) mein `Socket.io` `<40ms` live WebSocket events push karta hai. Vercel serverless + Firebase prod par [socket.js](file:///d:/Hotel-Management/client/src/services/socket.js) silent noop fallback mein rehta hai (zero console errors) aur [HotelDataContext.jsx](file:///d:/Hotel-Management/client/src/context/HotelDataContext.jsx) ki **8-second `syncLiveDashboard` polling** + **`mutationSeqRef` anti-flicker lock** sab screens ko sync rakhti hai.

10. **Q: Guest jab room service order karta hai to kya us ke bill mein paisa foran add ho jata hai?**
    - **A:** Nahi! `addIncidental` par item `PENDING` rehta hai. Guest ko bill tab lagta hai jab staff `updateIncidentalStatus` se use **`DELIVERED`** mark kare.

11. **Q: Check-out aur Housekeeping turnover ek doosre se kaise linked hain?**
    - **A:** `checkOutGuest` booking `CHECKED_OUT` kar ke **Room status automatically `DIRTY`** karta hai. Housekeeping 4-point checklist (`linen`, `bathSalts`, `minibar`, `inspection`) complete kar ke `InventoryItem` stock deduct karti hai aur `certifyRoom` se room ko dubara `AVAILABLE` banati hai.

12. **Q: Agar room `MAINTENANCE` mein lock ho to public website aur UI par state flicker kaise rukti hai?**
    - **A:** Backend `Room.status = 'MAINTENANCE'` save karta hai, [residenceCatalog.js](file:///d:/Hotel-Management/client/src/utils/residenceCatalog.js) public cache aur catalog se `MAINTENANCE` rooms hide kar deta hai, aur `HotelDataContext.jsx` ka `mutationSeqRef` purani in-flight polling responses discard kar ke flicker rokta hai.

13. **Q: Shift Closing Modal mein Expected Cash Drawer static hai ya dynamic?**
    - **A:** Dynamic hai (`getShiftSummary` in [staffOperationsController.js](file:///d:/Hotel-Management/server/src/controllers/staffOperationsController.js)). Backend **PKT calendar day** ke mutabiq desk cash, POS card slips, aur us din ke `expectedCheckouts` ki remaining balance + delivered services dynamically compute karta hai (online Safepay advance exclude kar ke).

14. **Q: PDF Tax Invoice kahan banta hai aur server disk par storage kyun nahi bharti?**
    - **A:** [invoiceService.js](file:///d:/Hotel-Management/server/src/services/invoiceService.js) `pdfkit` use kar ke PDF directly **in-memory Buffer** mein build karta hai aur [emailService.js](file:///d:/Hotel-Management/server/src/services/emailService.js) use seedha email attachment ke taur par bhej deta hai — **zero disk footprint** (Vercel serverless read-only filesystem ke liye bhi perfect!).
