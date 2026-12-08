import React, { createContext, useContext, useState, useEffect, useRef } from 'react'
import {
  fetchStaffDashboard,
  checkInStaffGuest,
  checkOutStaffGuest,
  markNoShowStaffGuest,
  fetchShiftSummary,
  postFolioCharge,
  patchRoomStatus,
  patchRoomChecklist,
  createAdminSuite,
  updateAdminSuite,
  deleteAdminSuite,
  patchAdminRoomRate,
  fetchHousekeepingDashboard,
  restockInventoryItem,
  toggleCleaningStep,
  certifyHousekeepingRoom,
  updateServiceOrderStatus,
  fetchHotelSettings,
  saveAdminHotelSettings,
} from '../services/api'
import {
  subscribeToRoomUpdates,
  subscribeToFolioUpdates,
  subscribeToBookingEvents,
  subscribeToServiceEvents,
  subscribeToSettingsUpdates,
} from '../services/socket'
import { useToast } from './ToastContext'
import { useAuth } from './AuthContext'

/**
 * STAYZA HOSPITALITY — HOTEL DATA & WORKFLOW CONTEXT
 * 
 * Hotel PMS Operations, Real-Time Inventory & Reservation Workflow Engine:
 * - Room Inventory & Real-Time Status Synchronization
 * - Reservation, Arrivals Queue & Check-In/Check-Out
 * - Billing, Folios, Incidental Posting & 13% Sindh Tax
 * - Housekeeping Turnovers & Maintenance Ticket Locking
 * - Executive Analytics Data Feed
 * - In-Stay Guest Services & Feedback Tracking
 * - System Settings & Central Audit Trail
 * 
 * Single source of truth across Front Desk PMS, Housekeeping, GM Admin, and Guest Portal.
 */

import { RESIDENCES } from '../data/residences'
import { LOCATIONS } from '../data/locations'

// Initial Seed Rooms (All 18 Luxury Suites Across Pakistan)
const INITIAL_ROOMS = RESIDENCES.map((res) => {
  const isOccupied = res.roomNumber === 'SC-301'
  const isDirty = res.roomNumber === 'SC-204'
  return {
    roomNumber: res.roomNumber,
    name: res.name,
    tier: res.tier,
    category: res.category,
    locationId: res.locationId || 'sindh-coast',
    locationName: res.locationName || 'Stayza Coastal Sanctuary',
    city: res.city || 'Karachi, Sindh',
    nightlyRate: res.nightlyRate,
    status: isOccupied ? 'OCCUPIED' : isDirty ? 'DIRTY' : 'AVAILABLE',
    guest: isOccupied ? 'Dr. Tariq Khan' : null,
    phone: isOccupied ? '+92 300 8921455' : null,
    checkIn: isOccupied ? new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : null,
    checkOut: isOccupied ? new Date(Date.now() + 4 * 86400000).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : null,
    nights: isOccupied ? 4 : 0,
    advancePaid: isOccupied ? 132000 : 0,
    balanceDue: isOccupied ? 308000 : 0,
    folioNumber: isOccupied ? 'FOL-SC301-89' : null,
    assignedCleaner:
      res.locationId === 'hunza'
        ? 'Khurram Ali'
        : res.locationId === 'lahore'
        ? 'Hamza Malik'
        : res.locationId === 'murree'
        ? 'Usman Qazi'
        : 'Bilal Farooq',
    cleaningTasks: {
      linen: !isDirty,
      bathSalts: !isDirty,
      minibar: !isDirty && !isOccupied,
      inspection: !isDirty && !isOccupied,
    },
    priority: isDirty ? 'HIGH' : 'NORMAL',
    checkoutTime: isOccupied ? '11:00 AM' : 'Ready',
    nextArrival: isOccupied ? '28 Nov (Open)' : 'Open',
    incidentals: isOccupied
      ? [
          { id: 'inc-1', item: 'Coastal Helipad Transfer', amount: 25000, time: '24 Nov, 14:30' },
          { id: 'inc-2', item: 'Seafood Tasting Dinner', amount: 15000, time: '25 Nov, 20:15' },
        ]
      : [],
  }
})

// Initial Expected Arrivals (PMS Queue)
const INITIAL_ARRIVALS = [
  {
    id: 'ARR-901',
    guest: 'Ambassador Malik',
    phone: '+92 321 9988776',
    roomNumber: 'Suite 302',
    tier: 'PRIVATE COURTYARD VILLA',
    eta: '13:30 PKT',
    safepayRef: 'SPF-781923',
    status: 'Deposit Confirmed (30%)',
    advancePaid: 76275,
    totalValuation: 254250,
    nights: 3,
  },
  {
    id: 'ARR-902',
    guest: 'Amina & Haris Vohra',
    phone: '+92 301 5544332',
    roomNumber: 'Suite 303',
    tier: 'ROYAL OCEAN PAVILION',
    eta: '16:00 PKT',
    safepayRef: 'SPF-892110',
    status: 'Deposit Confirmed (30%)',
    advancePaid: 96615,
    totalValuation: 322050,
    nights: 3,
  },
]

// Initial Guest In-Stay Service Requests (Strictly DB-backed, zero hardcoded dummy rows)
const INITIAL_GUEST_REQUESTS = []

// Initial Maintenance Work Orders (Doc FR-49)
const INITIAL_MAINTENANCE_TICKETS = [
  {
    id: 'TKT-108',
    roomNumber: 'Suite 301',
    category: 'HVAC / Climate',
    issue: 'Infinity plunge pool temperature regulator reading 2°C below calibrated preset.',
    urgency: 'HIGH',
    status: 'IN_PROGRESS',
    reportedAt: 'Today, 09:15 AM',
    assignedTo: 'Chief Engineer Rashid',
  },
  {
    id: 'TKT-109',
    roomNumber: 'Suite 302',
    category: 'Plumbing',
    issue: 'Basalt outdoor rain shower handle slight drip after shutoff.',
    urgency: 'MEDIUM',
    status: 'OPEN',
    reportedAt: 'Today, 10:40 AM',
    assignedTo: 'Plumbing Lead Tariq',
  },
]

// Central Audit Logs (Strictly DB-backed)
const INITIAL_AUDIT_LOGS = []

const HotelDataContext = createContext(null)

