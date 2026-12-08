# Stayza / LuxuryStay HMS â€” Complete Project Architecture & Viva Study Guide

> [!NOTE]
> Yeh guide **Stayza / LuxuryStay Hotel Management System (MERN Stack)** ki poori architecture, business flows, security rules, **Socket.io** real-time synchronization, aur **Viva Defense Q&A** ko simple **Roman Urdu + English technical terms** mein explain karti hai. Har file path, function, aur event seedha codebase se verify kiya gaya hai.

---

## 1. System Overview & Tech Stack

**Stayza HMS** ek luxury multi-location hotel management platform hai jo 4 properties (**Sindh Coast, Hunza, Lahore, Murree**) aur 4 user roles (**Guest, Receptionist, Housekeeping, Admin**) ko ek single source of truth (**MongoDB Atlas**) par chalata hai.

| Layer | Technology / Library | Purpose & Location |
| :--- | :--- | :--- |
| **Frontend UI** | React + Vite + React Router | Single Page App (`client/src/App.jsx`) with role-protected portals aur editorial UI |
| **Global State** | React Context API | `AuthContext.jsx` (session/JWT) aur `HotelDataContext.jsx` (rooms, bookings, live sync) |
| **Real-Time Sync** | `Socket.io` + 8s Polling Fallback | Instant cross-terminal updates (`server/server.js`, `client/src/services/socket.js`) |
| **Backend API** | Node.js + Express.js | REST APIs on `/api/*` with rate limiters & middleware (`server/server.js`) |
| **Database** | MongoDB Atlas + Mongoose | 9 core collections (`User`, `Room`, `Booking`, `Payment`, `HousekeepingTask`, `MaintenanceRequest`, `InventoryItem`, `HotelSettings`, `ActivityLog`) |
| **Payments** | Safepay Sandbox + HMAC-SHA256 | Dynamic advance deposit online + S2S webhook verification (`paymentController.js`) |
| **Docs & Mail** | `pdfkit` + `nodemailer` | Official SRB-compliant PDF tax invoices & transactional emails (`invoiceService.js`, `emailService.js`) |

### High-Level Architecture Diagram

```mermaid
flowchart TD
    Guest["Guest Browser (/reserve, /my-stay)"] -->|"REST API (/api/*) + WebSocket"| Express["Express Server (server/server.js)"]
    Staff["Staff Portals (/reception, /housekeeping, /admin)"] -->|"JWT Bearer Token + REST + Socket.io"| Express

    subgraph Middleware["Security & Verification Layer"]
        RL["Rate Limiter (loginLimiter, registerLimiter)"]
        Auth["protect (JWT Verify + isActive Check)"]
        RBAC["authorize (Role Guard)"]
    end

    Express --> Middleware
    Middleware --> Controllers["Controllers (auth, room, booking, payment, staff, housekeeping, admin)"]
    Controllers --> Services["Business Services (pricingService, availabilityService, invoiceService, emailService)"]
    Controllers -->|"Mongoose ODM"| DB[("MongoDB Atlas")]
    Controllers -->|"app.get('io').emit()"| IO["Socket.io Broadcast"]
    IO -.->|"Dev/Node (<40ms)"| Staff
    IO -.->|"Dev/Node (<40ms)"| Guest
    Controllers -->|"S2S API / Order Init"| Safepay["Safepay Sandbox Gateway"]
    Safepay -->|"S2S Webhook + x-sfpy-signature HMAC"| Express
```

---

## 2. Backend Route Map (`server/server.js`)

Express server `server/server.js` mein **7 main API modules** mount kiye gaye hain (plus `/api/health`):

