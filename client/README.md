# Stayza — Client Application

> **Frontend React + Vite application for the Stayza Hotel Management System.**  
> Built with React 19, Vite 8, Tailwind CSS v4, and React Router v7.

[![React 19](https://img.shields.io/badge/React-19-0F172A?style=for-the-badge&logo=react)](https://react.dev)
[![Vite 8](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite)](https://vitejs.dev)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind-v4-38BDF8?style=for-the-badge&logo=tailwindcss)](https://tailwindcss.com)

---

## Page Routes (`client/src/App.jsx`)

### Public & Guest Experience
* **`/` (`LandingPage`):** Hero video/banner, featured suites carousel, resort spread, and property highlights.
* **`/suites`** *(aliases `/residences`, `/rooms`)* **(`RoomsPage`):** Filter 18 suites across 4 locations (`Sindh`, `Hunza`, `Lahore`, `Murree`) with quick-view specs drawer (`SuiteSpecsDrawer.jsx`).
* **`/estate`** *(aliases `/experience`, `/dining`)* **(`EstatePage`):** Architectural sanctuary, dining, spa, and concierge showcase.
* **`/reserve` (`BookingPage`):** Suite switcher dropdown, date selector, live server-validated price breakdown (30% advance / 70% balance), optional concierge add-ons (`ExtraServices.jsx`), 5-minute room hold, and Safepay checkout modal (`SafepayCheckoutModal.jsx`).
* **`/payment/verify` (`PaymentVerifyPage`):** Verifies the Safepay transaction session against `/api/payments/verify-session`.
* **`/confirmation` (`ConfirmationPage`):** Confirmation code copy button, reservation summary, and printable/downloadable PDF invoice preview (`InvoicePreviewModal.jsx`).
* **`/my-stay` (`GuestPortalPage`):** Self-service guest portal with booking lookup, digital room key, climate & DND controls, in-stay dining/spa/concierge orders, live folio bill, PDF invoice modal, and feedback submission.

### Authentication & Staff Portals
* **`/login` & `/register`:** JWT login (with forgot-password OTP flow) and guest registration.
* **`/reception`** *(redirects `/front-desk`, `/pms` -> `/reception`, `FrontDeskPage`)*: Receptionist & Admin workspace with:
  * **Arrivals & Departures Queue (`ArrivalsList.jsx`):** Shows guest contact & email on every row, one-click `[ ✉ Receipt ]` email dispatch, check-in, and no-show handling.
  * **Visual Room Rack (`RoomRack.jsx`):** Live status grid across rooms with branch filter (`BranchSelectDropdown.jsx`).
  * **Folio & Settlement (`AddChargeModal.jsx`, `CheckoutInvoiceModal.jsx`, `ShiftClosingModal.jsx`):** Post room charges, collect remaining 70% balance, email final invoice to guest, and inspect cashier shift summary.
* **`/housekeeping` (`HousekeepingPage`):** Cleaning checklist queue (`CleaningQueue.jsx`), guest room-service orders (`GuestRequests.jsx`), maintenance reporting (`MaintenanceList.jsx`, `NewTicketModal.jsx`), and supplies stock (`SuppliesInventory.jsx`).
* **`/admin` (`AdminPage`):** Executive analytics (`AnalyticsReport.jsx`), staff CRUD (`StaffList.jsx`), suite builder (`SuiteBuilder.jsx`), room pricing editor (`RoomPricing.jsx`), guest directory (`GuestList.jsx`), audit log (`ActivityLog.jsx`), and settings (`HotelSettings.jsx`).

---

## Frontend Architecture

* **`context/AuthContext.jsx`:** Manages JWT token, current user profile, password updates, and role-based routing (`ProtectedRoute.jsx`).
* **`context/HotelDataContext.jsx`:** Synchronizes rooms, arrivals, housekeeping tasks, maintenance tickets, inventory, and guest requests with backend APIs and Socket.IO.
* **`context/ToastContext.jsx`:** Non-blocking toast notifications for staff and guest actions.
* **`services/api.js`:** Fetch client with automatic `Authorization: Bearer <token>` header attachment and all REST endpoint helpers.
* **`services/socket.js`:** Singleton Socket.IO client (falls back gracefully to silent no-op emitter in serverless hosting when `VITE_SOCKET_URL` is not configured).
* **`utils/cloudinary.js`:** Cloudinary/Unsplash responsive image URL & `srcset` helper.

---

## Local Setup

### 1. Install Dependencies
```bash
cd client
npm install
```

### 2. Configure Environment
Create `client/.env`:
```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

### 3. Scripts
```bash
# Development server (http://localhost:5173)
npm run dev

# Production build (outputs to client/dist/)
npm run build

# Lint via oxlint
npm run lint

# Preview production build
npm run preview
```
