/**
 * Stayza Hospitality — Client API Service
 * 
 * Centralized, minimal native fetch client for communicating with Express backend.
 * Zero external libraries (KISS & minimal dependency standard).
 */

const API_BASE = import.meta.env.VITE_API_URL || '/api'

async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`
  const token =
    typeof localStorage !== 'undefined'
      ? localStorage.getItem('stayza_auth_token') || localStorage.getItem('habitas_auth_token')
      : null

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  }

  try {
    const res = await fetch(url, { ...options, headers })

    // Verify response is actually JSON before calling res.json()
    // (Prevents Firebase static hosting SPA fallback returning index.html "<!doctype" from crashing JSON parsing)
    const contentType = res.headers.get('content-type') || ''
    if (!contentType.includes('application/json')) {
      throw new Error('Backend API unavailable. Running in client mode.')
    }

    const data = await res.json()
    if (!res.ok) {
      const err = new Error(data.message || `Request failed with status ${res.status}`)
      err.status = res.status
      throw err
    }
    return data
  } catch (err) {
    console.warn(`[API] ${options.method || 'GET'} ${endpoint} error:`, err.message)
    throw err
  }
}

// 0. Authentication API
export async function loginUser(credentials) {
  return request('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  })
}

export async function registerUser(payload) {
  return request('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function fetchCurrentUser() {
  return request('/auth/me')
}

export async function updatePassword(currentPassword, newPassword) {
  const payload = { newPassword }
  if (currentPassword) payload.currentPassword = currentPassword
  return request('/auth/update-password', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function requestForgotPasswordOtp(email) {
  return request('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  })
}

export async function resetForgotPassword(email, otp, newPassword) {
  return request('/auth/reset-forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email, otp, newPassword }),
  })
}

// 1. Reservation & Pricing & Public Inventory
export async function fetchPublicRooms() {
  return request('/rooms')
}

export async function fetchHotelSettings() {
  return request('/rooms/settings')
}

export async function fetchRoomQuote(roomId, checkInDate, checkOutDate) {
  return request('/bookings/quote', {
    method: 'POST',
    body: JSON.stringify({ roomId, checkInDate, checkOutDate }),
  })
}

export async function fetchRoomDetails(roomId) {
  return request(`/rooms/${encodeURIComponent(roomId)}`)
}

export async function fetchAllBookedRanges() {
  return request('/rooms/booked-ranges')
}

export async function createCheckoutHold(payload) {
  return request('/bookings/hold', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

// 3. /my-stay Guest OS Hub
export async function fetchGuestStayHistory(email) {
  const qs = email ? `?email=${encodeURIComponent(email)}` : ''
  return request(`/bookings/history${qs}`)
}

export async function lookupStay(query) {
  const qs = typeof query === 'string'
    ? `?ref=${encodeURIComponent(query)}`
    : `?${new URLSearchParams(query).toString()}`
  return request(`/bookings/lookup${qs}`)
}

export async function toggleDigitalDoor(reference) {
  return request(`/bookings/${reference}/unlock`, {
    method: 'POST',
  })
}

export async function updateStaySettings(reference, settings) {
  return request(`/bookings/${reference}/settings`, {
    method: 'PATCH',
    body: JSON.stringify(settings),
  })
}

export async function orderStayService(reference, service) {
  return request(`/bookings/${reference}/incidentals`, {
    method: 'POST',
    body: JSON.stringify(service),
  })
}

export async function updateServiceOrderStatus(reference, incidentalId, status = 'DELIVERED') {
  return request(`/bookings/${encodeURIComponent(reference)}/incidentals/${encodeURIComponent(incidentalId)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}

export async function cancelStayService(reference, incidentalId) {
  return request(`/bookings/${encodeURIComponent(reference)}/incidentals/${encodeURIComponent(incidentalId)}`, {
    method: 'DELETE',
  })
}

export async function requestStayCheckout(reference) {
  return request(`/bookings/${encodeURIComponent(reference)}/request-checkout`, {
    method: 'POST',
  })
}

export async function submitStayFeedback(reference, feedback) {
  return request(`/bookings/${reference}/feedback`, {
    method: 'POST',
    body: JSON.stringify(feedback),
  })
}

export async function downloadBookingInvoice(bookingRef, guestEmail = '') {
  const token =
    typeof localStorage !== 'undefined'
      ? localStorage.getItem('stayza_auth_token') || localStorage.getItem('habitas_auth_token')
      : null

  const headers = {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }

  const queryParams = new URLSearchParams()
  if (guestEmail) queryParams.set('email', guestEmail)

  const url = `${API_BASE}/bookings/${encodeURIComponent(bookingRef)}/invoice${
    queryParams.toString() ? `?${queryParams.toString()}` : ''
  }`

  const res = await fetch(url, {
    method: 'GET',
    headers,
  })

  if (!res.ok) {
    const err = new Error(`Invoice download failed with status ${res.status}`)
    err.status = res.status
    throw err
  }

  const blob = await res.blob()
  const blobUrl = window.URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = blobUrl
  a.download = `Stayza-Invoice-${bookingRef}.pdf`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => window.URL.revokeObjectURL(blobUrl), 1000)
  return true
}