| Route Prefix | Route File | Core Responsibility |
| :--- | :--- | :--- |
| `/api/auth` | [authRoutes.js](../server/src/routes/authRoutes.js) | Login, Register, `/me`, Password change & OTP reset |
| `/api/rooms` | [roomRoutes.js](../server/src/routes/roomRoutes.js) | Public suites list/details, PMS room status update, 4-step checklist |
| `/api/bookings` | [bookingRoutes.js](../server/src/routes/bookingRoutes.js) | Price quote, 5-min hold, confirm, lookup, digital key, DND, room service, checkout request, PDF invoice |
| `/api/payments` | [paymentRoutes.js](../server/src/routes/paymentRoutes.js) | Safepay checkout session, verify redirect, S2S webhook, cancel hold |
| `/api/staff` | [staffRoutes.js](../server/src/routes/staffRoutes.js) | Receptionist dashboard, check-in, check-out, no-show, shift Z-report drawer |
| `/api/housekeeping` | [housekeepingRoutes.js](../server/src/routes/housekeepingRoutes.js) | Housekeeping board, checklist steps, certify room, maintenance tickets, inventory restock |
| `/api/admin` | [adminRoutes.js](../server/src/routes/adminRoutes.js) | Executive analytics, suite CRUD, dynamic pricing, audit logs, `HotelSettings` (`depositRate`) |

---

## 3. Authentication, JWT & 4-Role RBAC

System mein **Zero Client-Trust** principle follow hota hai: frontend par `localStorage` ya React Context sirf UI dikhane ke liye hai; har sensitive API call par backend khud JWT signature aur user ka role DB se verify karta hai.

### Roles (`server/src/models/User.js`)
1. `guest`: Public booking, `/my-stay` portal (digital key, DND, service order, feedback, invoice). Public `POST /api/auth/register` hamesha `role: 'guest'` force karta hai taake koi khud ko admin na bana sake.
2. `receptionist`: `/reception` Front Desk PMS â€” check-in, check-out, walk-in, balance collection, shift closing.
3. `housekeeping`: `/housekeeping` Operations Board â€” room turnovers, 4-point checklist, maintenance lock/unlock, supply restock.
4. `admin`: `/admin` General Manager â€” staff management, room CRUD, rates, executive analytics, audit logs, aur `HotelSettings`.

### Function-to-Database Auth Trace
1. **Login (`POST /api/auth/login` -> `authController.js`):**
   - `loginLimiter` brute-force attacks rokta hai.
   - `User.findOne({ email }).select('+password')` user fetch karta hai.
   - `user.comparePassword(password)` **bcrypt** hash compare karta hai (pre-save hook cost `10` ke sath hash karta hai).
   - `user.isActive` check hota hai (deactivated staff login nahi kar sakta -> `403`).
   - `generateToken(user)` **7-day JWT** sign karta hai payload `{ id: user._id, role: user.role }` ke sath.
   - `ActivityLog.create(...)` `USER_LOGIN` audit log save karta hai.
2. **Request Verification (`server/src/middleware/auth.js` & `rbac.js`):**
   - `protect` header se `Authorization: Bearer <token>` nikalta hai, `jwt.verify(token, JWT_SECRET)` run karta hai, aur DB se fresh `User.findById(decoded.id).select('-password')` load karta hai.
   - `authorize(...allowedRoles)` check karta hai ke `req.user.role` allowed list mein hai ya nahi; warna `403 Forbidden`.
   - `/my-stay` routes par `verifyBookingOwnerOrStaff` aur `verifyInvoiceAccess` check karte hain ke requester ya to us booking ka owner ho ya authorized staff.
3. **Frontend Navigation Guard (`ProtectedRoute.jsx` & `App.jsx`):**
   - `/reception` -> `['receptionist', 'admin']`
   - `/housekeeping` -> `['housekeeping', 'admin']`
   - `/admin` -> `['admin']`

---

## 4. Core Business Workflows (End-to-End Trace)

### Workflow A: Zero-Trust Pricing, Pessimistic Hold & Safepay Payment

Yeh project ka sabse critical financial & concurrency flow hai:

1. **Dynamic Quote (`POST /api/bookings/quote` -> `pricingService.js`):**
   - Client sirf `roomId`/suite aur `checkInDate` / `checkOutDate` bhejta hai. Frontend se bheja gaya koi bhi price ignore hota hai.
   - Server `HotelSettings` (`key: 'default'`) se dynamic `depositRate` (default `30%`, range `1%â€“100%`) read karta hai aur **13% Sindh Hospitality Tax** calculate karke `totalAmount`, `advancePercent`, `advanceAmount`, aur `balanceDue` banata hai.