export function HotelDataProvider({ children }) {
  // Active Multi-Property Filter: 'all' | 'sindh-coast' | 'hunza' | 'lahore' | 'murree'
  const [selectedLocation, setSelectedLocation] = useState('all')

  // 1. Rooms Inventory
  const [rooms, setRooms] = useState(() => {
    try {
      const saved = localStorage.getItem('stayza_hotel_rooms') || localStorage.getItem('habitas_hotel_rooms')
      return saved ? JSON.parse(saved) : INITIAL_ROOMS
    } catch {
      return INITIAL_ROOMS
    }
  })

  // 2. Expected Arrivals
  const [arrivals, setArrivals] = useState(() => {
    try {
      const saved = localStorage.getItem('stayza_hotel_arrivals') || localStorage.getItem('habitas_hotel_arrivals')
      return saved ? JSON.parse(saved) : INITIAL_ARRIVALS
    } catch {
      return INITIAL_ARRIVALS
    }
  })

  // 3. Guest Service Requests (only real DB-backed requests with bookingReference)
  const [guestRequests, setGuestRequests] = useState(() => {
    try {
      const saved = localStorage.getItem('stayza_hotel_requests') || localStorage.getItem('habitas_hotel_requests')
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed)) {
          return parsed.filter((r) => Boolean(r.bookingReference))
        }
      }
      return INITIAL_GUEST_REQUESTS
    } catch {
      return INITIAL_GUEST_REQUESTS
    }
  })

  // 4. Maintenance Work Orders
  const [maintenanceTickets, setMaintenanceTickets] = useState(() => {
    try {
      const saved = localStorage.getItem('stayza_hotel_tickets') || localStorage.getItem('habitas_hotel_tickets')
      return saved ? JSON.parse(saved) : INITIAL_MAINTENANCE_TICKETS
    } catch {
      return INITIAL_MAINTENANCE_TICKETS
    }
  })

  // 5. System Settings (Zero-Trust Transparent Luxury: 0% Tax Rate)
  const [systemSettings, setHotelSettings] = useState(() => {
    try {
      const saved = localStorage.getItem('stayza_hotel_settings') || localStorage.getItem('habitas_hotel_settings')
      if (saved) {
        const parsed = JSON.parse(saved)
        return { ...parsed, taxRate: 0 }
      }
      return {
        taxRate: 0,
        depositRate: 30,
        currency: 'PKR',
        checkInTime: '14:00',
        checkOutTime: '11:00',
        policyNotes: 'Full refund up to 7 days prior to check-in. 30% advance deposit non-refundable within 48 hours.',
      }
    } catch {
      return {
        taxRate: 0,
        depositRate: 30,
        currency: 'PKR',
        checkInTime: '14:00',
        checkOutTime: '11:00',
        policyNotes: 'Full refund up to 7 days prior to check-in. 30% advance deposit non-refundable within 48 hours.',
      }
    }
  })

  // 6. Audit Trail
  const [auditLogs, setAuditLogs] = useState(() => {
    try {
      const saved = localStorage.getItem('stayza_hotel_audit') || localStorage.getItem('habitas_hotel_audit')
      return saved ? JSON.parse(saved) : INITIAL_AUDIT_LOGS
    } catch {
      return INITIAL_AUDIT_LOGS
    }
  })

  // 7. Hotel Supplies & Linens Inventory (Priority 2)
  const [inventory, setInventory] = useState(() => {
    try {
      const saved = localStorage.getItem('stayza_hotel_inventory')
      return saved ? JSON.parse(saved) : [
        { _id: 'inv-1', name: 'Bed Sheets', category: 'linen', inStock: 25, inLaundry: 8, minAlertLevel: 5, unit: 'sets' },
        { _id: 'inv-2', name: 'Bath Towels', category: 'linen', inStock: 40, inLaundry: 12, minAlertLevel: 10, unit: 'sets' },
        { _id: 'inv-3', name: 'Pillows & Blankets', category: 'linen', inStock: 20, inLaundry: 4, minAlertLevel: 5, unit: 'sets' },
        { _id: 'inv-4', name: 'Soap & Shampoo', category: 'consumable', inStock: 50, inLaundry: 0, minAlertLevel: 10, unit: 'bottles' },
        { _id: 'inv-5', name: 'Water Bottles', category: 'consumable', inStock: 60, inLaundry: 0, minAlertLevel: 15, unit: 'bottles' },
        { _id: 'inv-6', name: 'Tea & Coffee Kits', category: 'consumable', inStock: 45, inLaundry: 0, minAlertLevel: 10, unit: 'packs' },
        { _id: 'inv-7', name: 'Snacks', category: 'consumable', inStock: 40, inLaundry: 0, minAlertLevel: 10, unit: 'packs' },
      ]
    } catch {
      return []
    }
  })

  // Synchronize state changes to localStorage
  useEffect(() => {
    localStorage.setItem('stayza_hotel_rooms', JSON.stringify(rooms))
  }, [rooms])

  useEffect(() => {
    localStorage.setItem('stayza_hotel_inventory', JSON.stringify(inventory))
  }, [inventory])

  // 8. Front Desk Cashier Payments & Collections (Priority 3 Drawer Balancing)
  const [deskPayments, setDeskPayments] = useState(() => {
    try {
      const saved = localStorage.getItem('stayza_hotel_desk_payments')
      if (!saved) return []
      const parsed = JSON.parse(saved)
      return Array.isArray(parsed) ? parsed.filter((p) => p.id !== 'PAY-1001' && p.id !== 'PAY-1002') : []
    } catch {
      return []
    }
  })

  const [expectedCheckouts, setExpectedCheckouts] = useState([])

  useEffect(() => {
    localStorage.setItem('stayza_hotel_desk_payments', JSON.stringify(deskPayments))
  }, [deskPayments])

  const openingFloat = 50000
  const cashCollected = deskPayments
    .filter((p) => p.method === 'CASH' || p.method === 'CASH_AT_DESK' || p.paymentMethod === 'CASH_AT_DESK')
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0)

  const cardPOS = deskPayments
    .filter(
      (p) =>
        p.method === 'CARD_POS' ||
        p.method === 'CARD' ||
        p.paymentMethod === 'CARD_POS' ||
        p.paymentMethod === 'CARD_AT_DESK'
    )
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0)

  const expectedCashTotal = openingFloat + cashCollected

  // Front Desk Shift Lifecycle State (Dynamic logged-in staff identity + Shift Handover)
  const [shiftSession, setShiftSession] = useState(() => {
    try {
      const saved = localStorage.getItem('stayza_shift_session')
      if (saved) return JSON.parse(saved)
    } catch {}
    return {
      status: 'OPEN',
      staffName: 'Front Desk Officer',
      openedAt: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
      closedAt: null,
    }
  })

  useEffect(() => {
    localStorage.setItem('stayza_shift_session', JSON.stringify(shiftSession))
  }, [shiftSession])

  const addDeskPayment = (paymentData) => {
    const now = new Date()
    const record = {
      id: paymentData.id || `PAY-${Date.now().toString().slice(-4)}`,
      createdAt: paymentData.createdAt || now.toISOString(),
      time: now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
      ...paymentData,
      amount: Number(paymentData.amount) || 0,
    }
    setDeskPayments((prev) => [record, ...prev])
    return record
  }

  const { toast } = useToast()
  const { currentUser } = useAuth()
  const pendingDeliveryIdsRef = useRef(new Set())
  const mutationSeqRef = useRef(0)

  // Keep active OPEN shift staff name aligned with the currently logged-in staff user
  useEffect(() => {
    if (currentUser?.name && shiftSession?.status === 'OPEN' && shiftSession.staffName !== currentUser.name) {
      setShiftSession((prev) => ({ ...prev, staffName: currentUser.name }))
    }
  }, [currentUser?.name, shiftSession?.status, shiftSession?.staffName])

  // Load authoritative system-wide hotel settings (deposit %, check-in/out times, policy notes) from MongoDB
  useEffect(() => {
    let isMounted = true
    fetchHotelSettings()
      .then((res) => {
        if (isMounted && res?.success && res?.data) {
          const synced = { ...res.data, taxRate: 0 }
          setHotelSettings(synced)
          try {
            localStorage.setItem('stayza_hotel_settings', JSON.stringify(synced))
          } catch {}
        }
      })
      .catch(() => {})
    return () => {
      isMounted = false
    }
  }, [])

  // Live MongoDB Atlas Sync on Mount + Smart Staff Heartbeat (only for authenticated staff)
  useEffect(() => {
    let isMounted = true

    async function syncLiveDashboard(isInitial = false) {
      // 1. Only poll when page/tab is active and visible
      if (typeof document !== 'undefined' && document.hidden) return

      // 2. Performance guard: Only poll staff operational queues if user is authenticated staff
      const canAccessFrontDesk = currentUser && ['receptionist', 'admin'].includes(currentUser.role)
      const isStaff = currentUser && ['receptionist', 'housekeeping', 'admin'].includes(currentUser.role)
      if (!isStaff) return

      const syncStartSeq = mutationSeqRef.current
      const applySyncedRooms = (incomingRooms) => {
        // Ignore stale poll responses that began before a local mutation (e.g. Lock/Maintenance/Delete)
        if (mutationSeqRef.current !== syncStartSeq) return
        setRooms((prev) => {
          if (!isInitial && Array.isArray(prev)) {
            incomingRooms.forEach((newRoom) => {
              const oldRoom = prev.find((r) => r.roomNumber === newRoom.roomNumber)
              if (oldRoom && oldRoom.status !== newRoom.status) {
                if (newRoom.status === 'AVAILABLE') {
                  toast?.success?.(`${newRoom.roomNumber} certified & ready for arrivals`, 'ROOM READY')
                } else if (newRoom.status === 'DIRTY') {
                  toast?.info?.(`${newRoom.roomNumber} flagged DIRTY for turnover`, 'TURNOVER QUEUE')
                } else if (newRoom.status === 'OCCUPIED') {
                  toast?.info?.(`${newRoom.roomNumber} checked in: ${newRoom.guest || 'Guest'}`, 'CHECK-IN')
                } else if (newRoom.status === 'MAINTENANCE') {
                  toast?.warning?.(`${newRoom.roomNumber} locked for maintenance`, 'MAINTENANCE')
                }
              }
            })
          }
          return incomingRooms
        })
      }

      try {
        const [staffOutcome, hkOutcome] = await Promise.allSettled([
          canAccessFrontDesk ? fetchStaffDashboard() : Promise.resolve(null),
          fetchHousekeepingDashboard(),
        ])

        const res = staffOutcome.status === 'fulfilled' ? staffOutcome.value : null
        const hkRes = hkOutcome.status === 'fulfilled' ? hkOutcome.value : null
        const dndMap = hkRes?.success && hkRes?.data?.roomDndMap && typeof hkRes.data.roomDndMap === 'object'
          ? hkRes.data.roomDndMap
          : null

        if (isMounted && res?.success && res?.data) {
          if (Array.isArray(res.data.rooms) && res.data.rooms.length > 0) {
            const mergedRooms = dndMap
              ? res.data.rooms.map((r) =>
                  Object.prototype.hasOwnProperty.call(dndMap, r.roomNumber)
                    ? { ...r, isDND: Boolean(dndMap[r.roomNumber]) }
                    : r
                )
              : res.data.rooms
            applySyncedRooms(mergedRooms)
          }
          if (Array.isArray(res.data.arrivals)) {
            setArrivals(res.data.arrivals)
          }
          if (Array.isArray(res.data.guestRequests)) {
            setGuestRequests(
              res.data.guestRequests.map((r) =>
                pendingDeliveryIdsRef.current.has(r.id) ? { ...r, status: 'DELIVERED' } : r
              )
            )
          }
        } else if (isMounted && hkRes?.success && Array.isArray(hkRes?.data?.rooms) && hkRes.data.rooms.length > 0) {
          applySyncedRooms(hkRes.data.rooms)
        } else if (isMounted && dndMap) {
          setRooms((prev) =>
            prev.map((r) =>
              Object.prototype.hasOwnProperty.call(dndMap, r.roomNumber)
                ? { ...r, isDND: Boolean(dndMap[r.roomNumber]) }
                : r
            )
          )
        }

        if (isMounted && hkRes?.success && hkRes?.data) {
          if (hkRes.data.inventory && hkRes.data.inventory.length > 0) {
            setInventory(hkRes.data.inventory)
          }
          if (Array.isArray(hkRes.data.guestRequests) && !(res?.success && Array.isArray(res?.data?.guestRequests))) {
            setGuestRequests(
              hkRes.data.guestRequests.map((r) =>
                pendingDeliveryIdsRef.current.has(r.id) ? { ...r, status: 'DELIVERED' } : r
              )
            )
          }
          if (hkRes.data.tickets && hkRes.data.tickets.length > 0) {
            setMaintenanceTickets(
              hkRes.data.tickets.map((t) => ({
                id: t._id,
                roomNumber: t.roomNumber,
                category: t.issueCategory,
                issue: t.issueDescription,
                urgency: t.priority,
                reportedAt: new Date(t.createdAt).toLocaleDateString(),
                assignedTo: t.assignedTechnician,
                status: t.status,
              }))
            )
          }
        }
      } catch (err) {
        if (isInitial) {
          console.warn('[HotelDataContext] Fallback to cached hotel state:', err.message)
        }
      }

      if (!canAccessFrontDesk) return

      try {
        const shiftRes = await fetchShiftSummary()
        if (isMounted && shiftRes?.success && shiftRes?.data) {
          if (Array.isArray(shiftRes.data.payments)) {
            const remotePayments = shiftRes.data.payments.map((p) => {
              const paidDate = p.paidAt || p.createdAt || new Date().toISOString()
              return {
                id: p._id || p.id,
                createdAt: paidDate,
                time: new Date(paidDate).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
                type: p.transactionType || 'DESK_PAYMENT',
                method: p.paymentMethod === 'CARD_POS' || p.paymentMethod === 'CARD_AT_DESK' ? 'CARD_POS' : 'CASH',
                amount: p.amount,
                locationId: p.locationId || p.bookingId?.locationId || 'sindh-coast',
                roomNumber: p.bookingId?.roomNumber || 'Front Desk',
                guest: p.bookingId?.guestDetails?.name || 'Guest',
                notes: p.notes,
              }
            })
            setDeskPayments(remotePayments)
          }
          if (Array.isArray(shiftRes.data.expectedCheckouts)) {
            setExpectedCheckouts(shiftRes.data.expectedCheckouts)
          }
        }
      } catch (err) {
        // Fallback silently if running client-only
      }
    }

    // 1. Initial mount load
    syncLiveDashboard(true)

    // 2. Smart Background Heartbeat (every 8s for staff terminals): syncs changes across devices without excessive load
    const heartbeatInterval = setInterval(() => {
      syncLiveDashboard(false)
    }, 8000)

    return () => {
      isMounted = false
      clearInterval(heartbeatInterval)
    }
  }, [toast, currentUser])

  // Real-Time Socket.io Synchronization (<40ms duplex event bus)
  useEffect(() => {
    // 1. Subscribe to Room Status & Checklist updates
    const unsubscribeRooms = subscribeToRoomUpdates(({ type, data }) => {
      if (!data || !data.roomNumber) return

      if (type === 'STATUS_CHANGED') {
        setRooms((prev) =>
          prev.map((r) => {
            const isMatch =
              r.roomNumber === data.roomNumber ||
              r.roomNumber.replace(/\D/g, '') === String(data.roomNumber).replace(/\D/g, '')
            if (isMatch) {
              return {
                ...r,
                status: data.status,
                ...(data.cleaningTasks ? { cleaningTasks: data.cleaningTasks } : {}),
                ...(data.guest !== undefined ? { guest: data.guest } : {}),
                ...(data.status === 'AVAILABLE' ? { checkoutTime: 'Turnover Completed' } : {}),
              }
            }
            return r
          })
        )

        // Informative, elegant toast notifications
        if (data.status === 'AVAILABLE') {
          toast?.success?.(`${data.roomNumber} certified & ready for arrivals`, 'ROOM READY')
        } else if (data.status === 'DIRTY') {
          toast?.info?.(`${data.roomNumber} flagged DIRTY for turnover`, 'TURNOVER QUEUE')
        } else {
          toast?.info?.(`${data.roomNumber} status: ${data.status}`, 'ROOM UPDATE')
        }
      } else if (type === 'CHECKLIST_UPDATED') {
        setRooms((prev) =>
          prev.map((r) => {
            const isMatch =
              r.roomNumber === data.roomNumber ||
              r.roomNumber.replace(/\D/g, '') === String(data.roomNumber).replace(/\D/g, '')
            if (isMatch) {
              return {
                ...r,
                status: data.status,
                cleaningTasks: data.cleaningTasks,
              }
            }
            return r
          })
        )
      }
    })

    // 2. Subscribe to Folio Additions
    const unsubscribeFolio = subscribeToFolioUpdates((data) => {
      if (!data || !data.roomNumber) return

      setRooms((prev) =>
        prev.map((r) => {
          const isMatch =
            r.roomNumber === data.roomNumber ||
            r.roomNumber.replace(/\D/g, '') === String(data.roomNumber).replace(/\D/g, '')
          if (isMatch) {
            const incTitle = data.incidental?.title || data.incidental?.item || 'Incidental Charge'
            const incPrice = data.incidental?.price || data.incidental?.amount || 0
            const updatedIncidentals = [
              ...(r.incidentals || []).filter((inc) => inc.id !== data.incidental?.id),
              {
                id: data.incidental?.id || `inc-${Date.now()}`,
                item: incTitle,
                amount: incPrice,
                time: 'Just Now',
              },
            ]
            return {
              ...r,
              incidentals: updatedIncidentals,
              balanceDue: data.newBalanceDue ?? r.balanceDue,
            }
          }
          return r
        })
      )
      toast?.info?.(
        `PKR ${(data.incidental?.price || data.incidental?.amount || 0).toLocaleString()} posted to ${data.roomNumber}`,
        'FOLIO UPDATE'
      )
    })

    // 3. Subscribe to Guest Check-Ins & Check-Outs
    const unsubscribeBookings = subscribeToBookingEvents(({ type, data }) => {
      if (!data) return

      if (type === 'CHECKED_IN') {
        setArrivals((prev) =>
          prev.filter((a) => a.bookingRef !== data.bookingRef && a.id !== data.bookingRef)
        )
        if (data.roomNumber) {
          setRooms((prev) =>
            prev.map((r) => {
              const isMatch =
                r.roomNumber === data.roomNumber ||
                r.roomNumber.replace(/\D/g, '') === String(data.roomNumber).replace(/\D/g, '')
              if (isMatch) {
                return {
                  ...r,
                  status: 'OCCUPIED',
                  guest: data.guest || r.guest,
                }
              }
              return r
            })
          )
        }
        toast?.success?.(`Guest checked into ${data.roomNumber || 'suite'}`, 'PMS CHECK-IN')
      } else if (type === 'CHECKED_OUT') {
        if (data.roomNumber) {
          setRooms((prev) =>
            prev.map((r) => {
              const isMatch =
                r.roomNumber === data.roomNumber ||
                r.roomNumber.replace(/\D/g, '') === String(data.roomNumber).replace(/\D/g, '')
              if (isMatch) {
                return {
                  ...r,
                  status: 'DIRTY',
                  guest: null,
                  phone: null,
                  checkIn: null,
                  checkOut: null,
                  nights: 0,
                  advancePaid: 0,
                  balanceDue: 0,
                  folioNumber: null,
                  cleaningTasks: { linen: false, bathSalts: false, minibar: false, inspection: false },
                  priority: 'HIGH',
                  checkoutTime: 'Just Now',
                  incidentals: [],
                }
              }
              return r
            })
          )
        }
        toast?.info?.(`Guest checked out of ${data.roomNumber || 'suite'}`, 'PMS CHECK-OUT')
      } else if (type === 'NO_SHOW') {
        setArrivals((prev) =>
          prev.filter((a) => a.bookingRef !== data.bookingRef && a.id !== data.bookingRef)
        )
        if (data.roomNumber) {
          setRooms((prev) =>
            prev.map((r) => {
              if (r.roomNumber === data.roomNumber && r.status !== 'OCCUPIED') {
                return { ...r, status: 'AVAILABLE', guest: null }
              }
              return r
            })
          )
        }
        toast?.info?.(`Reservation ${data.bookingRef || ''} marked NO-SHOW`, 'NO-SHOW')
      } else if (type === 'CHECKOUT_REQUESTED') {
        if (data.roomNumber) {
          setRooms((prev) =>
            prev.map((r) => {
              const isMatch =
                r.roomNumber === data.roomNumber ||
                r.roomNumber.replace(/\D/g, '') === String(data.roomNumber).replace(/\D/g, '')
              return isMatch ? { ...r, checkoutRequested: true, bookingStatus: 'CHECKOUT_REQUESTED' } : r
            })
          )
        }
        toast?.info?.(`${data.roomNumber || 'Guest'} requested Express Checkout`, 'CHECKOUT REQUESTED')
      }
    })

    // 4. Subscribe to In-Stay Service Orders, Delivery Updates & Privacy (DND)
    const unsubscribeServices = subscribeToServiceEvents(({ type, data }) => {
      if (!data) return
      if (type === 'SERVICE_ORDERED') {
        setGuestRequests((prev) => {
          if (prev.some((item) => item.id === data.id)) return prev
          return [data, ...prev]
        })
        toast?.info?.(`${data.roomNumber}: ${data.request}`, 'NEW GUEST REQUEST')
      } else if (type === 'SERVICE_UPDATED') {
        setGuestRequests((prev) =>
          prev.map((item) =>
            item.id === data.id
              ? { ...item, status: data.status || 'DELIVERED', deliveredBy: data.deliveredBy || item.deliveredBy }
              : item
          )
        )
      } else if (type === 'DND_CHANGED') {
        const nextDnd = Boolean(data.isDND)
        const targetDigits = String(data.roomNumber || '').replace(/\D/g, '')
        setRooms((prev) =>
          prev.map((r) => {
            const isMatch =
              r.roomNumber === data.roomNumber ||
              (targetDigits && r.roomNumber.replace(/\D/g, '') === targetDigits)
            return isMatch ? { ...r, isDND: nextDnd } : r
          })
        )
        setGuestRequests((prev) =>
          prev.map((req) => {
            const isMatch =
              req.roomNumber === data.roomNumber ||
              (targetDigits && String(req.roomNumber || '').replace(/\D/g, '') === targetDigits)
            return isMatch ? { ...req, isDND: nextDnd } : req
          })
        )
      }
    })

    const unsubscribeSettings = subscribeToSettingsUpdates((nextSettings) => {
      if (nextSettings && typeof nextSettings === 'object') {
        setHotelSettings({ ...nextSettings, taxRate: 0 })
      }
    })

    return () => {
      unsubscribeRooms()
      unsubscribeFolio()
      unsubscribeBookings()
      unsubscribeServices()
      unsubscribeSettings()
    }
  }, [toast])

  useEffect(() => {
    localStorage.setItem('stayza_hotel_arrivals', JSON.stringify(arrivals))
  }, [arrivals])

  useEffect(() => {
    localStorage.setItem('stayza_hotel_requests', JSON.stringify(guestRequests))
  }, [guestRequests])

  useEffect(() => {
    localStorage.setItem('stayza_hotel_tickets', JSON.stringify(maintenanceTickets))
  }, [maintenanceTickets])

  useEffect(() => {
    localStorage.setItem('stayza_hotel_settings', JSON.stringify(systemSettings))
  }, [systemSettings])

  useEffect(() => {
    localStorage.setItem('stayza_hotel_audit', JSON.stringify(auditLogs))
  }, [auditLogs])

  // Helper: Append Audit Log with full date & time formatting and reference cleanup
  const addAuditLog = (action, category, details, actor = 'System Operator') => {
    const now = new Date()
    const dateStr = now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
    const timeStr = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
    const cleanDetails = (details || '')
      .replace(/\?order_id=[^ &]*/g, '')
      .replace(/\?ref=[^ &]*/g, '')

    const newLog = {
      id: `LOG-${Math.floor(700 + Math.random() * 300)}`,
      timestamp: `${dateStr}, ${timeStr} PKT`,
      actor,
      action,
      category,
      details: cleanDetails,
    }
    setAuditLogs((prev) => [newLog, ...prev])
  }

  // -------------------------------------------------------------
  // OPERATIONAL WORKFLOW ACTIONS (Modules 1 - 9)
  // -------------------------------------------------------------

  /**
   * Action A: Create Reservation (Invoked on /reserve)
   * Adds booking to Arrivals and updates audit log
   */
  const createReservation = (bookingData) => {
    const cleanBookingRef = (bookingData.bookingRef || '').split('?')[0].split('&')[0]
    const newArrival = {
      id: `ARR-${Math.floor(900 + Math.random() * 100)}`,
      guest: bookingData.guestDossier.fullName,
      phone: bookingData.guestDossier.phone,
      guestEmail: bookingData.guestDossier.email || null,
      roomNumber: `Suite ${bookingData.residence.roomNumber}`,
      tier: bookingData.residence.tier,
      eta: '14:00 PKT',
      safepayRef: bookingData.safepayRef,
      bookingRef: cleanBookingRef,
      status: `Deposit Confirmed (${systemSettings?.depositRate ?? 30}%)`,
      advancePaid: bookingData.advance,
      totalValuation: bookingData.total,
      nights: bookingData.nights,
    }

    setArrivals((prev) => [newArrival, ...prev])
    addAuditLog(
      'ONLINE_RESERVATION_CREATED',
      'RESERVATION',
      `New booking ${cleanBookingRef} by ${bookingData.guestDossier.fullName} for Suite ${bookingData.residence.roomNumber}. Advance: PKR ${bookingData.advance.toLocaleString()}.`,
      bookingData.guestDossier.fullName
    )
    return newArrival
  }

  /**
   * Action B: Check-in Guest (Invoked on /pms)
   * Enforces clean room guard, supports suite reassignment/upgrade, and optional 70% balance settlement
   */
  const checkInGuest = async (arrivalId, roomNumber, options = {}) => {
    const {
      paymentMethod = null,
      settleBalanceNow = false,
      actorName = currentUser?.name ? `${currentUser.name} (Front Desk)` : 'Front Desk Officer',
    } = typeof options === 'string' ? { actorName: options } : options

    const arrival = arrivals.find((a) => a.id === arrivalId || a.bookingRef === arrivalId)
    const bookingRef = arrival?.bookingRef || arrivalId
    const oldRoomNumber = arrival?.roomNumber
    const targetRoomNumber = roomNumber || oldRoomNumber

    // Defensive check: Verify target room is not DIRTY or MAINTENANCE
    const targetRoomObj = rooms.find((r) => r.roomNumber === targetRoomNumber)
    if (targetRoomObj && ['DIRTY', 'CLEANING', 'MAINTENANCE'].includes(targetRoomObj.status)) {
      toast?.error?.(
        `Cannot check in: ${targetRoomNumber} is currently ${targetRoomObj.status}. Please assign an available clean suite.`,
        'CHECK-IN BLOCKED'
      )
      return false
    }

    const guestName = options.guestName || options.guest || arrival?.guest || 'Walk-In Guest'
    const guestPhone = options.guestPhone || options.phone || arrival?.phone || '+92 300 0000000'
    const guestEmail = options.guestEmail || arrival?.guestEmail || null
    const identificationNumber = options.identificationNumber || arrival?.identificationNumber || null
    const nights = options.nights || arrival?.nights || 1
    const totalVal = options.totalValuation ?? arrival?.totalValuation ?? (targetRoomObj?.nightlyRate ? targetRoomObj.nightlyRate * nights : 45000)
    const advPaid = options.advancePaid ?? arrival?.advancePaid ?? 0
    const balanceDue = Math.max(0, totalVal - advPaid)
    const settledNow = Boolean(settleBalanceNow && paymentMethod)

    // Verify & persist with backend FIRST so rejected check-ins never flash fake UI state
    let res
    try {
      res = await checkInStaffGuest(bookingRef, {
        roomNumber: targetRoomNumber,
        guestName,
        guestPhone,
        guestEmail,
        earlyCheckIn: Boolean(options.earlyCheckIn),
        identificationNumber,
        nights,
        paymentMethod,
        settleBalanceNow,
        actorName,
      })
    } catch (err) {
      toast?.error?.(
        err?.message || 'Could not complete check-in. Please verify booking dates and suite status.',
        'CHECK-IN BLOCKED'
      )
      return false
    }

    const realRef = res?.data?.bookingReference || bookingRef
    const snapshot = res?.data?.pricingSnapshot
    const resolvedAdvancePaid = snapshot?.advancePaid ?? (advPaid + (settledNow ? balanceDue : 0))
    const resolvedBalanceDue = snapshot?.balanceDue ?? (settledNow ? 0 : balanceDue)

    // Room state update: strictly enforce OCCUPIED status and guest assignment
    setRooms((prev) =>
      prev.map((r) => {
        if (oldRoomNumber && oldRoomNumber !== targetRoomNumber && r.roomNumber === oldRoomNumber) {
          return {
            ...r,
            status: r.status === 'OCCUPIED' ? 'AVAILABLE' : r.status,
            guest: null,
          }
        }
        if (r.roomNumber === targetRoomNumber) {
          return {
            ...r,
            status: 'OCCUPIED',
            guest: guestName,
            phone: guestPhone,
            guestEmail: guestEmail || r.guestEmail || null,
            checkIn: new Date().toLocaleDateString('en-GB'),
            checkOut: 'In-House',
            nights,
            advancePaid: resolvedAdvancePaid,
            balanceDue: resolvedBalanceDue,
            folioNumber: `FOL-${targetRoomNumber.replace(/\D/g, '')}-${Math.floor(10 + Math.random() * 90)}`,
            bookingRef: realRef,
          }
        }
        return r
      })
    )

    if (settledNow && balanceDue > 0) {
      addDeskPayment({
        type: 'CHECKIN_BALANCE',
        method: paymentMethod,
        amount: balanceDue,
        roomNumber: targetRoomNumber,
        guest: guestName,
        bookingRef: realRef,
        notes: `Check-in tariff settlement via ${paymentMethod}`,
      })
    }

    setArrivals((prev) => prev.filter((a) => a.id !== arrivalId && a.bookingRef !== arrivalId))
    addAuditLog(
      'CHECKIN_COMPLETED',
      'PMS',
      `Checked in ${guestName} into ${targetRoomNumber}.${settleBalanceNow ? ` Settled balance PKR ${balanceDue.toLocaleString()} via ${paymentMethod}.` : ''}`,
      actorName
    )

    return true
  }

  const isClientOnlyError = (err) => err?.message === 'Backend API unavailable. Running in client mode.'

  /**
   * Action C: Check-out Guest & Release Folio (Invoked on /pms)
   * Collects remaining balance (Cash or Card POS), transitions room to DIRTY, records in cashier ledger
   */
  const checkOutGuest = async (roomNumber, options = {}) => {
    const {
      paymentMethod = 'CASH',
      amountPaid = null,
      actorName = 'Front Desk Officer',
    } = typeof options === 'string' ? { actorName: options } : options

    const currentRoom = rooms.find((r) => r.roomNumber === roomNumber)
    const guestName = currentRoom?.guest || 'Guest'
    const bookingRef = currentRoom?.bookingRef || `TH-${roomNumber.replace(/\D/g, '')}-9041`
    const finalBalance = amountPaid !== null ? amountPaid : (currentRoom?.balanceDue || 0)

    const prevRoomsSnapshot = rooms
    const prevPaymentsSnapshot = deskPayments
    const prevExpectedCheckoutsSnapshot = expectedCheckouts

    // Record collected checkout settlement in cashier drawer
    if (finalBalance > 0) {
      addDeskPayment({
        type: 'CHECKOUT_SETTLEMENT',
        method: paymentMethod,
        amount: finalBalance,
        locationId: currentRoom?.locationId || 'sindh-coast',
        roomNumber,
        guest: guestName,
        bookingRef,
        notes: `Check-out folio settlement via ${paymentMethod}`,
      })
    }

    setExpectedCheckouts((prev) =>
      prev.filter((item) => item.roomNumber !== roomNumber && item.bookingReference !== bookingRef)
    )

    setRooms((prev) =>
      prev.map((r) => {
        if (r.roomNumber === roomNumber) {
          return {
            ...r,
            status: 'DIRTY',
            guest: null,
            phone: null,
            checkIn: null,
            checkOut: null,
            nights: 0,
            advancePaid: 0,
            balanceDue: 0,
            folioNumber: null,
            cleaningTasks: { linen: false, bathSalts: false, minibar: false, inspection: false },
            priority: 'HIGH',
            checkoutTime: 'Just Now',
            incidentals: [],
          }
        }
        return r
      })
    )

    try {
      await checkOutStaffGuest(bookingRef, {
        paymentMethod: paymentMethod === 'CARD' || paymentMethod === 'CARD_POS' ? 'CARD_POS' : 'CASH_AT_DESK',
      })
    } catch (err) {
      if (!isClientOnlyError(err)) {
        setRooms(prevRoomsSnapshot)
        setDeskPayments(prevPaymentsSnapshot)
        setExpectedCheckouts(prevExpectedCheckoutsSnapshot)
        toast?.error?.(
          err?.message || `Could not complete check-out for ${roomNumber} on server.`,
          'CHECK-OUT FAILED'
        )
        return false
      }
      console.warn('[PMS CheckOut] Client-only fallback:', err.message)
    }

    addAuditLog(
      'CHECKOUT_AND_SETTLEMENT',
      'PMS',
      `Checked out ${guestName} from ${roomNumber}. Balance settled: PKR ${finalBalance.toLocaleString()} via ${paymentMethod}. Room flagged DIRTY for housekeeping turnover.`,
      actorName
    )

    return true
  }

  /**
   * Action C2: Mark No-Show (Invoked on /pms)
   * Releases assigned room to AVAILABLE and retains 30% advance deposit per cancellation policy
   */
  const markNoShow = async (arrivalId, roomNumber, actorName = 'Front Desk Officer') => {
    const arrival = arrivals.find((a) => a.id === arrivalId || a.bookingRef === arrivalId)
    const bookingRef = arrival?.bookingRef || arrivalId
    const targetRoomNumber = roomNumber || arrival?.roomNumber

    const prevArrivalsSnapshot = arrivals
    const prevRoomsSnapshot = rooms

    // Remove from arrivals queue
    setArrivals((prev) => prev.filter((a) => a.id !== arrivalId && a.bookingRef !== arrivalId))

    // Release assigned room back to AVAILABLE if not occupied
    if (targetRoomNumber) {
      setRooms((prev) =>
        prev.map((r) => {
          if (r.roomNumber === targetRoomNumber && r.status !== 'OCCUPIED') {
            return {
              ...r,
              status: 'AVAILABLE',
              guest: null,
            }
          }
          return r
        })
      )
    }

    try {
      await markNoShowStaffGuest(bookingRef, { actorName })
    } catch (err) {
      if (!isClientOnlyError(err)) {
        setArrivals(prevArrivalsSnapshot)
        setRooms(prevRoomsSnapshot)
        toast?.error?.(
          err?.message || 'Could not record No-Show on server.',
          'NO-SHOW SYNC FAILED'
        )
        return false
      }
      console.warn('[PMS NoShow] Client-only fallback:', err.message)
    }

    addAuditLog(
      'NO_SHOW_RECORDED',
      'PMS',
      `Guest ${arrival?.guest || 'Guest'} marked NO-SHOW for reservation ${bookingRef}. Suite ${targetRoomNumber || 'N/A'} released to AVAILABLE. ${systemSettings?.depositRate ?? 30}% advance deposit retained.`,
      actorName
    )

    toast?.info?.(
      `${arrival?.guest || 'Guest'} marked No-Show. Suite ${targetRoomNumber || ''} released.`,
      'NO-SHOW RECORDED'
    )

    return true
  }

  /**
   * Action C3: Close Cashier Shift (Z-Report Certification)
   * Updates shift lifecycle to CLOSED and certifies drawer balance
   */
  const closeCashierShift = ({ countedCash, shiftNotes, actorName = 'Front Desk Officer' }) => {
    const expected = openingFloat + cashCollected
    const variance = Number(countedCash || 0) - expected

    setShiftSession({
      status: 'CLOSED',
      staffName: actorName.replace(/\s*\(Front Desk\)/i, '').trim(),
      closedAt: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
      variance,
      countedCash: Number(countedCash || 0),
      expectedCash: expected,
      shiftNotes,
    })

    addAuditLog(
      'SHIFT_CLOSED',
      'PMS',
      `Cashier shift certified & closed by ${actorName}. Expected: PKR ${expected.toLocaleString()}, Physically Counted: PKR ${Number(countedCash || 0).toLocaleString()}, Variance: PKR ${variance.toLocaleString()}. Notes: ${shiftNotes}`,
      actorName
    )

    toast?.success?.('Cashier shift certified and closed. Awaiting shift handover.', 'SHIFT RECONCILIATION')
    return { expected, countedCash: Number(countedCash || 0), variance }
  }

  /**
   * Action C4: Open / Handover Cashier Shift (Invoked when next receptionist arrives)
   */
  const openCashierShift = (newStaffName = 'Front Desk Officer') => {
    setShiftSession({
      status: 'OPEN',
      staffName: newStaffName,
      openedAt: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
      closedAt: null,
    })
    addAuditLog(
      'SHIFT_OPENED',
      'PMS',
      `New cashier shift opened by ${newStaffName}. Float: PKR ${openingFloat.toLocaleString()}`,
      newStaffName
    )
    toast?.success?.(`Cashier shift opened for ${newStaffName}`, 'SHIFT ACTIVE')
  }

  /**
   * Action D: Add Incidental to Room Folio (Invoked on /pms)
   * Posts extra charge with 0% tax (Transparent all-inclusive luxury pricing)
   */
  const addIncidental = async (roomNumber, itemTitle, amount, actorName = 'Front Desk') => {
    const currentRoom = rooms.find((r) => r.roomNumber === roomNumber)
    const bookingRef = currentRoom?.bookingRef || roomNumber

    setRooms((prev) =>
      prev.map((r) => {
        if (r.roomNumber === roomNumber) {
          const updatedIncidentals = [
            ...(r.incidentals || []),
            {
              id: `inc-${Date.now()}`,
              item: itemTitle,
              amount,
              time: 'Just Now',
            },
          ]
          return {
            ...r,
            status: 'OCCUPIED',
            incidentals: updatedIncidentals,
            balanceDue: (r.balanceDue || 0) + amount,
          }
        }
        return r
      })
    )

    addAuditLog(
      'INCIDENTAL_POSTED',
      'BILLING',
      `Posted ${itemTitle} (+PKR ${amount.toLocaleString()}) to ${roomNumber} folio.`,
      actorName
    )

    try {
      await postFolioCharge(bookingRef, { item: itemTitle, price: amount })
    } catch (err) {
      console.warn('[PMS Incidental] Remote Atlas sync warning:', err.message)
    }
  }

  /**
   * Action E: Housekeeping Task Checklist Toggle (Invoked on /housekeeping)
   * Optimistically updates checklist and syncs via WebSockets to Front Desk PMS
   */
  const updateCleaningTask = async (roomNumber, taskKey, isComplete, actor = 'Housekeeping Staff') => {
    const prevRoomsSnapshot = rooms
    const prevInventorySnapshot = inventory

    // 1. Optimistic UI update for Room
    setRooms((prev) =>
      prev.map((r) => {
        const isMatch = r.roomNumber === roomNumber
        if (isMatch) {
          const updatedTasks = { ...r.cleaningTasks, [taskKey]: isComplete }
          return {
            ...r,
            cleaningTasks: updatedTasks,
            status: 'CLEANING',
          }
        }
        return r
      })
    )

    // 2. Auto-deduct inventory supplies if step completed
    if (isComplete) {
      setInventory((prev) =>
        prev.map((item) => {
          if (taskKey === 'linen') {
            if (item.name === 'Bed Sheets') {
              return { ...item, inStock: Math.max(0, item.inStock - 1), inLaundry: (item.inLaundry || 0) + 1 }
            }
            if (item.name === 'Bath Towels') {
              return { ...item, inStock: Math.max(0, item.inStock - 2), inLaundry: (item.inLaundry || 0) + 2 }
            }
          } else if (taskKey === 'bathSalts') {
            if (item.name === 'Soap & Shampoo') {
              return { ...item, inStock: Math.max(0, item.inStock - 1) }
            }
          } else if (taskKey === 'minibar') {
            if (item.name === 'Water Bottles') {
              return { ...item, inStock: Math.max(0, item.inStock - 2) }
            }
            if (item.name === 'Tea & Coffee Kits') {
              return { ...item, inStock: Math.max(0, item.inStock - 1) }
            }
            if (item.name === 'Snacks') {
              return { ...item, inStock: Math.max(0, item.inStock - 1) }
            }
          }
          return item
        })
      )
    }

    // 3. Persist to MongoDB Atlas and broadcast across WebSockets (<40ms)
    try {
      await patchRoomChecklist(roomNumber, {
        taskKey,
        isComplete,
        cleanerName: actor,
      })
    } catch (err) {
      if (!isClientOnlyError(err)) {
        setRooms(prevRoomsSnapshot)
        setInventory(prevInventorySnapshot)
        toast?.error?.(err?.message || 'Could not update checklist on server.', 'SYNC FAILED')
        return false
      }
      console.warn('[Housekeeping Checklist] Client-only fallback:', err.message)
    }
  }

  /**
   * Action F: Certify Room Ready & Available (Invoked on /housekeeping)
   * Advances room to AVAILABLE so Front Desk PMS immediately turns green!
   */
  const certifyRoomReady = async (roomNumber, cleanerName = 'Bilal Farooq') => {
    const prevRoomsSnapshot = rooms

    // 1. Optimistic UI update
    setRooms((prev) =>
      prev.map((r) => {
        const isMatch =
          r.roomNumber === roomNumber ||
          r.roomNumber.replace(/\D/g, '') === String(roomNumber).replace(/\D/g, '')
        if (isMatch) {
          return {
            ...r,
            status: 'AVAILABLE',
            cleaningTasks: { linen: true, bathSalts: true, minibar: true, inspection: true },
            priority: 'NORMAL',
            checkoutTime: 'Turnover Completed',
          }
        }
        return r
      })
    )

    // 2. Persist to MongoDB Atlas and broadcast across WebSockets (<40ms)
    try {
      await patchRoomStatus(roomNumber, {
        status: 'AVAILABLE',
        cleanerName,
        actor: cleanerName,
      })
    } catch (err) {
      if (!isClientOnlyError(err)) {
        setRooms(prevRoomsSnapshot)
        toast?.error?.(err?.message || `Could not certify ${roomNumber} on server.`, 'SYNC FAILED')
        return false
      }
      console.warn('[Housekeeping Certify] Client-only fallback:', err.message)
    }

    addAuditLog(
      'ROOM_CLEANING_CERTIFIED',
      'HOUSEKEEPING',
      `${roomNumber} inspected and certified AVAILABLE by ${cleanerName}. Ready for guest arrivals.`,
      cleanerName
    )
    return true
  }

  /**
   * Action G: Request In-Stay Guest Service (Invoked on /my-stay)
   * Dispatches request live to Housekeeping feed & appends to Room Folio
   */
  const requestGuestService = (roomNumber, guestName, serviceTitle, price, category = 'Housekeeping') => {
    const targetRoom = rooms.find((r) => r.roomNumber === roomNumber)
    const locationId = targetRoom?.locationId || (roomNumber?.startsWith('MR') ? 'murree' : roomNumber?.startsWith('LH') ? 'lahore' : roomNumber?.startsWith('HZ') ? 'hunza' : 'sindh-coast')
    const city = targetRoom?.city || (locationId === 'murree' ? 'Murree' : locationId === 'lahore' ? 'Lahore' : locationId === 'hunza' ? 'Hunza' : 'Sindh')

    const newReq = {
      id: `REQ-${Math.floor(500 + Math.random() * 500)}`,
      roomNumber,
      guestName,
      request: serviceTitle,
      category,
      locationId,
      city,
      price,
      requestedAt: 'Just Now',
      status: 'PENDING',
    }

    setGuestRequests((prev) => [newReq, ...prev])

    // If price > 0, post to room folio
    if (price > 0) {
      addIncidental(roomNumber, serviceTitle, price, `${guestName} (Guest Portal)`)
    }

    addAuditLog(
      'GUEST_SERVICE_DISPATCHED',
      'GUEST_SERVICES',
      `${guestName} (${roomNumber}) requested: ${serviceTitle}.`,
      guestName
    )
    return newReq
  }

  /**
   * Action H: Mark In-Stay Request Delivered (Invoked on /housekeeping)
   */
  const markServiceDelivered = async (requestId, cleanerName = 'Housekeeping Staff') => {
    const targetReq = guestRequests.find((r) => r.id === requestId)
    pendingDeliveryIdsRef.current.add(requestId)
    setGuestRequests((prev) =>
      prev.map((req) => (req.id === requestId ? { ...req, status: 'DELIVERED', deliveredBy: cleanerName } : req))
    )
    if (targetReq?.bookingReference) {
      try {
        await updateServiceOrderStatus(targetReq.bookingReference, requestId, 'DELIVERED')
      } catch (err) {
        console.warn('[HotelDataContext.markServiceDelivered] DB sync warning:', err.message)
      }
    }
    pendingDeliveryIdsRef.current.delete(requestId)
    addAuditLog('SERVICE_REQUEST_DELIVERED', 'HOUSEKEEPING', `Request #${requestId} delivered to suite.`, cleanerName)
  }

  /**
   * Action I: Log Maintenance Ticket (Invoked on /housekeeping)
   * If urgency is URGENT or HIGH, lock room status to MAINTENANCE!
   */
  const createMaintenanceTicket = async (ticketData, reporterName = 'Staff Member') => {
    const newTicket = {
      id: `TKT-${Math.floor(100 + Math.random() * 900)}`,
      ...ticketData,
      status: 'OPEN',
      reportedAt: 'Just Now',
    }

    setMaintenanceTickets((prev) => [newTicket, ...prev])

    if (ticketData.urgency === 'URGENT' || ticketData.urgency === 'HIGH') {
      setRooms((prev) =>
        prev.map((r) => (r.roomNumber === ticketData.roomNumber ? { ...r, status: 'MAINTENANCE' } : r))
      )
    }

    addAuditLog(
      'MAINTENANCE_TICKET_LOGGED',
      'MAINTENANCE',
      `Logged ${ticketData.urgency} ticket for ${ticketData.roomNumber}: ${ticketData.issue}`,
      reporterName
    )

    try {
      await createMaintenanceTicketApi({
        roomNumber: ticketData.roomNumber,
        issueCategory: ticketData.category || 'OTHER',
        issueDescription: ticketData.issue,
        priority: ticketData.urgency || 'MEDIUM',
        lockRoom: ticketData.urgency === 'URGENT' || ticketData.urgency === 'HIGH',
      })
    } catch (err) {
      console.warn('[Maintenance Ticket] Atlas sync warning:', err.message)
    }

    return newTicket
  }

  /**
   * Action J: Restock Supplies or Return Cleaned Linens from Laundry (Priority 2)
   */
  const restockInventory = async (itemId, amount = 10, type = 'clean_restock') => {
    try {
      const res = await restockInventoryItem(itemId, amount, type)
      if (res.success && res.data) {
        if (res.data.inventory) {
          setInventory(res.data.inventory)
        }
        toast?.success?.(res.message || 'Supplies replenished', 'INVENTORY')
        return res.data
      }
    } catch (err) {
      console.warn('[Inventory Restock] Remote sync fallback:', err.message)
      setInventory((prev) =>
        prev.map((item) => {
          if (item._id === itemId || item.name === itemId) {
            if (type === 'laundry_return' && item.category === 'linen') {
              const ret = Math.min(amount, item.inLaundry || 0)
              return {
                ...item,
                inStock: (item.inStock || 0) + ret,
                inLaundry: Math.max(0, (item.inLaundry || 0) - ret),
              }
            }
            return {
              ...item,
              inStock: (item.inStock || 0) + amount,
            }
          }
          return item
        })
      )
      toast?.info?.(`Stock replenished (+${amount})`, 'LOCAL RESTOCK')
    }
  }

  const clearPublicCatalogCache = () => {
    try {
      localStorage.removeItem('stayza_public_suites_cache')
    } catch {}
  }

  /**
   * Action: Create New Luxury Suite (Invoked on /admin)
   * Optimistically prepends room to state and persists to MongoDB Atlas via POST /api/admin/rooms
   */
  const createSuite = async (suiteData, actorName = 'General Manager') => {
    mutationSeqRef.current += 1
    const formattedRoom = {
      ...suiteData,
      nightlyRate: Number(suiteData.baseNightlyRate || suiteData.nightlyRate),
      status: suiteData.status || 'AVAILABLE',
      cleaningTasks: { linen: true, bathSalts: true, minibar: true, inspection: true },
    }

    setRooms((prev) => [formattedRoom, ...prev])
    addAuditLog(
      'SUITE_CREATED',
      'INVENTORY',
      `Created new ${formattedRoom.tier || 'Suite'} ${formattedRoom.roomNumber} (${formattedRoom.name}) at ${formattedRoom.locationId}.`,
      actorName
    )

    try {
      const res = await createAdminSuite(suiteData)
      clearPublicCatalogCache()
      if (res?.data) {
        setRooms((prev) =>
          prev.map((r) =>
            r.roomNumber === formattedRoom.roomNumber
              ? { ...r, ...res.data, nightlyRate: res.data.baseNightlyRate || r.nightlyRate }
              : r
          )
        )
      }
      return res?.data || formattedRoom
    } catch (err) {
      console.warn('[HotelDataContext.createSuite] Remote sync warning:', err.message)
      throw err
    }
  }

  /**
   * Action: Update Suite Details (Invoked on /admin)
   * Updates state optimistically and persists to MongoDB Atlas via PUT /api/admin/rooms/:id
   */
  const updateSuite = async (roomNumber, updatedData, actorName = 'General Manager') => {
    mutationSeqRef.current += 1
    setRooms((prev) =>
      prev.map((r) => {
        if (r.roomNumber === roomNumber) {
          const nextRate = updatedData.baseNightlyRate !== undefined
            ? Number(updatedData.baseNightlyRate)
            : updatedData.nightlyRate !== undefined
            ? Number(updatedData.nightlyRate)
            : r.nightlyRate

          return { ...r, ...updatedData, nightlyRate: nextRate }
        }
        return r
      })
    )

    addAuditLog(
      'SUITE_UPDATED',
      'INVENTORY',
      `Updated suite ${roomNumber} details and specifications.`,
      actorName
    )

    try {
      const res = await updateAdminSuite(roomNumber, updatedData)
      clearPublicCatalogCache()
      return res?.data
    } catch (err) {
      console.warn('[HotelDataContext.updateSuite] Remote sync warning:', err.message)
      throw err
    }
  }

  /**
   * Action: Delete / Decommission Suite (Invoked on /admin)
   * Removes from state optimistically and deletes in MongoDB Atlas via DELETE /api/admin/rooms/:id
   */
  const deleteSuite = async (roomNumber, actorName = 'General Manager') => {
    mutationSeqRef.current += 1
    const prevRoomsSnapshot = rooms
    setRooms((prev) => prev.filter((r) => r.roomNumber !== roomNumber))

    try {
      await deleteAdminSuite(roomNumber)
      clearPublicCatalogCache()
    } catch (err) {
      if (!isClientOnlyError(err)) {
        setRooms(prevRoomsSnapshot)
      }
      console.warn('[HotelDataContext.deleteSuite] Remote sync warning:', err.message)
      throw err
    }

    addAuditLog(
      'SUITE_DECOMMISSIONED',
      'INVENTORY',
      `Decommissioned suite ${roomNumber} from active hotel inventory.`,
      actorName
    )
  }

  /**
   * Action K: Update Base Room Rate (Invoked on /admin)
   * Updates state optimistically and persists to MongoDB Atlas via PATCH /api/admin/rooms/:id/rate
   */
  const updateRoomRate = async (roomNumber, newRate, actorName = 'General Manager') => {
    mutationSeqRef.current += 1
    const rateNum = Number(newRate)
    setRooms((prev) =>
      prev.map((r) => (r.roomNumber === roomNumber ? { ...r, nightlyRate: rateNum } : r))
    )
    addAuditLog(
      'ROOM_RATE_UPDATED',
      'SETTINGS',
      `Updated ${roomNumber} base nightly tariff to PKR ${rateNum.toLocaleString()}.`,
      actorName
    )

    try {
      await patchAdminRoomRate(roomNumber, rateNum)
      clearPublicCatalogCache()
    } catch (err) {
      console.warn('[HotelDataContext.updateRoomRate] Remote sync warning:', err.message)
    }
  }

  /**
   * Action K: Toggle Room Refurbishment Maintenance (Invoked on /admin)
   * Updates state optimistically and locks/unlocks room in MongoDB Atlas via PATCH /api/rooms/:id/status
   */
  const toggleRoomMaintenance = async (roomNumber, actorName = 'General Manager') => {
    const prevRoomsSnapshot = rooms
    const targetRoom = rooms.find((r) => r.roomNumber === roomNumber)
    if (!targetRoom) return false

    const nextStatus = targetRoom.status === 'MAINTENANCE' ? 'AVAILABLE' : 'MAINTENANCE'
    mutationSeqRef.current += 1

    setRooms((prev) =>
      prev.map((r) => (r.roomNumber === roomNumber ? { ...r, status: nextStatus } : r))
    )

    try {
      const res = await patchRoomStatus(roomNumber, { status: nextStatus })
      const confirmedStatus = res?.data?.status || nextStatus
      setRooms((prev) =>
        prev.map((r) => (r.roomNumber === roomNumber ? { ...r, status: confirmedStatus } : r))
      )
      try {
        localStorage.removeItem('stayza_public_suites_cache')
      } catch {}
    } catch (err) {
      if (!isClientOnlyError(err)) {
        setRooms(prevRoomsSnapshot)
        toast?.error?.(err?.message || `Could not update maintenance status for ${roomNumber}.`, 'SYNC FAILED')
        return false
      }
      console.warn('[HotelDataContext.toggleRoomMaintenance] Client-only fallback:', err.message)
    }

    addAuditLog(
      'MAINTENANCE_TOGGLED',
      'SETTINGS',
      `Toggled maintenance mode on ${roomNumber} (${nextStatus}).`,
      actorName
    )
    return true
  }

  /**
   * Action L: Update System Configuration Settings (Invoked on /admin)
   */
  const updateSettings = async (newSettings, actorName = 'General Manager') => {
    const prevSettingsSnapshot = systemSettings
    const normalized = { ...newSettings, taxRate: 0 }
    setHotelSettings(normalized)

    try {
      const res = await saveAdminHotelSettings(normalized)
      const persisted = res?.data ? { ...res.data, taxRate: 0 } : normalized
      setHotelSettings(persisted)
      try {
        localStorage.setItem('stayza_hotel_settings', JSON.stringify(persisted))
      } catch {}
      addAuditLog(
        'SYSTEM_SETTINGS_UPDATE',
        'SETTINGS',
        `Updated deposit requirement to ${persisted.depositRate}%.`,
        actorName
      )
      return persisted
    } catch (err) {
      if (!isClientOnlyError(err)) {
        setHotelSettings(prevSettingsSnapshot)
        throw err
      }
      try {
        localStorage.setItem('stayza_hotel_settings', JSON.stringify(normalized))
      } catch {}
      return normalized
    }
  }

  const value = {
    selectedLocation,
    setSelectedLocation,
    locations: LOCATIONS,
    rooms,
    arrivals,
    guestRequests,
    maintenanceTickets,
    inventory,
    systemSettings,
    auditLogs,
    deskPayments,
    expectedCheckouts,
    cashCollected,
    cardPOS,
    openingFloat,
    expectedCashTotal,
    shiftSession,
    openCashierShift,
    addDeskPayment,
    createReservation,
    checkInGuest,
    checkOutGuest,
    markNoShow,
    closeCashierShift,
    addIncidental,
    updateCleaningTask,
    certifyRoomReady,
    requestGuestService,
    markServiceDelivered,
    createMaintenanceTicket,
    restockInventory,
    createSuite,
    updateSuite,
    deleteSuite,
    updateRoomRate,
    toggleRoomMaintenance,
    updateSettings,
    addAuditLog,
  }

  return <HotelDataContext.Provider value={value}>{children}</HotelDataContext.Provider>
}

export function useHotelData() {
  const context = useContext(HotelDataContext)
  if (!context) {
    throw new Error('useHotelData must be used within a HotelDataProvider')
  }
  return context
}