// 4. Staff & Front Desk PMS Operations
export async function fetchStaffDashboard() {
  return request('/staff/dashboard')
}

export async function patchRoomStatus(roomIdentifier, payload) {
  return request(`/rooms/${encodeURIComponent(roomIdentifier)}/status`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export async function patchRoomChecklist(roomIdentifier, payload) {
  return request(`/rooms/${encodeURIComponent(roomIdentifier)}/checklist`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export async function fetchStaffRoomAvailability({ checkIn, checkOut, excludeBookingRef = '' } = {}) {
  const params = new URLSearchParams()
  if (checkIn) params.set('checkIn', checkIn)
  if (checkOut) params.set('checkOut', checkOut)
  if (excludeBookingRef) params.set('excludeBookingRef', excludeBookingRef)
  return request(`/staff/availability?${params.toString()}`)
}

export async function checkInStaffGuest(bookingRef, payload = {}) {
  return request(`/staff/check-in/${encodeURIComponent(bookingRef)}`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function checkOutStaffGuest(bookingRef, payload = {}) {
  return request(`/staff/check-out/${encodeURIComponent(bookingRef)}`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function postFolioCharge(bookingRef, payload) {
  return request(`/staff/folio/${encodeURIComponent(bookingRef)}/add`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function markNoShowStaffGuest(bookingRef, payload = {}) {
  return request(`/staff/no-show/${encodeURIComponent(bookingRef)}`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function fetchShiftSummary() {
  return request('/staff/shifts/current')
}

// 5. Housekeeping, Maintenance & Hotel Supplies
export async function fetchHousekeepingDashboard() {
  return request('/housekeeping/dashboard')
}

export async function toggleCleaningStep(taskId, step, value) {
  return request(`/housekeeping/tasks/${encodeURIComponent(taskId)}/step`, {
    method: 'PATCH',
    body: JSON.stringify({ step, value }),
  })
}

export async function certifyHousekeepingRoom(taskId) {
  return request(`/housekeeping/tasks/${encodeURIComponent(taskId)}/certify`, {
    method: 'POST',
  })
}

export async function createMaintenanceTicketApi(payload) {
  return request('/housekeeping/maintenance', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function restockInventoryItem(itemId, amount = 10, type = 'clean_restock') {
  return request(`/housekeeping/inventory/${encodeURIComponent(itemId)}/restock`, {
    method: 'PATCH',
    body: JSON.stringify({ amount, type }),
  })
}

// 6. Admin & General Manager Executive Operations
export async function fetchAdminAnalytics(location = 'all', range = 'all') {
  const params = new URLSearchParams()
  if (location && location !== 'all') params.set('location', location)
  if (range && range !== 'all') params.set('range', range)
  const qs = params.toString()
  return request(`/admin/analytics${qs ? `?${qs}` : ''}`)
}

export async function fetchAdminStaff() {
  return request('/admin/staff')
}

export async function createAdminStaff(payload) {
  return request('/admin/staff', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function toggleAdminStaffStatus(id) {
  return request(`/admin/staff/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
  })
}

export async function updateAdminStaff(id, payload) {
  return request(`/admin/staff/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export async function deleteAdminStaff(id) {
  return request(`/admin/staff/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export async function fetchAdminGuests() {
  return request('/admin/guests')
}

export async function createAdminSuite(suiteData) {
  return request('/admin/rooms', {
    method: 'POST',
    body: JSON.stringify(suiteData),
  })
}

export async function updateAdminSuite(id, suiteData) {
  return request(`/admin/rooms/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(suiteData),
  })
}

export async function deleteAdminSuite(id) {
  return request(`/admin/rooms/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export async function patchAdminRoomRate(roomIdentifier, nightlyRate) {
  return request(`/admin/rooms/${encodeURIComponent(roomIdentifier)}/rate`, {
    method: 'PATCH',
    body: JSON.stringify({ nightlyRate }),
  })
}

export async function fetchAdminAuditLogs() {
  return request('/admin/audit-logs')
}

export async function saveAdminHotelSettings(payload) {
  return request('/admin/settings', {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

// 7. Safepay Payment Gateway & Ledger API
export async function createPaymentSession(bookingReference, successUrl, cancelUrl) {
  return request('/payments/checkout-session', {
    method: 'POST',
    body: JSON.stringify({ bookingReference, successUrl, cancelUrl }),
  })
}

export async function verifyPaymentSession(bookingReference, trackerToken) {
  return request('/payments/verify-session', {
    method: 'POST',
    body: JSON.stringify({ bookingReference, trackerToken }),
  })
}

export async function cancelPaymentSession(bookingReference) {
  return request('/payments/cancel-session', {
    method: 'POST',
    body: JSON.stringify({ bookingReference }),
  })
}

// 8. Staff Operations Email Re-Dispatch API
export async function sendStaffBookingReceipt(bookingReference, recipientEmail, mode = 'auto') {
  return request(`/staff/bookings/${encodeURIComponent(bookingReference)}/send-email`, {
    method: 'POST',
    body: JSON.stringify({ recipientEmail, mode }),
  })
}