2. **Availability & 5-Minute Pessimistic Hold (`POST /api/bookings/hold` -> `availabilityService.js` + `bookingController.js`):**
   - `checkRoomAvailability` verify karta hai ke:
     - Room `MAINTENANCE` status mein na ho aur `maintenance.isReported` active na ho.
     - Requested dates par koi `CONFIRMED` ya `CHECKED_IN` booking overlap na kar rahi ho.
     - Koi active `AWAITING_PAYMENT` hold (`holdExpiresAt > now`) maujood na ho.
   - Clear hone par `createHold` MongoDB mein booking `status: 'AWAITING_PAYMENT'` aur `holdExpiresAt = now + 5 minutes` ke sath save karta hai. Is tarah 2 log ek hi waqt par ek suite book nahi kar sakte.
3. **Safepay Checkout & Hold Renewal (`POST /api/payments/checkout-session` -> `paymentController.js`):**
   - Server `booking.holdExpiresAt` ko dubara `+5 minutes` extend karta hai taake jab guest card OTP enter kar raha ho tab koi aur uska room na le sake.
   - `advanceAmount` server ke `pricingSnapshot` se utha kar `SAFEPAY_BASE_URL/order/v1/init` par order create hota hai (agar sandbox network unreachable ho to deterministic sandbox tracker fallback chalta hai taake demo/viva na ruke).
4. **Dual Confirmation (Redirect Fast-Path + Authoritative S2S Webhook):**
   - **Redirect (`/payment/verify` -> `verifyCheckoutSession`):** User redirect hote hi booking `CONFIRMED` hoti hai, `Payment` record (`ADVANCE_30`, `SAFEPAY_ONLINE`) save hota hai, guest ke liye auto-login JWT session generate hota hai, aur reception par `booking:confirmed` emit hota hai.
   - **Authoritative Webhook (`POST /api/payments/webhook` -> `handleWebhook`):** Even agar guest payment ke baad tab close kar de, Safepay server-to-server webhook bhejta hai. Server `x-sfpy-signature` ko `SAFEPAY_WEBHOOK_SECRET` ke sath `crypto.timingSafeEqual` + HMAC-SHA256 se verify karta hai. **Idempotency guard** (`Payment.findOne({ safepayReference: trackerToken, status: 'SUCCEEDED' })`) check karta hai ke webhook retry par double ledger entry na bane.
   - **PDF Invoice & Email (`emailService.js` + `invoiceService.js`):** `buildPDFDocument` in-memory `pdfkit` binary buffer banata hai (zero disk footprint) aur Nodemailer guest ko advance receipt email bhejta hai.

```mermaid
sequenceDiagram
    actor Guest
    participant FE as Frontend (/reserve)
    participant API as Express Backend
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
    API->>API: Verify HMAC + Check Idempotency
    API->>DB: Update Booking -> CONFIRMED + Create Payment Ledger + ActivityLog
    API-->>Guest: Send PDF Advance Receipt Email (invoiceService + emailService)
    SP-->>FE: Redirect to /payment/verify
    FE->>API: POST /api/payments/verify-session
    API-->>FE: Confirmed Booking + Guest Auto-Login JWT
```

---

### Workflow B: In-Stay Guest Portal (`/my-stay`) & Front Desk + Housekeeping Operations

1. **Suite Connect (`GET /api/bookings/lookup` -> `GuestPortalPage.jsx`):**
   - Guest booking reference aur email se apni active reservation connect karta hai. Digital key toggle (`POST /:reference/unlock`) aur room credentials view kar sakta hai.
2. **DND Mode (`PATCH /api/bookings/:reference/settings` -> `bookingController.js`):**
   - Jab guest `isDND` toggle karta hai, MongoDB mein `booking.inStaySettings.isDND` update hota hai aur server `io.emit('room:dnd_changed', ...)` fire karta hai â€” Reception aur Housekeeping board par foran DND indicator update ho jata hai.
