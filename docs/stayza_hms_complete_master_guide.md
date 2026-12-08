# Stayza / LuxuryStay HMS — Complete Project Master Guide (Roman Urdu + English)

> [!NOTE]
> Yeh guide poore **Stayza / LuxuryStay Hotel Management System (MERN Stack)** ko zero se end tak asaan **Roman Urdu + English technical terms** mein samjhati hai. Is mein aapko **3 cheezein** ek saath milengi:
> 1. **Folder-by-Folder & File-by-File Map** — Har file kya karti hai aur kis se connected hai.
> 2. **Role-by-Role Portal Breakdown** — Guest, Receptionist, Housekeeping aur Admin ke portals andar se kaise kaam karte hain.
> 3. **Real-Life Kahaniyan (End-to-End Wiring)** — Ek button click hone se lekar Express, MongoDB, Safepay, Email/PDF aur `Socket.io` ke zariye doosre screens update hone tak poori chain.

---

## Hissa 1: Poora System Ek Nazar Mein (The Big Picture)

Sochiye ke **Stayza** ek luxury hotel chain hai jis ke **4 branches** hain (**Sindh Coast Karachi**, **Hunza Valley**, **Lahore**, aur **Murree**) aur **18 curated suites** hain ([locations.js](file:///d:/Hotel-Management/server/src/config/locations.js), [seedData.js](file:///d:/Hotel-Management/server/src/utils/seedData.js)).

Is hotel ko chalane ke liye **2 hissay** aapas mein baat karte hain:
1. **Frontend (`client/` — React + Vite):** Yeh wo cheez hai jo user browser mein dekhta hai. Is mein public website (`/`, `/rooms`, `/estate`, `/reserve`), guest ka in-stay portal (`/my-stay`), aur staff ke 3 private dashboards (`/reception`, `/housekeeping`, `/admin`) shamil hain.
2. **Backend (`server/` — Node.js + Express + MongoDB Atlas):** Yeh asal dimaag (brain) hai. Price calculate karna, double-booking rokna, password hash karna, Safepay se payment verify karna, PDF invoice banana, emails bhejna, aur `Socket.io` se sab dashboards ko live update bhejna **sirf backend karta hai**. Frontend kisi bhi cheez par khud bharosa nahi karta (**Zero-Trust Architecture**).

```mermaid
flowchart TD
    subgraph ClientSide["Frontend React SPA (client/src/)"]
        Pub["Public Pages (Landing, Rooms, Estate, Reserve)"]
        MyStay["Guest In-Stay Hub (/my-stay)"]
        Rec["Front Desk Terminal (/reception)"]
        HK["Housekeeping Board (/housekeeping)"]
        Adm["GM Admin Panel (/admin)"]
        Ctx["Context Brain (AuthContext + HotelDataContext)"]
        ApiJS["API Client (client/src/services/api.js)"]
        SockClient["Socket Client (client/src/services/socket.js)"]
    end

    subgraph ServerSide["Backend Express Server (server/)"]
        Entry["server.js (Express App + Socket.io Server)"]
        MW["Middleware (rateLimiter, protect JWT, authorize RBAC)"]
        Routes["7 Route Modules (/api/auth, rooms, bookings, payments, staff, housekeeping, admin)"]
        Ctrl["Controllers (Business Request Handlers)"]
        Svc["Services (pricing, availability, invoice PDF, email)"]
        DB[("MongoDB Atlas (9 Mongoose Models)")]
    end

    ExtSP["Safepay Sandbox Payment Gateway"]

    Pub --> Ctx
    MyStay --> Ctx
    Rec --> Ctx
    HK --> Ctx
    Adm --> Ctx
    Ctx --> ApiJS
    ApiJS -->|"HTTPS REST + Bearer JWT"| Entry
    Entry --> MW --> Routes --> Ctrl
    Ctrl --> Svc
    Ctrl --> DB
    Svc --> DB
    Ctrl -->|"req.app.get('io').emit()"| SockClient
    SockClient -.->|"Live WebSocket or 8s Polling Fallback"| Ctx
    Ctrl <-->|"Order Init & S2S HMAC Webhook"| ExtSP
```

---

## Hissa 2: Complete Folder-by-Folder & File-by-File Map

### A. Backend Structure (`server/`)

`server/` ke andar saara secure logic aur database connectivity rehti hai:

1. **Entry Point — [server.js](file:///d:/Hotel-Management/server/server.js)**
   - Express app banata hai aur us ke upar **HTTP + Socket.io server** start karta hai.
   - `app.set('io', io)` set karta hai taa-ke kisi bhi controller ke andar `req.app.get('io')` bol kar live signal bheja ja sake.
   - Vercel deployment par URL normalize karne ke liye `x-matched-path` middleware chalata hai aur saare **7 `/api/*` routes** mount karta hai.

2. **Database & Branch Config (`server/src/config/`)**
   - [db.js](file:///d:/Hotel-Management/server/src/config/db.js): MongoDB Atlas se Mongoose connection banata hai, retry logic rakhta hai, aur Vercel serverless ke liye existing connection reuse karta hai.
   - [locations.js](file:///d:/Hotel-Management/server/src/config/locations.js): 4 hotel branches (`sindh-coast`, `hunza`, `lahore`, `murree`) ke codes (`SC`, `HZ`, `LH`, `MR`), addresses, aur details store karta hai.

3. **Security Gatekeepers (`server/src/middleware/`)**
   - [rateLimiter.js](file:///d:/Hotel-Management/server/src/middleware/rateLimiter.js): In-memory sliding window rate limiter (`loginLimiter`, `registerLimiter`). Agar koi hacker lagatar wrong passwords try kare to **HTTP 429 Too Many Requests** bhej kar block kar deta hai.
   - [auth.js](file:///d:/Hotel-Management/server/src/middleware/auth.js):
     - `protect`: Request ke header se `Authorization: Bearer <token>` nikalta hai, `JWT_SECRET` se signature verify karta hai, aur DB se fresh user (`isActive` check ke sath) `req.user` mein daalta hai.
     - `verifyBookingOwnerOrStaff` & `verifyInvoiceAccess`: Check karte hain ke guest sirf *apni* booking aur invoice dekh sake, kisi doosre guest ki nahi.
   - [rbac.js](file:///d:/Hotel-Management/server/src/middleware/rbac.js): `authorize(...allowedRoles)` — check karta hai ke logged-in user ka role (`guest`, `receptionist`, `housekeeping`, `admin`) us route ke liye allowed hai ya nahi, warna `403 Forbidden`.

4. **Database Blueprints (`server/src/models/` — 9 Collections)**
   - [User.js](file:///d:/Hotel-Management/server/src/models/User.js): Users (`name`, `email`, `password`, `role`, `assignedLocation`, `isActive`, `preferences`). Save hone se pehle `bcrypt` (cost 10) password hash karta hai.
   - [Room.js](file:///d:/Hotel-Management/server/src/models/Room.js): Suites (`roomNumber`, `locationId`, `baseNightlyRate`, `status`, `cleaningTasks`, `maintenance`, `isPublished`). Status sirf in 6 mein se ek ho sakta hai: `AVAILABLE`, `OCCUPIED`, `DIRTY`, `CLEANING`, `INSPECTED`, `MAINTENANCE`.
   - [Booking.js](file:///d:/Hotel-Management/server/src/models/Booking.js): Reservations (`bookingReference`, `room`, `checkInDate`, `checkOutDate`, `pricingSnapshot`, `status`, `holdExpiresAt`, `digitalKeyAccess`, `inStaySettings`, `incidentals[]`).
   - [Payment.js](file:///d:/Hotel-Management/server/src/models/Payment.js): Financial ledger (`bookingId`, `transactionType` jaise `ADVANCE_30` ya `BALANCE_70`, `paymentMethod` jaise `SAFEPAY_ONLINE` ya `CASH_AT_DESK`, `amount`, `safepayReference`, `status`).
   - [HousekeepingTask.js](file:///d:/Hotel-Management/server/src/models/HousekeepingTask.js): Room turnover tasks aur 4-point checklist (`linen`, `bathSalts`, `minibar`, `inspection`).
   - [MaintenanceRequest.js](file:///d:/Hotel-Management/server/src/models/MaintenanceRequest.js): Defects/repairs (`issueCategory`, `priority`, `status`: `REPORTED` -> `IN_PROGRESS` -> `RESOLVED`).
   - [InventoryItem.js](file:///d:/Hotel-Management/server/src/models/InventoryItem.js): 7 everyday hotel supplies (linens aur consumables) ke `inStock` aur `inLaundry` counts.
   - [HotelSettings.js](file:///d:/Hotel-Management/server/src/models/HotelSettings.js): Singleton document (`key: 'default'`) jis mein dynamic `depositRate` (`1–100%`), `taxRate`, check-in/out timings save rehti hain.
   - [ActivityLog.js](file:///d:/Hotel-Management/server/src/models/ActivityLog.js): Har login, booking, delivery, cleaning certification, aur maintenance action ka permanent audit trail.

5. **Core Business Brain (`server/src/services/`)**
   - [pricingService.js](file:///d:/Hotel-Management/server/src/services/pricingService.js): Nights calculate karta hai, **13% Sindh Hospitality Tax** lagata hai, aur `HotelSettings.depositRate` (default 30%) ke mutabiq online advance aur front-desk remaining balance split karta hai.
   - [availabilityService.js](file:///d:/Hotel-Management/server/src/services/availabilityService.js): Check karta hai ke koi suite `MAINTENANCE` mein to nahi, us par koi unresolved maintenance ticket to nahi, aur requested dates par koi `CONFIRMED`, `CHECKED_IN` ya active 5-min `AWAITING_PAYMENT` hold overlap to nahi kar raha.
   - [invoiceService.js](file:///d:/Hotel-Management/server/src/services/invoiceService.js): `pdfkit` ke zariye memory ke andar (zero disk footprint) official Stayza Tax Invoice PDF buffer banata hai.
   - [emailService.js](file:///d:/Hotel-Management/server/src/services/emailService.js): `nodemailer` (configured SMTP ya dev mein Ethereal test inbox fallback) se booking confirmation aur check-out PDF invoice emails bhejta hai.

6. **Routes & Controllers (`server/src/routes/` & `server/src/controllers/`)**
   - **Auth:** [authRoutes.js](file:///d:/Hotel-Management/server/src/routes/authRoutes.js) -> [authController.js](file:///d:/Hotel-Management/server/src/controllers/authController.js) (Login, Register, `/me`, OTP Password Reset)
   - **Rooms:** [roomRoutes.js](file:///d:/Hotel-Management/server/src/routes/roomRoutes.js) -> [roomController.js](file:///d:/Hotel-Management/server/src/controllers/roomController.js) (Public suites, PMS status toggle, checklist sync)
   - **Bookings:** [bookingRoutes.js](file:///d:/Hotel-Management/server/src/routes/bookingRoutes.js) -> [bookingController.js](file:///d:/Hotel-Management/server/src/controllers/bookingController.js) (Quote, 5-min Hold, Confirm, Lookup, Digital Key, DND, Incidentals, Checkout Request, Feedback, Invoice Download)
   - **Payments:** [paymentRoutes.js](file:///d:/Hotel-Management/server/src/routes/paymentRoutes.js) -> [paymentController.js](file:///d:/Hotel-Management/server/src/controllers/paymentController.js) (Safepay Checkout Session, Redirect Verification, Authoritative S2S Webhook)
   - **Front Desk:** [staffRoutes.js](file:///d:/Hotel-Management/server/src/routes/staffRoutes.js) -> [staffOperationsController.js](file:///d:/Hotel-Management/server/src/controllers/staffOperationsController.js) (Dashboard, Check-In, Check-Out, No-Show, Dynamic Shift Z-Report)
   - **Housekeeping:** [housekeepingRoutes.js](file:///d:/Hotel-Management/server/src/routes/housekeepingRoutes.js) -> [housekeepingController.js](file:///d:/Hotel-Management/server/src/controllers/housekeepingController.js) (Board, Checklist + Inventory Auto-Deduct, Certify Available, Maintenance Tickets, Restock)
   - **Admin / GM:** [adminRoutes.js](file:///d:/Hotel-Management/server/src/routes/adminRoutes.js) -> [adminController.js](file:///d:/Hotel-Management/server/src/controllers/adminController.js) (Analytics, Suite CRUD, Rates, Staff CRUD, Policies/Settings, Audit Logs)

---

### B. Frontend Structure (`client/src/`)

`client/src/` ko 5 clean layers mein baanta gaya hai:

1. **Routing & Guards — [App.jsx](file:///d:/Hotel-Management/client/src/App.jsx) & [ProtectedRoute.jsx](file:///d:/Hotel-Management/client/src/components/ProtectedRoute.jsx)**
   - Lazy-loading (`safeLazy`) ke sath saare routes load hote hain.
   - Provider hierarchy: `BrowserRouter > ErrorBoundary > AuthProvider > ToastProvider > HotelDataProvider`.
   - `ProtectedRoute` check karta hai ke agar user logged-in nahi hai to `/login` par bheje, aur agar role match nahi karta (masalan `guest` `/admin` kholne ki koshish kare) to access restrict kare.

2. **Global State Brain (`client/src/context/`)**
   - [AuthContext.jsx](file:///d:/Hotel-Management/client/src/context/AuthContext.jsx): Login/logout state, `localStorage` mein `stayza_auth_token`, logged-in user profile (`currentUser`), aur Admin ke liye Staff accounts CRUD functions manage karta hai.
   - [HotelDataContext.jsx](file:///d:/Hotel-Management/client/src/context/HotelDataContext.jsx): Poore app ka operational hub! Is ke andar live `rooms`, `arrivals`, `guestRequests`, `maintenanceTickets`, `inventory`, `auditLogs`, `systemSettings` (`depositRate`), aur `shiftSession` rehte hain. Yehi file **Socket.io listeners** aur **8-second polling (`syncLiveDashboard`)** chalati hai.
   - [ToastContext.jsx](file:///d:/Hotel-Management/client/src/context/ToastContext.jsx): Har portal par notifications/alerts dikhata hai.

3. **Communication Bridge (`client/src/services/` & `client/src/utils/`)**
   - [api.js](file:///d:/Hotel-Management/client/src/services/api.js): Native `fetch` wrapper jo automatically `localStorage` se JWT token utha kar `Authorization: Bearer <token>` header mein lagata hai aur JSON safety check karta hai.
   - [socket.js](file:///d:/Hotel-Management/client/src/services/socket.js): `Socket.io` client singleton aur 5 subscription helpers (`subscribeToRoomUpdates`, `subscribeToFolioUpdates`, `subscribeToBookingEvents`, `subscribeToServiceEvents`, `subscribeToSettingsUpdates`).
   - [residenceCatalog.js](file:///d:/Hotel-Management/client/src/utils/residenceCatalog.js): Live MongoDB rooms ko static presentation photos/labels ke sath merge karta hai aur **`MAINTENANCE` ya unpublished rooms ko public catalog aur cache (`stayza_public_suites_cache`) se filter out karta hai**.

4. **Pages (`client/src/pages/`) & Feature Components (`client/src/components/`)**
   - **Public Website:** `LandingPage.jsx`, `RoomsPage.jsx` (`SuiteSpecsDrawer`, `SuiteSortDropdown`, `RoomsCarousel`), `EstatePage.jsx` (`Estate3DGallery`), `BookingPage.jsx` (`StayDatesForm`, `DateRangePicker`, `GuestInfoForm`, `ExtraServices`, `BookingSummary`, `SafepayCheckoutModal`), `PaymentVerifyPage.jsx`, `ConfirmationPage.jsx` (`InvoicePreviewModal`).
   - **Auth Pages:** `LoginPage.jsx`, `RegisterPage.jsx`.
   - **Guest Portal:** `GuestPortalPage.jsx` (`BookingLookup` + digital key, DND, concierge/dining order, invoice, checkout request).
   - **Reception Portal:** `FrontDeskPage.jsx` (`BranchSelectDropdown`, `ArrivalsList`, `RoomRack`, `StaffAvailabilityView`, `CheckInModal`, `AddChargeModal`, `CheckoutInvoiceModal`, `ShiftClosingModal`).
   - **Housekeeping Portal:** `HousekeepingPage.jsx` (`CleaningQueue`, `GuestRequests`, `MaintenanceList`, `NewTicketModal`, `SuppliesInventory`).
   - **Admin Portal:** `AdminPage.jsx` (`AnalyticsReport`, `StaffList`, `GuestList`, `RoomPricing`, `SuiteBuilder`, `HotelSettings`, `ActivityLog`).

---

## Hissa 3: Role-by-Role Portal Breakdown (Kaun Kya Dekhta Aur Karta Hai)

### 1. Public Visitor & Guest (`/`, `/rooms`, `/reserve`, `/my-stay`)
- **Browse & Compare:** Guest 4 locations (**Sindh, Hunza, Lahore, Murree**) ke active suites dekhta hai (`RoomsPage.jsx`). Jo room `MAINTENANCE` mein ho wo automatically gayab rehta hai.
- **Book & Pay Online:** `/reserve` par dates choose karte hi backend real-time price & dynamic deposit % calculate karta hai. Safepay sandbox se advance deposit pay hota hai.
- **In-Stay Digital Concierge (`/my-stay`):** Guest apna booking code + email daal kar suite connect karta hai. Woh door key lock/unlock, **Do Not Disturb (DND)** mode, room service orders (Club Sandwich, Spa, Helipad, etc.), PDF invoice download, aur checkout request bhej sakta hai.

### 2. Receptionist / Front Desk (`/reception` — Role: `receptionist` ya `admin`)
- **3 Main Tabs (`FrontDeskPage.jsx`):**
  1. `QUEUE` (**ArrivalsList**): Aaj ke online confirmed arrivals, checked-in guests, aur checkout requests. Yahan se **Check-In**, **Mark No-Show**, **Add Folio Charge**, aur **Check-Out** hota hai.
  2. `RACK` (**RoomRack** & **StaffAvailabilityView**): Poore hotel ke har room ka live color-coded status (`AVAILABLE`, `OCCUPIED`, `DIRTY`, `CLEANING`, `MAINTENANCE`) aur DND badge. Branch selector (`Sindh Coast`, `Hunza`, `Lahore`, `Murree`, ya `All`) se filter hota hai.
  3. `ORDERS` (**Guest Orders Feed**): Guest `/my-stay` se jo order bheje wo yahan real-time aata hai.
- **Shift Closing & Z-Report (`ShiftClosingModal`):** Shift khatam karte waqt receptionist drawer balance verify karta hai. Expected cash drawer **dynamic** hai — yeh PKT calendar day ke hisaab se opening float, desk cash, verified POS slips, aur **aaj check-out karne wale sab guests ki remaining balance + extra delivered services** (Safepay online advance minus karke) calculate karta hai.

### 3. Housekeeping Team (`/housekeeping` — Role: `housekeeping` ya `admin`)
- **4 Main Tabs (`HousekeepingPage.jsx`):**
  1. `CLEANING` (**CleaningQueue**): Check-out ke baad jo rooms `DIRTY` ho jate hain wo yahan aate hain. Staff 4-point checklist (`linen`, `bathSalts`, `minibar`, `inspection`) tick karta hai aur phir **Certify Room** dabata hai jis se room dubara `AVAILABLE` ho jata hai.
  2. `REQUESTS` (**GuestRequests**): In-house guests ke room service orders (`PENDING` -> `DELIVERED`). Mark `DELIVERED` karte hi guest ke folio bill mein charge judta hai!
  3. `MAINTENANCE` (**MaintenanceList** & **NewTicketModal**): Agar AC, plumbing ya bijli kharab ho to ticket banta hai aur room atomically `MAINTENANCE` lock ho jata hai taa-ke ghalti se book na ho.
  4. `SUPPLIES` (**SuppliesInventory**): Linens (`Bed Sheets`, `Bath Towels`) aur consumables (`Soap & Shampoo`, `Water Bottles`, `Tea & Coffee Kits`, `Snacks`) ka stock aur restock control.

### 4. General Manager / Admin (`/admin` — Role: `admin`)
- **6 Main Tabs (`AdminPage.jsx`):**
  1. `ANALYTICS` (**AnalyticsReport**): Live revenue, occupancy, aur multi-branch performance metrics.
  2. `STAFF` (**StaffList**): Naye Receptionists, Housekeepers, ya Admins banana, edit karna, deactivate/activate karna, ya delete karna. *(Public signup se koi staff nahi ban sakta — sirf Admin bana sakta hai!)*
  3. `GUESTS` (**GuestList**): Verified guests aur unke stays ki directory.
  4. `RESIDENCES` (**RoomPricing** & **SuiteBuilder**): Naya suite create karna, edit karna, delete karna, base nightly rate badalna, aur room maintenance lock/unlock toggle karna.
  5. `SETTINGS` (**HotelSettings**): Hotel policies aur **Online Advance Deposit (%)** (`1%` se `100%`) set karna jo MongoDB mein save hota hai aur poore booking engine par live apply hota hai.
  6. `AUDIT` (**ActivityLog**): Security aur operations ki poori history (kaun kab login hua, kisne room certify kiya, kisne payment/booking ki).

---

## Hissa 4: Real-Life Kahaniyan (End-to-End File-to-Database Wiring)

Ab dekhte hain ke jab real user click karta hai to **har layer aapas mein kaise baat karti hai**:

### Kahani 1: Guest Suite Book Karta Hai aur Safepay Se Payment Karta Hai

1. **UI Selection ([BookingPage.jsx](file:///d:/Hotel-Management/client/src/pages/BookingPage.jsx)):**
   - Guest `/reserve?room=SC-301` kholta hai. Page load hote hi `fetchPublicRooms()` (`GET /api/rooms`) chalta hai aur `buildPublicResidences()` sirf non-maintenance rooms dikhata hai.
   - Guest check-in aur check-out dates chunta hai. Turant `fetchRoomQuote()` (`POST /api/bookings/quote`) backend par jata hai.
2. **Server Zero-Trust Pricing ([pricingService.js](file:///d:/Hotel-Management/server/src/services/pricingService.js)):**
   - Backend DB se `Room.baseNightlyRate` aur `HotelSettings.depositRate` (masalan 30% ya jo Admin ne 40% set kiya ho) parhta hai.
   - Nights, **13% Sindh Hospitality Tax**, `advanceAmount`, aur `balanceDue` calculate kar ke frontend ko dikhata hai.
3. **5-Minute Pessimistic Hold ([bookingController.js](file:///d:/Hotel-Management/server/src/controllers/bookingController.js) + [availabilityService.js](file:///d:/Hotel-Management/server/src/services/availabilityService.js)):**
   - Guest apna naam, email, phone daal kar **"Proceed to Payment"** dabata hai -> `POST /api/bookings/hold`.
   - `checkRoomAvailability` verify karta hai ke room `MAINTENANCE` mein na ho, koi overlap booking na ho, aur kisi aur ka active `holdExpiresAt > now` hold na chal raha ho.
   - Clear milte hi MongoDB `Booking` collection mein record `status: 'AWAITING_PAYMENT'` aur `holdExpiresAt: now + 5 mins` save hota hai.
4. **Safepay Checkout Session ([paymentController.js](file:///d:/Hotel-Management/server/src/controllers/paymentController.js)):**
   - `POST /api/payments/checkout-session` chalta hai. Server pehle `holdExpiresAt` ko **+5 minutes renew** karta hai taa-ke OTP dalte waqt koi room na le le.
   - Phir `SAFEPAY_BASE_URL/order/v1/init` par request jati hai (network unreachable ho to deterministic sandbox token fallback chalta hai) aur guest Safepay screen par redirect hota hai.
5. **Dual Confirmation (S2S Webhook + Browser Redirect) & PDF Email:**
   - **Path A (Authoritative S2S Webhook `POST /api/payments/webhook`):** Agar guest payment ke baad browser band bhi kar de, Safepay hamare server ko hit karta hai. Backend `x-sfpy-signature` ko `SAFEPAY_WEBHOOK_SECRET` ke sath **HMAC-SHA256 + `crypto.timingSafeEqual`** se verify karta hai. Phir **Idempotency Guard** (`Payment.findOne({ safepayReference, status: 'SUCCEEDED' })`) check karta hai ke double entry na ho.
   - **Path B (Browser Redirect [PaymentVerifyPage.jsx](file:///d:/Hotel-Management/client/src/pages/PaymentVerifyPage.jsx) -> `POST /api/payments/verify-session`):** Guest `/payment/verify` par aata hai, booking `CONFIRMED` confirm hoti hai, `Payment` ledger entry (`ADVANCE_30`, `SAFEPAY_ONLINE`) save hoti hai, aur registered guest ho to auto-login JWT session ban jata hai.
   - **Instant Alerts & Email:** `io.to('receptionists').emit('booking:confirmed', ...)` Receptionist ko alert bhejta hai, aur [invoiceService.js](file:///d:/Hotel-Management/server/src/services/invoiceService.js) + [emailService.js](file:///d:/Hotel-Management/server/src/services/emailService.js) in-memory **PDF Advance Receipt** email kar dete hain!

```mermaid
sequenceDiagram
    actor Guest
    participant Reserve as BookingPage (/reserve)
    participant API as Express (booking & payment controllers)
    participant DB as MongoDB Atlas
    participant SP as Safepay Sandbox
    participant Mail as invoiceService + emailService

    Guest->>Reserve: Select Suite & Dates
    Reserve->>API: POST /api/bookings/quote
    API->>DB: Read Room Rate & HotelSettings (depositRate)
    API-->>Reserve: Tax + Advance + Balance Quote

    Guest->>Reserve: Submit Guest Form & Reserve
    Reserve->>API: POST /api/bookings/hold
    API->>DB: checkRoomAvailability + Save AWAITING_PAYMENT (5m Hold)
    API-->>Reserve: Hold Created (bookingReference)

    Reserve->>API: POST /api/payments/checkout-session
    API->>DB: Extend holdExpiresAt (+5m)
    API->>SP: POST /order/v1/init
    SP-->>API: Tracker & Checkout URL
    API-->>Guest: Open Safepay Payment Screen

    Guest->>SP: Pay Advance Deposit
    SP->>API: POST /api/payments/webhook (HMAC Signature)
    API->>API: timingSafeEqual + Idempotency Check
    API->>DB: Booking -> CONFIRMED + Payment Ledger + ActivityLog
    API->>Mail: Generate In-Memory PDF + Send Email
    SP-->>Guest: Redirect /payment/verify -> /confirmation
```

---

### Kahani 2: In-Stay Guest Service Order, Delivery Billing aur Check-Out se Cleaning Loop

Yeh kahani dikhati hai ke **Guest**, **Receptionist**, aur **Housekeeping** ek hi stay ke dauran kaise connected rehte hain:

1. **Guest Room Service Order Karta Hai (`/my-stay`):**
   - [GuestPortalPage.jsx](file:///d:/Hotel-Management/client/src/pages/GuestPortalPage.jsx) se guest "Club Sandwich" order karta hai -> `POST /api/bookings/:reference/incidentals`.
   - `bookingController.js` (`addIncidental`) is item ko `booking.incidentals` mein `status: 'PENDING'` ke sath save karta hai aur **`io.emit('service:ordered', payload)`** fire karta hai.
   - **Abhi bill nahi badha!** Taake agar order cancel ho ya deliver na ho to ghalat charge na lage.
2. **Housekeeping Deliver Karta Hai (`/housekeeping`):**
   - Housekeeping board aur Reception `ORDERS` tab par turant "Club Sandwich (PENDING)" nazar aata hai.
   - Jab staff deliver kar ke **"Mark Delivered"** click karta hai -> `PATCH /api/bookings/:reference/incidentals/:incidentalId/status`.
   - `updateIncidentalStatus` item ko `DELIVERED` karta hai, **tab `booking.pricingSnapshot.totalAmount` aur `balanceDue` mein price add hota hai**, aur `io.emit('service:updated', ...)` fire ho kar Guest Portal + Reception Folio dono update kar deta hai!
3. **Guest Checkout Request aur Front Desk Check-Out (`/my-stay` -> `/reception`):**
   - Guest `/my-stay` se **"Request Checkout"** dabata hai (`POST /:reference/request-checkout`). Booking `CHECKOUT_REQUESTED` hoti hai aur `io.emit('booking:checkout_requested', ...)` Receptionist ko notify karta hai.
   - Receptionist `CheckoutInvoiceModal` khol kar final balance (remaining 70% + delivered incidentals) collect karta hai -> `POST /api/staff/check-out` (`staffOperationsController.js`).
   - Backend 4 kaam ek saath karta hai:
     1. Booking status = `CHECKED_OUT` & `Payment` ledger (`BALANCE_70`) create.
     2. **Room status automatically `DIRTY`** set hota hai (`Room.findByIdAndUpdate`).
     3. `io.emit('room:status_changed')` aur `io.emit('booking:checked_out')` broadcast hote hain.
     4. Guest ke email par final **Official Tax Invoice PDF** chala jata hai.
4. **Housekeeping 4-Step Turnover & Auto Inventory Deduction (`/housekeeping`):**
   - Room rack aur Housekeeping Cleaning Queue mein room ab `DIRTY` dikhta hai.
   - Housekeeper 4 steps tick karta hai (`PATCH /api/housekeeping/tasks/:id/step` in `housekeepingController.js`):
     - `linen` tick -> **1 Bed Sheet & 2 Bath Towels** `InventoryItem` stock se automatically deduct (`inStock - qty`, linens `inLaundry + qty`).
     - `bathSalts` tick -> **1 Soap & Shampoo** deduct.
     - `minibar` tick -> **2 Water Bottles, 1 Tea/Coffee Kit, 1 Snack** deduct.
     - `inspection` tick -> 4/4 steps complete -> task `INSPECTED`.
   - Phir **"Certify Room"** (`POST /api/housekeeping/tasks/:id/certify`) click karne par MongoDB mein Room `AVAILABLE` ho jata hai, aur public website par dubara booking ke liye khul jata hai!

```mermaid
stateDiagram-v2
    [*] --> AVAILABLE: Admin Adds / Housekeeping Certifies
    AVAILABLE --> OCCUPIED: Reception Check-In (checkInGuest)
    OCCUPIED --> DIRTY: Reception Check-Out (checkOutGuest)
    DIRTY --> CLEANING: Housekeeping Starts 4-Step Checklist
    CLEANING --> INSPECTED: All 4 Steps Complete (Auto Inventory Deduct)
    INSPECTED --> AVAILABLE: Certify Room Ready (certifyRoom)
    DIRTY --> AVAILABLE: Direct Certify Override
    AVAILABLE --> MAINTENANCE: Defect Ticket or Admin Lock
    DIRTY --> MAINTENANCE: Defect Ticket (createMaintenanceTicket)
    MAINTENANCE --> AVAILABLE: Ticket Resolved or Admin Unlock
```

---

### Kahani 3: Maintenance Lock & Admin Policy Changes (Global Effects)

1. **Room Maintenance Lock ([housekeepingController.js](file:///d:/Hotel-Management/server/src/controllers/housekeepingController.js) & [adminController.js](file:///d:/Hotel-Management/server/src/controllers/adminController.js)):**
   - Jab Housekeeping ticket banaye (`createMaintenanceTicket` with `lockRoom: true`) ya Admin room lock kare, to `Room.status = 'MAINTENANCE'` save hota hai.
   - **Effect #1 (Public Catalog):** [roomController.js](file:///d:/Hotel-Management/server/src/controllers/roomController.js) aur [residenceCatalog.js](file:///d:/Hotel-Management/client/src/utils/residenceCatalog.js) `MAINTENANCE` rooms ko public website (`/rooms`, `/reserve`, `/`) se hide kar dete hain aur cache refresh kar dete hain.
   - **Effect #2 (Booking Guard):** Agar koi direct URL `/reserve?room=SC-301` se aane ki koshish kare tab bhi `availabilityService.js` booking hold block kar deta hai.
2. **Admin Online Advance Policy (`HotelSettings`):**
   - Admin `/admin` ke **Policies & Settings** tab mein `Online Advance Split (%)` ko `30%` se `40%` kar ke save karta hai (`PUT /api/admin/settings` -> `updateHotelSettings`).
   - Backend input ko strictly `1` se `100` ke darmiyan clamp/validate karta hai, MongoDB `HotelSettings` (`key: 'default'`) mein save karta hai, aur `io.emit('settings:updated', ...)` fire karta hai.
   - Usi pal `/reserve` page par naye bookings ke liye quote aur Safepay checkout amount 40% advance / 60% desk balance ke hisaab se update ho jata hai!

---

## Hissa 5: `Socket.io` Deep-Dive — Poori Site Ko Jorne Wala Nervous System

Aksar log poochte hain ke **"Agar Receptionist room check-out kare to Housekeeping aur Guest page ko bina refresh kiye kaise pata chalta hai?"** Iska jawab **Dual-Layer Real-Time Architecture** hai:

### Layer 1: Live WebSocket (`Socket.io`) — `<40ms` Instant Push
- Server side ([server.js](file:///d:/Hotel-Management/server/server.js)): Express HTTP server par `Socket.io` mount hai aur `app.set('io', io)` ke zariye har controller ko access deta hai.
- Client side ([socket.js](file:///d:/Hotel-Management/client/src/services/socket.js)): `getSocket()` dev mode (`localhost:5000`) ya jab `VITE_SOCKET_URL` set ho tab real-time WebSocket connection open karta hai.
- [HotelDataContext.jsx](file:///d:/Hotel-Management/client/src/context/HotelDataContext.jsx) 5 subscription hooks register karta hai:
  - `subscribeToRoomUpdates` -> `room:status_changed`, `room:checklist_updated`
  - `subscribeToFolioUpdates` -> `folio:charge_added`
  - `subscribeToBookingEvents` -> `booking:checked_in`, `booking:checked_out`, `booking:checkout_requested`
  - `subscribeToServiceEvents` -> `service:ordered`, `service:updated`, `room:dnd_changed`
  - `subscribeToSettingsUpdates` -> `settings:updated`

### Layer 2: Serverless Fallback (Vercel Prod) + `mutationSeqRef` Anti-Flicker Guard
- **Production Serverless Reality:** Vercel jaise serverless platforms par long-lived WebSocket connections hold nahi hote. Is liye [socket.js](file:///d:/Hotel-Management/client/src/services/socket.js) static/serverless production mein gracefully ek silent noop emitter deta hai (taake browser mein console errors na bhar jayein).
- **8-Second Guaranteed Heartbeat:** [HotelDataContext.jsx](file:///d:/Hotel-Management/client/src/context/HotelDataContext.jsx) har **8 seconds** mein `syncLiveDashboard` chala kar MongoDB se fresh state sync karta hai (is mein backend par emit hone wale baaki events jaise `booking:confirmed`, `booking:no_show`, `room:created`, `room:updated`, `room:deleted`, `room:rate_updated`, `service:cancelled` ka data bhi seamlessly sync ho jata hai!).
- **Anti-Flicker (`mutationSeqRef`):** Jab staff UI par koi button dabata hai (masalan Room Maintenance Lock), React turant optimistic UI update dikhata hai aur `mutationSeqRef` counter barhata hai. Agar us waqt koi purana 8-second polling request raaste mein ho aur wapis aaye, to `mutationSeqRef` mismatch dekh kar us stale response ko discard kar diya jata hai — **zero flicker!**

---

## Hissa 6: MongoDB Collections & Relationships (`erDiagram`)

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

---

## Hissa 7: Top 10 Viva Defense Examiner Questions & Crisp Answers

1. **Q: Client agar DevTools se room rate ya tax change kar ke booking bheje to kya wo saste mein book kar lega?**
   - **A:** Bilkul nahi. Hamara system **Zero-Trust Pricing** follow karta hai. Client sirf dates aur `roomId` bhejta hai; [pricingService.js](file:///d:/Hotel-Management/server/src/services/pricingService.js) server par DB se suite rate aur `HotelSettings.depositRate` utha kar 13% tax aur advance amount calculate karta hai.

2. **Q: Do log ek hi waqt ek hi suite par click karein to double-booking kaise rukti hai?**
   - **A:** `createHold` (`POST /api/bookings/hold`) aur [availabilityService.js](file:///d:/Hotel-Management/server/src/services/availabilityService.js) **5-minute Pessimistic Hold (`holdExpiresAt`)** lagate hain. Jab tak pehle user ka 5-minute hold active hai ya Safepay checkout (+5 min renewal) chal raha hai, doosre user ko room unavailable milega.

3. **Q: Safepay par payment kat gayi aur guest ne turant browser tab band kar diya — booking confirm kaise hogi?**
   - **A:** **Safepay S2S Webhook (`POST /api/payments/webhook`)** ke zariye! Safepay directly hamare backend ko request bhejta hai. Server `x-sfpy-signature` ko **HMAC-SHA256** (`crypto.timingSafeEqual`) se verify kar ke booking `CONFIRMED` karta hai aur PDF receipt email karta hai.

4. **Q: Agar Safepay same webhook 2 baar retry kare to kya double payment record banega?**
   - **A:** Nahi. [paymentController.js](file:///d:/Hotel-Management/server/src/controllers/paymentController.js) mein **Idempotency Guard** laga hai jo check karta hai ke agar us `safepayReference` ki `SUCCEEDED` entry pehle se `Payment` collection mein hai, to `200 OK` de kar dubara ledger write nahi karega.

5. **Q: Guest `/register` API mein `role: "admin"` bhej de to kya wo admin ban jayega?**
   - **A:** Nahi. Public registration controller strictly `role: 'guest'` force karta hai. Staff accounts sirf logged-in `admin` hi `/api/admin/staff` ke zariye bana sakta hai, aur saare admin routes `protect` + `authorize('admin')` middleware se locked hain.

6. **Q: Guest ke room service order karne par bill kab badhta hai?**
   - **A:** Order place hone (`addIncidental`) par status `PENDING` rehta hai aur bill nahi badhta. Jab Housekeeping ya Front Desk staff usay **`DELIVERED`** mark karta hai (`updateIncidentalStatus`), tab `totalAmount` aur `balanceDue` update hote hain.

7. **Q: Check-out ke baad room wapis booking ke liye kaise khulta hai?**
   - **A:** `checkOutGuest` room ko automatically `DIRTY` set karta hai. Housekeeping `CleaningQueue` mein 4 steps complete kar ke `InventoryItem` stock deduct karti hai aur `certifyRoom` press kar ke room ko `AVAILABLE` karti hai.

8. **Q: Agar `Maintenance` lock lagaya jaye to public site par foran state flicker kyun nahi hoti?**
   - **A:** [HotelDataContext.jsx](file:///d:/Hotel-Management/client/src/context/HotelDataContext.jsx) mein **`mutationSeqRef`** guard hai jo optimistic mutation ke dauran aane wali purani in-flight polling responses ko discard kar deta hai, aur [residenceCatalog.js](file:///d:/Hotel-Management/client/src/utils/residenceCatalog.js) `MAINTENANCE` rooms ko public cache aur UI se filter kar deta hai.

9. **Q: `Socket.io` ke bina Vercel production mein dashboards sync kaise rehte hain?**
   - **A:** Local Node server par `Socket.io` `<40ms` live events push karta hai, jabke Vercel serverless prod par [socket.js](file:///d:/Hotel-Management/client/src/services/socket.js) gracefully silent noop mode mein chalta hai aur `HotelDataContext.jsx` ki **8-second `syncLiveDashboard` polling** saare portals ko DB se sync rakhti hai.

10. **Q: PDF Tax Invoice server ki hard disk kyun nahi bharti?**
    - **A:** [invoiceService.js](file:///d:/Hotel-Management/server/src/services/invoiceService.js) `pdfkit` se PDF directly **in-memory Buffer** mein banata hai aur [emailService.js](file:///d:/Hotel-Management/server/src/services/emailService.js) us binary buffer ko seedha email attachment ke taur par bhej deta hai — **zero disk footprint**.