3. **In-Room Dining & Concierge Orders (`POST /api/bookings/:reference/incidentals`):**
   - Guest item order karta hai -> `booking.incidentals` array mein `status: 'PENDING'` add hota hai -> `io.emit('service:ordered', payload)` fire hota hai.
   - **Important Billing Rule (`updateIncidentalStatus`):** Guest ke bill (`totalAmount` aur `balanceDue`) mein paisa tab tak add NAHI hota jab tak Housekeeping ya Staff us order ko **`DELIVERED`** mark na kare! Deliver hote hi `service:updated` broadcast hota hai aur folio balance update ho jata hai.
4. **Check-In, Checkout Request & Shift Closing (`staffOperationsController.js`):**
   - **Check-In (`checkInGuest`):** Receptionist guest ko check-in karta hai (`CONFIRMED -> CHECKED_IN`, Room -> `OCCUPIED`), emits `room:status_changed` & `booking:checked_in`.
   - **Guest Checkout Request (`requestCheckout`):** Guest `/my-stay` se early/ready checkout request karta hai (`CHECKED_IN -> CHECKOUT_REQUESTED`), emits `booking:checkout_requested`.
   - **Front Desk Check-Out (`checkOutGuest`):** Final balance (remaining deposit split + delivered incidentals) collect hota hai, Booking `CHECKED_OUT` hoti hai, **Room automatically `DIRTY` set hota hai**, `room:status_changed` & `booking:checked_out` emit hote hain, aur final **Official Tax Invoice PDF** guest ko email hota hai.
   - **Dynamic Shift Z-Report (`getShiftSummary`):** Front desk shift closing modal mein **PKT calendar day** ke mutabiq desk cash, verified POS slips, aur aaj check-out karne wale guests ka expected cash drawer dynamically calculate hota hai (Safepay online advance minus karke remaining balance + extra delivered services).

### Room Status Lifecycle Diagram

```mermaid
stateDiagram-v2
    [*] --> AVAILABLE: Suite Created / Certified
    AVAILABLE --> OCCUPIED: Reception Check-In
    OCCUPIED --> DIRTY: Guest Check-Out (checkOutGuest)
    DIRTY --> CLEANING: Checklist Step Started
    CLEANING --> INSPECTED: 4-Point Checklist Complete
    INSPECTED --> AVAILABLE: Housekeeping Certify Room
    DIRTY --> AVAILABLE: certifyRoom Override
    AVAILABLE --> MAINTENANCE: Maintenance Ticket Locked / Admin Lock
    DIRTY --> MAINTENANCE: Defect Reported (createMaintenanceTicket)
    MAINTENANCE --> AVAILABLE: Ticket Resolved / Admin Unlock
```

---

## 5. Deep-Dive: `Socket.io` Poori Site Ko Kaise Connect Karta Hai

**Socket.io** is project ka nervous system hai jo 4 dashboards (**Public Website**, **Guest `/my-stay`**, **Front Desk `/reception`**, aur **Housekeeping `/housekeeping`**) ko aapas mein sync rakhta hai.

### Architecture: Initialization aur Serverless Fallback
1. **Backend Initialization ([server.js](../server/server.js)):**
   - Express HTTP server ke upar `new Server(httpServer, { cors: ... })` initialize hota hai.
   - `app.set('io', io)` ke zariye `io` instance har Express controller mein `req.app?.get('io')` ke through available kar diya jata hai.
2. **Frontend Singleton & Dual-Mode Transport ([socket.js](../client/src/services/socket.js)):**
   - **Live WebSocket Mode (`<40ms` latency):** Jab `VITE_SOCKET_URL` set ho ya local dev (`http://localhost:5000`) chal raha ho, to `io(url, { transports: ['websocket', 'polling'] })` real-time bi-directional connection kholta hai.
   - **Static/Serverless Fallback Mode (Vercel Production):** Kyunki Vercel serverless lambdas persistent WebSocket connections hold nahi kartin, static CDN prod par `getSocket()` gracefully ek silent mock/noop socket return karta hai taake browser console mein lagatar WebSocket errors na aayein.
3. **8-Second Heartbeat & Optimistic Concurrency Guard ([HotelDataContext.jsx](../client/src/context/HotelDataContext.jsx)):**
   - `HotelDataContext.jsx` dono tarikon ko combine karta hai:
     - **Instant:** `Socket.io` listeners turant local React state update karte hain.
     - **Guaranteed Fallback:** Har **8 seconds** mein `syncLiveDashboard` MongoDB se fresh state pull karta hai.
     - **Zero Flicker Guard (`mutationSeqRef`):** Jab koi staff button click karta hai (jaise Maintenance Lock), optimistic UI update hota hai aur `mutationSeqRef` increment hota hai; agar koi purani in-flight polling response aaye to use discard kar diya jata hai taake UI purane state par wapis flicker na kare!

### Verified Socket.io Event Matrix (Backend -> Frontend)

| Event Name | Backend Emitter (File & Action) | Frontend Subscriber / Handling | Connected Portals Effect |
| :--- | :--- | :--- | :--- |
| `room:status_changed` | `roomController.js` (`updateRoomStatus`), `staffOperationsController.js` (`checkInGuest`, `checkOutGuest`, `markNoShow`) | `subscribeToRoomUpdates` in `socket.js` -> `HotelDataContext.jsx` | Reception grid, Housekeeping queue, aur Public availability sync |
| `room:checklist_updated` | `roomController.js` (`updateCleaningTask`) | `subscribeToRoomUpdates` in `socket.js` -> `HotelDataContext.jsx` | Housekeeping 4-point checklist progress & room status sync |
| `folio:charge_added` | `staffOperationsController.js` (folio incidental charge) | `subscribeToFolioUpdates` in `socket.js` -> `HotelDataContext.jsx` | Reception folio aur guest balance real-time update |
| `booking:checked_in` | `staffOperationsController.js` (`checkInGuest`) | `subscribeToBookingEvents` in `socket.js` -> `HotelDataContext.jsx` | Arrivals list aur Occupied suite state sync |
| `booking:checked_out` | `staffOperationsController.js` (`checkOutGuest`) | `subscribeToBookingEvents` in `socket.js` -> `HotelDataContext.jsx` | Departures complete, room turns `DIRTY` for Housekeeping |
| `booking:checkout_requested` | `bookingController.js` (`requestCheckout`) | `subscribeToBookingEvents` in `socket.js` -> `HotelDataContext.jsx` | Receptionist ko instant alert milta hai ke guest checkout chahta hai |
| `service:ordered` | `bookingController.js` (`addIncidental`) | `subscribeToServiceEvents` in `socket.js` -> `HotelDataContext.jsx` | Guest `/my-stay` order foran Housekeeping & Reception queue mein appear hota hai |
| `service:updated` | `bookingController.js` (`updateIncidentalStatus`) | `subscribeToServiceEvents` in `socket.js` -> `HotelDataContext.jsx` | Housekeeping `DELIVERED` mark kare to Guest portal aur Folio update hota hai |
| `room:dnd_changed` | `bookingController.js` (`updateInStaySettings`) | `subscribeToServiceEvents` in `socket.js` -> `HotelDataContext.jsx` | Guest DND badge Housekeeping aur Reception boards par show hota hai |
| `settings:updated` | `adminController.js` (`updateHotelSettings`) | `subscribeToSettingsUpdates` in `socket.js` -> `HotelDataContext.jsx` | Admin agar `depositRate` (e.g., 30% -> 40%) change kare to Reserve page live update hota hai |

> [!TIP]
> **Observation for Viva:** Backend par kuch extra events bhi emit hote hain jaise `booking:confirmed` (specifically `io.to('receptionists').emit(...)` inside `paymentController.js`), `booking:no_show`, `service:cancelled`, aur admin suite CRUD events (`room:created`, `room:updated`, `room:deleted`, `room:rate_updated`). Agar inka direct client listener `socket.js` mein na ho ya room join na ho, tab bhi `HotelDataContext.jsx` ki **8-second `syncLiveDashboard` polling** un sab changes ko MongoDB se safely synchronize kar deti hai!

---

## 6. MongoDB Data Models & Security Invariants

| Model | Key Fields | Critical Rule / Invariant |
| :--- | :--- | :--- |
| **User** | `name`, `email` (unique), `password` (`select: false`), `role`, `assignedLocation`, `isActive` | Password bcrypt cost `10`; inactive user blocked by `protect` |
| **Room** | `roomNumber`, `locationId`, `baseNightlyRate`, `status` (`AVAILABLE`, `OCCUPIED`, `DIRTY`, `CLEANING`, `INSPECTED`, `MAINTENANCE`), `cleaningTasks`, `maintenance`, `isPublished` | `MAINTENANCE` ya `maintenance.isReported` rooms public search/booking mein hide aur block rehte hain |
| **Booking** | `bookingReference`, `room`, `checkInDate`, `checkOutDate`, `pricingSnapshot`, `status`, `holdExpiresAt`, `incidentals[]`, `inStaySettings` | `pricingSnapshot` sirf server calculate karta hai; `holdExpiresAt` double-booking rokta hai |
| **Payment** | `bookingId`, `transactionType` (`ADVANCE_30`, `BALANCE_70`, `EXTRA_SERVICE`, `REFUND`), `paymentMethod`, `amount`, `safepayReference`, `status` | Append-only financial ledger; `safepayReference` se webhook idempotency enforce hoti hai |
| **HousekeepingTask** | `room`, `roomNumber`, `checklist` (`linen`, `bathSalts`, `minibar`, `inspection`), `status` | Steps check karne par `InventoryItem` stock automatically deduct hota hai |
| **MaintenanceRequest** | `room`, `issueCategory`, `priority`, `status` (`REPORTED`, `IN_PROGRESS`, `RESOLVED`) | Ticket banne par room atomically `MAINTENANCE` lock ho sakta hai |
| **InventoryItem** | `name` (unique), `category` (`linen`, `consumable`), `inStock`, `inLaundry`, `minAlertLevel` | `inStock` / `inLaundry` non-negative validated (`min: 0`) |
| **HotelSettings** | `key: 'default'`, `depositRate` (`1..100`), `taxRate`, `checkInTime`, `checkOutTime` | Dynamic advance deposit percentage jo backend quote & Safepay checkout control karta hai |
| **ActivityLog** | `userId`, `actorName`, `action`, `category`, `targetModel`, `targetId`, `details` | Login, reservation, delivery, certification, maintenance har major action ka audit trail |

---

## 7. Top 12 Viva Examiner Questions & Crisp Answers

1. **Q: Aap ke system mein "Zero-Trust Pricing" ka kya matlab hai aur kahan implement hui hai?**
   - **A:** Frontend kabhi final price, tax, ya advance split decide nahi karta. Client sirf dates aur room ID bhejta hai. [pricingService.js](../server/src/services/pricingService.js) server par DB se `Room.baseNightlyRate` aur `HotelSettings.depositRate` utha kar 13% tax aur deposit split calculate karta hai, taake koi DevTools ya Postman se price tamper na kar sake.

2. **Q: Do users agar ek hi waqt ek hi suite book karne ki koshish karein to double-booking kaise roki jati hai?**
   - **A:** Hum **5-minute Pessimistic Concurrency Hold** use karte hain (`createHold` in [bookingController.js](../server/src/controllers/bookingController.js)). `checkRoomAvailability` check karta hai ke dates par koi `CONFIRMED`, `CHECKED_IN`, `MAINTENANCE`, ya active `AWAITING_PAYMENT` hold (`holdExpiresAt > now`) to nahi. Safepay checkout par ye hold `+5 min` renew bhi hota hai jab tak payment complete na ho.

3. **Q: Safepay integration mein agar user payment ke baad browser tab band kar de to booking kaise confirm hoti hai?**
   - **A:** Is ke liye humne **S2S Webhook (`POST /api/payments/webhook`)** banaya hai. Safepay directly hamare backend ko server-to-server hit karta hai. Hum `x-sfpy-signature` header ko **HMAC-SHA256** aur `crypto.timingSafeEqual` se verify karte hain, phir booking confirm kar ke PDF receipt email bhejte hain.

4. **Q: Agar Safepay ek hi webhook retry mein 2 dafa bhej de to double entry kyun nahi banti?**
   - **A:** [paymentController.js](../server/src/controllers/paymentController.js) mein **Idempotency Guard** laga hai: `Payment.findOne({ safepayReference: trackerToken, status: 'SUCCEEDED' })`. Agar wo tracker pehle se `SUCCEEDED` ho to server `200 OK` return kar deta hai aur dubara ledger write nahi karta.

5. **Q: Authentication aur RBAC mein client aur server kaise kaam karte hain?**
   - **A:** Login par backend **bcrypt** password verify kar ke 7-day **JWT** (`{ id, role }`) deta hai. Har protected route par `protect` JWT decode kar ke DB se fresh user load karta hai aur `isActive` check karta hai, phir `authorize(...roles)` route access allow ya `403` reject karta hai. Frontend par `ProtectedRoute.jsx` sirf UX ke liye route guard karta hai.

6. **Q: Kya koi user register karte waqt payload mein `role: 'admin'` bhej kar admin ban sakta hai?**
   - **A:** Nahi. Public registration endpoint strictly `role: 'guest'` force karta hai. Staff accounts (`receptionist`, `housekeeping`, `admin`) sirf authenticated Admin hi create kar sakta hai.

7. **Q: `Socket.io` aap ke project mein kahan-kahan connected hai aur agar production Vercel serverless par WebSocket block ho jaye to sync kaise chalta hai?**
   - **A:** `server/server.js` par `app.set('io', io)` ke zariye controllers `room:status_changed`, `service:ordered`, `room:dnd_changed`, `booking:checkout_requested`, `settings:updated` waghera emit karte hain. Local/Node server par `<40ms` real-time updates chalti hain. Vercel static/serverless par [socket.js](../client/src/services/socket.js) silent fallback deta hai aur [HotelDataContext.jsx](../client/src/context/HotelDataContext.jsx) har **8 seconds** mein `syncLiveDashboard` polling + `mutationSeqRef` flicker-prevention ke sath state sync rakhta hai.

8. **Q: Guest jab room service order karta hai to kya us ke bill mein paisa foran add ho jata hai?**
   - **A:** Nahi! Jab guest order karta hai (`addIncidental`), item `PENDING` state mein jata hai aur housekeeping ko `service:ordered` alert milta hai. Guest ko bill tab lagta hai jab staff `updateIncidentalStatus` ke zariye use **`DELIVERED`** mark kare â€” is se un-delivered ya cancelled items ka ghalat charge nahi hota.

9. **Q: Check-out aur Housekeeping turnover ek doosre se kaise linked hain?**
   - **A:** Jab Receptionist `checkOutGuest` chalata hai, backend booking `CHECKED_OUT` kar ke **Room status automatically `DIRTY`** karta hai aur `room:status_changed` emit karta hai. Housekeeping board par room turant dirty queue mein aata hai. Staff 4-point checklist (`linen`, `bathSalts`, `minibar`, `inspection`) complete karta hai (jisse `InventoryItem` stock auto-deduct hota hai) aur `certifyRoom` press kar ke room dubara `AVAILABLE` banata hai.

10. **Q: Agar room mein koi technical issue aa jaye (e.g., AC kharab) to public website par wo suite book hone se kaise rukta hai?**
    - **A:** Housekeeping ya Admin `createMaintenanceTicket` ya room lock se `Room.status = 'MAINTENANCE'` set karta hai. Public catalog queries aur `availabilityService.js` dono `MAINTENANCE` rooms ko filter aur reject karte hain, taake koi guest kharab room book na kar sake.

11. **Q: Shift Closing Modal mein Expected Cash Drawer static hai ya dynamic?**
    - **A:** Dynamic hai (`getShiftSummary` in `staffOperationsController.js`). Backend **PKT calendar day** ke mutabiq desk cash, POS card slips, aur us din ke `expectedCheckouts` ki remaining balance + delivered services dynamically compute karta hai (online Safepay advance exclude kar ke).

12. **Q: PDF Tax Invoice kahan banta hai aur server disk par storage kyun nahi bharti?**
    - **A:** [invoiceService.js](../server/src/services/invoiceService.js) `pdfkit` use kar ke PDF directly **in-memory Buffer** mein build karta hai aur [emailService.js](../server/src/services/emailService.js) (Nodemailer) us binary buffer ko directly email attachment ke taur par bhej deta hai â€” **zero disk footprint**.

