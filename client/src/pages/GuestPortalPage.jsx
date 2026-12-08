import React, { useState, useMemo, useEffect, useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import BrandLogo from '../components/BrandLogo'
import { RESIDENCES } from '../data/residences'
import { useAuth } from '../context/AuthContext'
import { useHotelData } from '../context/HotelDataContext'
import { useToast } from '../context/ToastContext'
import BookingLookup from '../components/stay/BookingLookup'
import InvoicePreviewModal from '../components/invoice/InvoicePreviewModal'
import {
  lookupStay,
  fetchGuestStayHistory,
  toggleDigitalDoor,
  updateStaySettings,
  orderStayService,
  cancelStayService,
  requestStayCheckout,
  submitStayFeedback,
  updatePassword,
} from '../services/api'

// Bespoke Luxury SVG Icons for Portal Navigation & Services
const KeyIcon = ({ className = "w-4 h-4" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 2l-2 2m-1.5 1.5L16 7l-2-2m-3.5 3.5a5 5 0 1 0-7.07 7.07 5 5 0 0 0 7.07-7.07z" />
  </svg>
)

const LockClosedIcon = ({ className = "w-4 h-4" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </svg>
)

const LockOpenIcon = ({ className = "w-4 h-4" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
    <path d="M7 11V7a5 5 0 0 1 9.9-1" />
  </svg>
)

const ThermometerIcon = ({ className = "w-5 h-5" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z" />
  </svg>
)

const WifiIcon = ({ className = "w-5 h-5" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12.55a11 11 0 0 1 14.08 0" />
    <path d="M1.42 9a16 16 0 0 1 21.16 0" />
    <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
    <line x1="12" y1="20" x2="12.01" y2="20" strokeWidth="2.5" />
  </svg>
)

const CarIcon = ({ className = "w-5 h-5" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="1" y="5" width="22" height="13" rx="2" />
    <path d="M7 15h.01M17 15h.01" strokeWidth="2.5" />
  </svg>
)

const DiningIcon = ({ className = "w-4 h-4" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 19h18M4 15h16a8 8 0 0 0-16 0zM12 4v3" />
  </svg>
)

const SpaIcon = ({ className = "w-4 h-4" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 22c5.523 0 10-4.477 10-10a10 10 0 0 0-10-10C6.477 2 2 6.477 2 12c0 5.523 4.477 10 10 10z" />
    <path d="M7 12c3.5 0 6-2.5 6-6 0 3.5 2.5 6 6 6-3.5 0-6 2.5-6 6 0-3.5-2.5-6-6-6z" />
  </svg>
)

const ButlerIcon = ({ className = "w-4 h-4" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    <path d="M12 2v2" />
  </svg>
)

const FolioIcon = ({ className = "w-4 h-4" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" />
  </svg>
)

const BedIcon = ({ className = "w-5 h-5 text-amber-800" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 4v16M2 8h18a2 2 0 0 1 2 2v10M2 17h20M6 8v9" />
  </svg>
)

const CandleIcon = ({ className = "w-5 h-5 text-amber-800" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 2s-3 3.5-3 6a3 3 0 0 0 6 0c0-2.5-3-6-3-6z" />
    <path d="M6 13v8a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-8" />
    <line x1="6" y1="13" x2="18" y2="13" />
  </svg>
)

const SpinnerIcon = ({ className = "w-4 h-4 animate-spin" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
  </svg>
)

// Demo Stay Record for Suite SC-301
const DEMO_BOOKING = {
  bookingRef: 'ST-301-9041',
  roomNumber: 'SC-301',
  residence: RESIDENCES[0],
  guestName: 'Dr. Tariq Khan',
  guestEmail: 'tariq.khan@luxury.pk',
  guestPhone: '+92 300 8219401',
  nights: 4,
  checkIn: 'Nov 24, 2026',
  checkOut: 'Nov 28, 2026',
  checkInTime: '14:00 PKT',
  checkOutTime: '12:00 PKT',
  guestCount: 2,
  safepayRef: 'SPF-892104',
  initialServices: [],
}

// In-Suite Dining Catalog — Authentic Luxury Room Service
const DINING_MENU = [
  {
    id: 'dining-1',
    category: 'Dining',
    title: 'Club Sandwich & Fries',
    description: 'Toasted sandwich with grilled chicken, cheddar cheese, lettuce, and crispy fries.',
    price: 2400,
    timeEst: '25 mins',
    tag: 'Popular',
    image: '/Images/dining/club-sandwich.webp',
  },
  {
    id: 'dining-2',
    category: 'Dining',
    title: 'Grilled Fish & Greens',
    description: 'Fresh pan-grilled fish fillet served with steamed vegetables and herb butter.',
    price: 4800,
    timeEst: '35 mins',
    tag: 'Chef Special',
    image: 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'dining-3',
    category: 'Dining',
    title: 'Continental Breakfast',
    description: 'Fresh croissants, jam, yogurt, eggs, and fresh orange juice.',
    price: 3200,
    timeEst: '20 mins',
    tag: 'Morning',
    image: 'https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'dining-4',
    category: 'Dining',
    title: 'Fresh Fruit Platter',
    description: 'Sliced seasonal fruits served fresh with natural honey.',
    price: 1600,
    timeEst: '15 mins',
    tag: 'Fresh',
    image: 'https://images.unsplash.com/photo-1519996529931-28324d5a630e?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'dining-5',
    category: 'Dining',
    title: 'Iced Coffee',
    description: 'Chilled double espresso served over ice with fresh milk or mint.',
    price: 1200,
    timeEst: '10 mins',
    tag: 'Beverage',
    image: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=800&q=80',
  },
]

// Cedar Spa & Housekeeping Catalog — Simple & Clear Services
const SPA_HOUSEKEEPING_SERVICES = [
  {
    id: 'spa-body-massage',
    category: 'Spa',
    title: 'Full Body Massage',
    description: 'Relaxing full body oil massage to relieve tiredness and muscle soreness.',
    price: 6000,
    timeEst: '60 mins',
    badge: 'Popular',
    image: '/Images/estate/wellness-spa.webp',
  },
  {
    id: 'spa-head-shoulder',
    category: 'Spa',
    title: 'Head & Shoulder Massage',
    description: 'Quick tension-relief massage focusing on head, neck, and shoulder stiffness.',
    price: 3500,
    timeEst: '30 mins',
    badge: 'Quick Relief',
    image: '/Images/estate/wellness-spa.webp',
  },
  {
    id: 'spa-foot-massage',
    category: 'Spa',
    title: 'Foot Massage',
    description: 'Gentle pressure massage for feet and calves after travel or walking.',
    price: 3000,
    timeEst: '30 mins',
    badge: 'Relaxation',
    image: '/Images/estate/wellness-spa.webp',
  },
  {
    id: 'spa-herbal-facial',
    category: 'Spa',
    title: 'Herbal Facial',
    description: 'Refreshing skin cleansing and natural herbal face mask treatment.',
    price: 4500,
    timeEst: '45 mins',
    badge: 'Skincare',
    image: '/Images/estate/wellness-spa.webp',
  },
  {
    id: 'spa-warm-bath',
    category: 'Spa',
    title: 'Warm Bath Setup',
    description: 'Warm soothing bath prepared in your suite tub with natural bath salts and oils.',
    price: 2500,
    timeEst: '30 mins',
    badge: 'In-Suite Bath',
    image: 'https://res.cloudinary.com/v1rl3ras/image/upload/v1795019373/hotel-suites/suite-301/suite-301-bath.webp',
  },
  {
    id: 'hk-turndown',
    category: 'Housekeeping',
    title: 'Evening Turndown Service',
    description: 'Subtle ambient lighting, bedside iced water carafe, and bed prepared for rest.',
    price: 0,
    timeEst: '20 mins',
    badge: 'Complimentary',
    image: '/Images/spa/evening-turndown.webp',
  },
  {
    id: 'hk-towels-robes',
    category: 'Housekeeping',
    title: 'Extra Towels & Bathrobes',
    description: 'Fresh set of clean cotton bath sheets, hand towels, and comfortable bathrobes.',
    price: 0,
    timeEst: '15 mins',
    badge: 'Complimentary',
    image: '/Images/spa/plush-towels-robes.webp',
  },
  {
    id: 'hk-pillows-linen',
    category: 'Housekeeping',
    title: 'Extra Pillows & Blankets',
    description: 'Fresh Egyptian cotton bed linens with extra soft pillows and warm blankets.',
    price: 0,
    timeEst: '15 mins',
    badge: 'Complimentary',
    image: 'https://res.cloudinary.com/v1rl3ras/image/upload/v1795019369/hotel-suites/suite-301/suite-301-bedroom.webp',
  },
]

// Butler & Concierge Services
const BUTLER_SERVICES = [
  {
    id: 'concierge-1',
    category: 'Transport',
    title: 'Airport Pick & Drop',
    description: 'Private sedan with refreshments and luggage help straight to your suite.',
    price: 12000,
    timeEst: 'Scheduled Pickup',
    image: '/Images/concierge/private-chauffeur.webp',
  },
  {
    id: 'concierge-2',
    category: 'Transport',
    title: 'Helipad Transfer',
    description: 'Direct helicopter ride between the hotel helipad and the airport.',
    price: 25000,
    timeEst: 'Scheduled Flight',
    image: '/Images/concierge/coastal-helipad.webp',
  },
  {
    id: 'concierge-3',
    category: 'Experience',
    title: 'Sunset Boat Tour (2 Hrs)',
    description: 'Private evening boat ride along the coast with light refreshments.',
    price: 35000,
    timeEst: '17:00 – 19:00 PKT',
    image: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'concierge-4',
    category: 'Experience',
    title: 'Evening Bonfire Setup',
    description: 'Private outdoor bonfire setup with warm blankets and herbal tea.',
    price: 8500,
    timeEst: 'Evening Setup',
    image: 'https://images.unsplash.com/photo-1475483768296-6163e08872a1?auto=format&fit=crop&w=800&q=80',
  },
]

/**
 * Robust Architectural Residence Resolver for /my-stay
 * Maps any room identifier (SC-301, HZ-101, LH-101, MR-401, '301', 'Suite SC-301', or MongoDB ObjectId)
 * to its exact single source of truth in RESIDENCES.
 */
function resolveResidence(roomNumber, roomId) {
  if (!roomNumber && !roomId) return RESIDENCES[0]
  const cleanStr = String(roomNumber || '').trim()
  const cleanUpper = cleanStr.toUpperCase()
  const digits = cleanStr.replace(/\D/g, '')

  // 1. Direct match on roomNumber (e.g. 'SC-301', 'HZ-101')
  let found = RESIDENCES.find((r) => r.roomNumber.toUpperCase() === cleanUpper)
  if (found) return found

  // 2. Direct match with 'Suite ' stripped or prepended
  const withoutSuite = cleanUpper.replace(/^SUITE\s*/i, '').trim()
  found = RESIDENCES.find((r) => r.roomNumber.toUpperCase() === withoutSuite)
  if (found) return found

  // 3. Match against location-prefixed variants if only digits provided (e.g. '301' -> SC-301, '101' -> HZ-101)
  if (digits) {
    found = RESIDENCES.find(
      (r) =>
        r.roomNumber.toUpperCase() === `SC-${digits}` ||
        r.roomNumber.toUpperCase() === `HZ-${digits}` ||
        r.roomNumber.toUpperCase() === `LH-${digits}` ||
        r.roomNumber.toUpperCase() === `MR-${digits}` ||
        r.displayNumber === digits ||
        r.roomNumber.replace(/\D/g, '') === digits
    )
    if (found) return found
  }

  // 4. Match against MongoDB room ObjectId if present
  if (roomId) {
    found = RESIDENCES.find((r) => r.id === roomId || r._id === roomId)
    if (found) return found
  }

  return RESIDENCES[0]
}

export default function GuestPortalPage() {
  const [searchParams] = useSearchParams()
  const initialRef = searchParams.get('ref') || ''
  const { currentUser, logout } = useAuth()
  const { requestGuestService, arrivals, rooms, systemSettings } = useHotelData()
  const { toast } = useToast()

  // Navigation & View State
  const [activeTab, setActiveTab] = useState('suite') // 'suite' | 'dining' | 'spa' | 'concierge' | 'folio'
  const [newGuestTab, setNewGuestTab] = useState('stays') // 'stays' | 'orders' | 'account' | 'password'
  const [isInvoiceOpen, setIsInvoiceOpen] = useState(false)

  // Guest Portal Scoped Theme State (Light = Warm Daylight, Dark = Midnight Lounge)
  const [guestTheme, setGuestTheme] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('stayza_guest_portal_theme') || 'light'
    }
    return 'light'
  })

  const handleToggleTheme = (newTheme) => {
    const chosen = newTheme || (guestTheme === 'dark' ? 'light' : 'dark')
    setGuestTheme(chosen)
    if (typeof window !== 'undefined') {
      localStorage.setItem('stayza_guest_portal_theme', chosen)
    }
    toast.success(
      `Lighting switched to ${chosen === 'dark' ? 'Midnight Lounge (Dark)' : 'Warm Daylight (Light)'}`,
      'Portal Theme'
    )
  }

  // Sleek Anchored Profile & Settings Dropdown Tab State
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false)
  const [profileTab, setProfileTab] = useState('account') // 'account' | 'orders' | 'history' | 'theme' | 'password'
  const [pastStays, setPastStays] = useState([])
  const [expandedPastStayRef, setExpandedPastStayRef] = useState(null)
  const profileDropdownRef = useRef(null)

  // Password Management State (Streamlined Direct Update for Authenticated Guest)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showCurrentPass, setShowCurrentPass] = useState(false)
  const [showNewPass, setShowNewPass] = useState(false)
  const [showConfirmPass, setShowConfirmPass] = useState(false)
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false)
  const [orderStatusFilter, setOrderStatusFilter] = useState('ALL') // 'ALL' | 'PENDING' | 'DELIVERED'

  // Close Profile Dropdown on Click Outside or Escape Key
  useEffect(() => {
    if (!isProfileDropdownOpen) return

    const handleClickOutside = (e) => {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(e.target)) {
        if (e.target.closest('[data-profile-trigger]')) return
        setIsProfileDropdownOpen(false)
      }
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsProfileDropdownOpen(false)
    }

    window.addEventListener('mousedown', handleClickOutside)
    window.addEventListener('touchstart', handleClickOutside)
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('mousedown', handleClickOutside)
      window.removeEventListener('touchstart', handleClickOutside)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isProfileDropdownOpen])

  // Handler: Direct Password Update for Logged-In Guest
  const handlePasswordSubmit = async (e) => {
    e.preventDefault()
    if (!currentPassword) {
      toast.error('Please enter your current password.', 'Password Update')
      return
    }
    if (newPassword.length < 6) {
      toast.error('New password must be at least 6 characters.', 'Password Update')
      return
    }
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match.', 'Password Update')
      return
    }

    setIsUpdatingPassword(true)
    try {
      await updatePassword(currentPassword, newPassword)
      toast.success('Your account password has been updated.', 'Password Changed')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setProfileTab('account')
    } catch (err) {
      toast.error(err.message || 'Failed to update password.', 'Update Failed')
    } finally {
      setIsUpdatingPassword(false)
    }
  }

  // Portal Authentication State
  const [bookingCode, setBookingCode] = useState(() => initialRef || currentUser?.activeReservationCode || '')
  const [guestEmailInput, setGuestEmailInput] = useState(() => currentUser?.email || '')
  const [isUnlocked, setIsUnlocked] = useState(false)
  const [isLoadingStay, setIsLoadingStay] = useState(Boolean(initialRef || currentUser?.activeReservationCode))
  const [searchError, setSearchError] = useState('')

  // Active Stay State
  const [currentBooking, setCurrentBooking] = useState(DEMO_BOOKING)

  // Live MongoDB Atlas Stay Sync on Mount
  useEffect(() => {
    let isMounted = true
    const activeRef = initialRef || currentUser?.activeReservationCode
    const userEmail = currentUser?.email

    if (!activeRef && !userEmail) {
      setIsUnlocked(false)
      setIsLoadingStay(false)
      return
    }

    async function loadLiveStay() {
      setIsLoadingStay(true)
      try {
        const query = activeRef && userEmail
          ? { ref: activeRef, email: userEmail }
          : activeRef
          ? { ref: activeRef }
          : { email: userEmail }
        const res = await lookupStay(query)
        if (isMounted && res.success && res.data) {
          const b = res.data
          const rawRoomNumber = b.roomNumber || b.room?.roomNumber || 'SC-301'
          const matchedRes = resolveResidence(rawRoomNumber, b.room?._id)

          setCurrentBooking({
            bookingRef: b.bookingReference,
            status: b.status,
            roomNumber: rawRoomNumber,
            residence: {
              ...matchedRes,
              id: b.room?._id || matchedRes.id,
              roomNumber: rawRoomNumber,
              nightlyRate: b.pricingSnapshot?.nightlyRate || matchedRes.nightlyRate,
              credentials: b.room?.credentials || { wifiNetwork: 'Stayza_Guest', wifiPassword: 'pacific2026' },
              valetBay: b.room?.valetBay || `Bay #${rawRoomNumber.replace(/\D/g, '') || '301'} (Underground Parking)`,
              assignedButler: b.room?.assignedButler || 'Tariq J.',
            },
            guestName: b.guestDetails?.name || currentUser?.name || 'In-House Guest',
            guestEmail: b.guestDetails?.email || userEmail || '',
            guestPhone: b.guestDetails?.phone || '',
            nights: b.numberOfNights || 4,
            checkIn: new Date(b.checkInDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
            checkOut: new Date(b.checkOutDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
            checkInTime: '14:00 PKT',
            checkOutTime: '12:00 PKT',
            guestCount: 2,
            safepayRef: b.safepayRef || 'SPF-892104',
            initialServices: b.incidentals && b.incidentals.length > 0 ? b.incidentals : [],
          })

          setOrderedServices(b.incidentals || [])
          if (b.inStaySettings) {
            setIsDND(Boolean(b.inStaySettings.isDND))
            if (b.inStaySettings.climateMode) setClimateMode(b.inStaySettings.climateMode)
          }
          setIsUnlocked(true)
          setSearchError('')
          fetchGuestStayHistory(b.guestDetails?.email || userEmail)
            .then((h) => { if (isMounted && h?.success && Array.isArray(h.data)) setPastStays(h.data) })
            .catch(() => {})
        } else {
          // Check local confirmed arrivals registry
          const localArrival = (arrivals || []).find(
            (a) =>
              (activeRef && a.bookingRef?.toUpperCase() === activeRef.toUpperCase()) ||
              (userEmail && (a.guestEmail?.toLowerCase() === userEmail.toLowerCase() || a.email?.toLowerCase() === userEmail.toLowerCase()))
          )
          if (localArrival) {
            const rawRoomNumber = localArrival.roomNumber || 'SC-301'
            const matchedRes = resolveResidence(rawRoomNumber)
            setCurrentBooking({
              bookingRef: localArrival.bookingRef,
              roomNumber: rawRoomNumber,
              residence: {
                ...matchedRes,
                roomNumber: rawRoomNumber,
                credentials: { wifiNetwork: 'Stayza_Guest', wifiPassword: 'pacific2026' },
                valetBay: `Bay #${rawRoomNumber.replace(/\D/g, '') || '301'} (Underground Parking)`,
                assignedButler: 'Tariq J.',
              },
              guestName: localArrival.guest || currentUser?.name || 'In-House Guest',
              guestEmail: localArrival.guestEmail || userEmail || '',
              guestPhone: localArrival.phone || '',
              nights: localArrival.nights || 4,
              checkIn: 'Today',
              checkOut: 'In 4 Days',
              checkInTime: '14:00 PKT',
              checkOutTime: '12:00 PKT',
              guestCount: 2,
              safepayRef: localArrival.safepayRef || 'SPF-892104',
              initialServices: [],
            })
            setIsUnlocked(true)
            setSearchError('')
            return
          }

          if (isMounted) {
            setIsUnlocked(false)
            setSearchError('Reservation code not found.')
          }
        }
      } catch (err) {
        // Fallback: Check local confirmed arrivals registry
        const localArrival = (arrivals || []).find(
          (a) =>
            (activeRef && a.bookingRef?.toUpperCase() === activeRef.toUpperCase()) ||
            (userEmail && (a.guestEmail?.toLowerCase() === userEmail.toLowerCase() || a.email?.toLowerCase() === userEmail.toLowerCase()))
        )
        if (localArrival) {
          const rawRoomNumber = localArrival.roomNumber || 'SC-301'
          const matchedRes = resolveResidence(rawRoomNumber)
          setCurrentBooking({
            bookingRef: localArrival.bookingRef,
            roomNumber: rawRoomNumber,
            residence: {
              ...matchedRes,
              roomNumber: rawRoomNumber,
              credentials: { wifiNetwork: 'Stayza_Guest', wifiPassword: 'pacific2026' },
              valetBay: `Bay #${rawRoomNumber.replace(/\D/g, '') || '301'} (Underground Parking)`,
              assignedButler: 'Tariq J.',
            },
            guestName: localArrival.guest || currentUser?.name || 'In-House Guest',
            guestEmail: localArrival.guestEmail || userEmail || '',
            guestPhone: localArrival.phone || '',
            nights: localArrival.nights || 4,
            checkIn: 'Today',
            checkOut: 'In 4 Days',
            checkInTime: '14:00 PKT',
            checkOutTime: '12:00 PKT',
            guestCount: 2,
            safepayRef: localArrival.safepayRef || 'SPF-892104',
            initialServices: [],
          })
          setIsUnlocked(true)
          setSearchError('')
          fetchGuestStayHistory(b.guestDetails?.email || userEmail)
            .then((h) => { if (isMounted && h?.success && Array.isArray(h.data)) setPastStays(h.data) })
            .catch(() => {})
          return
        }

        if (isMounted) {
          setIsUnlocked(false)
          setSearchError('Reservation code not found.')
        }
      } finally {
        if (isMounted) setIsLoadingStay(false)
      }
    }

    loadLiveStay()
    return () => { isMounted = false }
  }, [initialRef, currentUser?.activeReservationCode, currentUser?.email, arrivals])

  const [orderedServices, setOrderedServices] = useState([])
  const [serviceFeedbackNotice, setServiceFeedbackNotice] = useState('')
  const [orderingServiceId, setOrderingServiceId] = useState(null)
  const [isCheckingOut, setIsCheckingOut] = useState(false)
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false)

  // Interactive In-Stay Controls
  const [isDND, setIsDND] = useState(false)
  const [climateMode, setClimateMode] = useState('ocean') // 'ocean' (20°C), 'cedar' (24°C), 'eco' (22°C)
  const [climateTemp, setClimateTemp] = useState(21)
  const [wifiCopied, setWifiCopied] = useState(false)
  const [valetRequested, setValetRequested] = useState(false)
  const [expressCheckoutNotice, setExpressCheckoutNotice] = useState(false)

  // Feedback State
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewComment, setReviewComment] = useState('')
  const [reviewSubmitted, setReviewSubmitted] = useState(false)

  const depositRate = currentBooking.advancePercent || currentBooking.pricingSnapshot?.advancePercent || systemSettings?.depositRate || 30

  // Financial Calculations (only DELIVERED services are billed)
  const financials = useMemo(() => {
    const roomRate = currentBooking.residence?.nightlyRate || 110000
    const roomSubtotal = roomRate * currentBooking.nights
    const deliveredServices = orderedServices.filter((s) => (s.status || 'PENDING').toUpperCase() === 'DELIVERED')
    const servicesTotal = deliveredServices.reduce((sum, item) => sum + (item.price || 0), 0)
    const netSubtotal = roomSubtotal + servicesTotal
    const totalStayAmount = netSubtotal
    const advancePaid = Math.round(((roomSubtotal + currentBooking.initialServices.reduce((s, i) => s + i.price, 0)) * depositRate) / 100)
    const balanceDue = Math.max(0, totalStayAmount - advancePaid)

    return {
      roomSubtotal,
      servicesTotal,
      totalStayAmount,
      advancePaid,
      balanceDue,
    }
  }, [currentBooking, orderedServices, depositRate])

  // Formatted booking payload for Invoice Preview
  const invoiceBookingData = useMemo(() => {
    const deliveredOrders = orderedServices.filter(
      (s) => (s.price || 0) > 0 && (s.status || 'PENDING').toUpperCase() === 'DELIVERED'
    )
    return {
      bookingRef: currentBooking.bookingRef || 'TH-301-9041',
      residence: currentBooking.residence || RESIDENCES[0],
      guestName: currentBooking.guestName,
      guestPhone: currentBooking.guestPhone,
      guestEmail: currentBooking.guestEmail,
      nights: currentBooking.nights,
      safepayRef: currentBooking.safepayRef || 'SPF-892104',
      suiteSubtotal: financials.roomSubtotal,
      selectedAddons: currentBooking.selectedAddons || [],
      diningOrders: deliveredOrders.map((s) => ({ title: s.title, price: s.price })),
      advance: financials.advancePaid,
      status: 'CONFIRMED',
    }
  }, [currentBooking, financials, orderedServices])

  // Lookup Form Submission
  const handleLookupSubmit = async (e) => {
    e.preventDefault()
    setSearchError('')

    const cleanCode = bookingCode.trim().toUpperCase()
    const cleanEmail = (currentUser?.email || guestEmailInput || '').trim().toLowerCase()

    if (!cleanCode || !cleanEmail) {
      setSearchError(
        currentUser
          ? 'Please enter your booking reference code.'
          : 'Please enter both your booking code and email address.'
      )
      return
    }

    try {
      const res = await lookupStay({ ref: cleanCode, email: cleanEmail })
      if (res.success && res.data) {
        const b = res.data
        const rawRoomNumber = b.roomNumber || b.room?.roomNumber || 'SC-301'
        const matchedRes = resolveResidence(rawRoomNumber, b.room?._id)
        setCurrentBooking({
          bookingRef: b.bookingReference,
          status: b.status,
          roomNumber: rawRoomNumber,
          residence: {
            ...matchedRes,
            id: b.room?._id || matchedRes.id,
            roomNumber: rawRoomNumber,
            nightlyRate: b.pricingSnapshot?.nightlyRate || matchedRes.nightlyRate,
            credentials: b.room?.credentials || { wifiNetwork: 'Stayza_Guest', wifiPassword: 'pacific2026' },
            valetBay: b.room?.valetBay || `Bay #${rawRoomNumber.replace(/\D/g, '') || '301'} (Underground Parking)`,
            assignedButler: b.room?.assignedButler || 'Tariq J.',
          },
          guestName: b.guestDetails?.name || 'In-House Guest',
          guestEmail: b.guestDetails?.email || cleanEmail || '',
          guestPhone: b.guestDetails?.phone || '',
          nights: b.numberOfNights || 4,
          checkIn: new Date(b.checkInDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
          checkOut: new Date(b.checkOutDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
          checkInTime: '14:00 PKT',
          checkOutTime: '12:00 PKT',
          guestCount: 2,
          safepayRef: 'SPF-892104',
          initialServices: b.incidentals || [],
        })
        if (b.incidentals && b.incidentals.length > 0) {
          setOrderedServices(b.incidentals)
        }
        setIsUnlocked(true)
        toast.success(`Welcome to ${rawRoomNumber}, ${b.guestDetails?.name || 'Guest'}`, 'SUITE CONNECTED')
        return
      }
    } catch {
      // Fallback: Check local confirmed arrivals registry
    }

    // Check confirmed local arrivals registry (strictly verify both ref AND email match)
    const localArrival = (arrivals || []).find((a) => {
      const matchRef = cleanCode && a.bookingRef?.toUpperCase() === cleanCode
      const matchEmail = cleanEmail && (a.guestEmail?.toLowerCase() === cleanEmail || a.email?.toLowerCase() === cleanEmail)
      return matchRef && matchEmail
    })

    if (localArrival) {
      const rawRoomNumber = localArrival.roomNumber || 'SC-301'
      const matchedRes = resolveResidence(rawRoomNumber)
      setCurrentBooking({
        bookingRef: localArrival.bookingRef,
        roomNumber: rawRoomNumber,
        residence: {
          ...matchedRes,
          roomNumber: rawRoomNumber,
          credentials: { wifiNetwork: 'Stayza_Guest', wifiPassword: 'pacific2026' },
          valetBay: `Bay #${rawRoomNumber.replace(/\D/g, '') || '301'} (Underground Parking)`,
          assignedButler: 'Tariq J.',
        },
        guestName: localArrival.guest || 'In-House Guest',
        guestEmail: localArrival.guestEmail || cleanEmail || '',
        guestPhone: localArrival.phone || '',
        nights: localArrival.nights || 4,
        checkIn: 'Today',
        checkOut: 'In 4 Days',
        checkInTime: '14:00 PKT',
        checkOutTime: '12:00 PKT',
        guestCount: 2,
        safepayRef: localArrival.safepayRef || 'SPF-892104',
        initialServices: [],
      })
      setIsUnlocked(true)
      toast.success(`Welcome to ${rawRoomNumber}`, 'SUITE CONNECTED')
      return
    }

    // Strictly reject any unverified code (zero hardcoded demo fallback)
    setIsUnlocked(false)
    setSearchError('Reservation code not found.')
  }

  const handleLoadDemo = async () => {
    setBookingCode('ST-301-9041')
    setGuestEmailInput('tariq.khan@luxury.pk')
    setSearchError('')
    setIsLoadingStay(true)
    try {
      const res = await lookupStay('ST-301-9041')
      if (res.success && res.data) {
        const b = res.data
        const rawRoomNumber = b.roomNumber || 'SC-301'
        const matchedRes = resolveResidence(rawRoomNumber, b.room?._id)
        setCurrentBooking({
          bookingRef: b.bookingReference,
          status: b.status,
          roomNumber: rawRoomNumber,
          residence: {
            ...matchedRes,
            id: b.room?._id || matchedRes.id,
            credentials: b.room?.credentials || { wifiNetwork: 'Stayza_Guest', wifiPassword: 'pacific2026' },
            valetBay: b.room?.valetBay || 'Bay #301 (Underground Parking)',
            assignedButler: b.room?.assignedButler || 'Tariq J.',
          },
          guestName: b.guestDetails?.name || 'Dr. Tariq Khan',
          guestEmail: b.guestDetails?.email || 'tariq.khan@luxury.pk',
          guestPhone: b.guestDetails?.phone || '+92 300 8219401',
          nights: b.numberOfNights || 4,
          checkIn: new Date(b.checkInDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
          checkOut: new Date(b.checkOutDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
          checkInTime: '14:00 PKT',
          checkOutTime: '12:00 PKT',
          guestCount: 2,
          safepayRef: 'SPF-892104',
          initialServices: b.incidentals || [],
        })
        setOrderedServices(b.incidentals || [])
        setIsUnlocked(true)
        return
      }
    } catch {
      setIsUnlocked(false)
      setSearchError('Unable to find a live reservation right now. Please enter your booking code.')
    } finally {
      setIsLoadingStay(false)
    }
  }

  const liveRoomForStay = (rooms || []).find(
    (r) => r.bookingRef && currentBooking?.bookingRef && r.bookingRef === currentBooking.bookingRef
  )
  const effectiveStayStatus = liveRoomForStay?.bookingStatus || currentBooking?.status
  const isCheckedOut = effectiveStayStatus === 'CHECKED_OUT'
  const isCheckedIn = effectiveStayStatus === 'CHECKED_IN' || effectiveStayStatus === 'CHECKOUT_REQUESTED'

  // Dispatch In-Stay Guest Service
  const handleRequestService = async (service) => {
    if (!isCheckedIn) {
      toast.info('Check-in pending: Room service will unlock after you check in at Front Desk.', 'Check-In Required')
      return
    }
    const sId = service.id || service.title
    if (orderingServiceId) return
    const alreadyOrdered = orderedServices.some((s) => s.id === service.id || s.title === service.title)
    if (alreadyOrdered) {
      setServiceFeedbackNotice(`"${service.title}" is already added to your bill.`)
      setTimeout(() => setServiceFeedbackNotice(''), 3500)
      return
    }

    setOrderingServiceId(sId)

    const newItem = {
      ...service,
      id: service.id || `srv-${Date.now()}`,
      time: 'Just now',
    }

    let savedList = null
    // Dispatches to backend MongoDB Atlas
    try {
      const res = await orderStayService(currentBooking.bookingRef, {
        title: service.title,
        price: service.price,
        category: service.category || 'General',
      })
      if (res?.success && Array.isArray(res.data)) {
        savedList = res.data
      }
    } catch (err) {
      console.warn('[GuestPortal] Incidental save fallback:', err.message)
    } finally {
      setOrderingServiceId(null)
    }

    if (savedList) {
      setOrderedServices(savedList)
    } else {
      setOrderedServices((prev) => [...prev, { ...newItem, status: 'PENDING' }])
    }

    // Dispatches live request to Housekeeping & PMS context
    requestGuestService(
      currentBooking.roomNumber || 'Suite 301',
      currentBooking.guestName,
      service.title,
      service.price,
      service.category
    )

    setServiceFeedbackNotice(`Request sent to front desk: "${service.title}" (will be billed upon delivery).`)
    toast.success(`"${service.title}" sent to Housekeeping`, 'Order Placed')
    setTimeout(() => setServiceFeedbackNotice(''), 4500)
  }

  // Cancel a PENDING service order before delivery
  const handleCancelOrder = async (item) => {
    try {
      const res = await cancelStayService(currentBooking.bookingRef, item.id)
      if (res?.success && Array.isArray(res.data)) {
        setOrderedServices(res.data)
      } else {
        setOrderedServices((prev) => prev.filter((s) => s.id !== item.id))
      }
      toast.info(`"${item.title}" order cancelled.`, 'Order Cancelled')
    } catch (err) {
      toast.error(err.message || 'Could not cancel order.', 'Cancel Failed')
    }
  }

  // Fluid iOS-style Do Not Disturb toggle (Checked-In Guests Only)
  const handleToggleDND = async () => {
    if (!isCheckedIn) {
      toast.info('Privacy / DND controls unlock after Front Desk check-in.', 'Check-In Required')
      return
    }
    const nextDND = !isDND
    setIsDND(nextDND)

    if (navigator?.vibrate) {
      navigator.vibrate(25)
    }

    try {
      await updateStaySettings(currentBooking.bookingRef, { isDND: nextDND })
    } catch (err) {
      console.warn('[GuestPortal] DND fallback:', err.message)
    }

    if (nextDND) {
      toast.info('Do Not Disturb enabled. Housekeeping and calls paused.', 'Privacy Active')
    } else {
      toast.info('Do Not Disturb disabled. Standard service resumed.', 'Privacy Inactive')
    }
  }

  // Interactive Climate Presets & Steppers (Checked-In Guests Only)
  const handleSetClimatePreset = async (mode, temp) => {
    if (!isCheckedIn) {
      toast.info('Room climate controls unlock after Front Desk check-in.', 'Check-In Required')
      return
    }
    setClimateMode(mode)
    setClimateTemp(temp)

    if (navigator?.vibrate) {
      navigator.vibrate(20)
    }

    try {
      await updateStaySettings(currentBooking.bookingRef, { climateMode: mode, climateTemp: temp })
    } catch (err) {
      console.warn('[GuestPortal] Climate preset fallback:', err.message)
    }

    toast.success(`Thermostat set to ${temp}°C (${mode === 'ocean' ? 'Ocean Breeze' : mode === 'cedar' ? 'Cedar Warmth' : 'Quiet Eco'})`, 'Climate Updated')
  }

  const handleStepClimate = async (delta) => {
    const newTemp = Math.min(28, Math.max(18, climateTemp + delta))
    setClimateTemp(newTemp)

    if (navigator?.vibrate) {
      navigator.vibrate(15)
    }

    try {
      await updateStaySettings(currentBooking.bookingRef, { climateTemp: newTemp })
    } catch (err) {
      console.warn('[GuestPortal] Climate step fallback:', err.message)
    }
  }

  // Copy Wi-Fi Credentials with instant visual confirmation (Checked-In Guests Only)
  const handleCopyWifi = () => {
    if (!isCheckedIn) {
      toast.info('Wi-Fi credentials unlock after Front Desk check-in.', 'Check-In Required')
      return
    }
    const wifiPass = currentBooking.credentials?.wifiPassword
    if (!wifiPass) {
      toast.info('Wi-Fi credentials are being provisioned for your suite.', 'Unavailable')
      return
    }
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(wifiPass)
    }
    setWifiCopied(true)
    toast.success('Wi-Fi password copied to clipboard', 'Password Copied')
    setTimeout(() => setWifiCopied(false), 2500)
  }

  // Valet Vehicle Retrieval (Checked-In Guests Only)
  const handleRequestValet = () => {
    if (!isCheckedIn) {
      toast.info('Valet service unlocks after Front Desk check-in.', 'Check-In Required')
      return
    }
    if (valetRequested) return
    setValetRequested(true)
    requestGuestService(
      currentBooking.roomNumber || 'Suite 301',
      currentBooking.guestName,
      'Valet Vehicle Retrieval Request (Bay #301)',
      0,
      'Valet'
    )
    toast.success('Valet is on the way to bring your car from Bay #301.', 'Vehicle Requested')
    setTimeout(() => setValetRequested(false), 8000)
  }

  // Express Checkout Request (Checked-In Guests Only, Single Request Guard)
  const handleRequestCheckout = async () => {
    if (!isCheckedIn) {
      toast.info('Checkout is only available after you check in at Front Desk.', 'Check-In Required')
      return
    }
    if (isCheckingOut || expressCheckoutNotice || currentBooking.status === 'CHECKOUT_REQUESTED') return
    setIsCheckingOut(true)
    try {
      await requestStayCheckout(currentBooking.bookingRef)
      setExpressCheckoutNotice(true)
      toast.success('Checkout request sent to Front Desk.', 'Checkout Requested')
    } catch (err) {
      toast.error(err.message || 'Could not send checkout request.', 'Checkout Request')
    } finally {
      setIsCheckingOut(false)
    }
  }

  return (
    <div
      data-guest-theme={guestTheme}
      className={`font-sans-clean antialiased flex flex-col justify-between transition-colors duration-300 ${
        !isUnlocked && !currentUser ? 'h-[100dvh] overflow-hidden' : 'min-h-[100dvh] overflow-x-hidden'
      } ${
        guestTheme === 'dark'
          ? 'stayza-guest-dark bg-[#0B1120] text-slate-100 selection:bg-emerald-900 selection:text-emerald-100'
          : 'bg-[#FAF8F5] text-slate-900 selection:bg-emerald-100 selection:text-emerald-950'
      }`}
    >
      {/* ============================================================== */}
      {/* 1. TOP ESSENTIAL APP DOCK (ZERO CLUTTER, 44PX TARGETS)        */}
      {/* ============================================================== */}
      <header
        className={`shrink-0 backdrop-blur-md border-b z-40 transition-colors duration-300 relative ${
          guestTheme === 'dark'
            ? 'bg-[#0B1120]/95 border-slate-800/80 text-slate-100'
            : 'bg-[#FAF8F5]/95 border-slate-200/80 text-slate-900'
        }`}
      >
        {/* Mobile Header (<768px) */}
        {/* Mobile Header (<768px): Option B Single-Row Luxury Bar */}
        <div className="md:hidden">
          <div className={`px-4 py-2 flex items-center justify-between border-b ${
            guestTheme === 'dark' ? 'border-slate-800/60 bg-[#0F172A]/90' : 'border-slate-200/50 bg-[#FAF8F5]/90'
          } backdrop-blur-md`}>
            {/* Left: Return & Brand */}
            <div className="flex items-center gap-2">
              <Link
                to="/"
                className={`w-8 h-8 flex items-center justify-center transition-colors font-mono text-sm ${
                  guestTheme === 'dark' ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-950'
                }`}
                title="Return to Overview"
              >
                &larr;
              </Link>
              <BrandLogo variant="wordmark" theme={guestTheme === 'dark' ? 'light' : 'dark'} size="sm" />
            </div>

            {/* Right: Combined Suite & Bill Pill (Active Stay) or Book Suite CTA (Checked Out) + Guest Profile */}
            <div className="flex items-center gap-2">
              {isUnlocked && isCheckedOut ? (
                <Link
                  to="/rooms"
                  className="touch-target px-3 py-1 rounded-full font-mono text-[10px] font-bold uppercase tracking-wider bg-slate-900 text-[#FFF0CA] shadow-2xs"
                >
                  Book Suite &rarr;
                </Link>
              ) : isUnlocked && (
                <button
                  type="button"
                  onClick={() => setActiveTab('folio')}
                  className={`touch-target px-2.5 py-1 rounded-full font-mono text-[10px] font-bold shadow-2xs flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all border ${
                    guestTheme === 'dark'
                      ? 'bg-slate-900 border-slate-700 text-slate-200'
                      : 'bg-white border-slate-200 text-slate-800'
                  }`}
                  title="View Folio & Room Bill"
                >
                  <span>{currentBooking.roomNumber || 'Suite 301'}</span>
                  <span className={guestTheme === 'dark' ? 'text-slate-600' : 'text-slate-300'}>|</span>
                  <span className="text-emerald-700 dark:text-emerald-400 font-extrabold">
                    PKR {Math.round(financials.totalStayAmount / 1000)}k
                  </span>
                </button>
              )}

              {/* Guest Profile Trigger */}
              {currentUser ? (
                <button
                  type="button"
                  data-profile-trigger="mobile"
                  onClick={() => setIsProfileDropdownOpen((prev) => !prev)}
                  className={`flex items-center gap-1 py-1 px-1.5 rounded-full transition-all cursor-pointer shadow-2xs active:scale-95 border ${
                    isProfileDropdownOpen
                      ? 'border-emerald-600 ring-2 ring-emerald-500/20'
                      : guestTheme === 'dark'
                      ? 'bg-slate-900 border-slate-700 text-slate-200'
                      : 'bg-white border-slate-200 text-slate-800'
                  }`}
                  title="View Guest Profile & Settings"
                  aria-expanded={isProfileDropdownOpen}
                >
                  <span className="w-6 h-6 rounded-full bg-emerald-800 text-white font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                    {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : 'G'}
                  </span>
                  <span
                    className={`text-[9px] transition-transform duration-200 ${
                      isProfileDropdownOpen ? 'rotate-180 text-emerald-600' : 'text-slate-400'
                    }`}
                  >
                    ▼
                  </span>
                </button>
              ) : (
                <Link
                  to="/login?redirect=/my-stay"
                  className="font-mono text-xs font-bold text-emerald-900 underline uppercase tracking-wider py-1 px-2"
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Desktop Header (>=768px) */}
        <div className="hidden md:flex max-w-7xl mx-auto px-4 sm:px-8 py-2 sm:py-2.5 items-center justify-between gap-3">
          {/* Left: Return & Brand */}
          <div className="flex items-center gap-3 sm:gap-4">
            <Link
              to="/"
              className={`touch-target text-xs font-mono tracking-wider uppercase transition-colors ${
                guestTheme === 'dark' ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-950'
              }`}
              title="Return to Overview"
            >
              <span>&larr;</span>
              <span className="hidden md:inline ml-1">Overview</span>
            </Link>

            <div className={`h-4 w-[1px] hidden sm:block ${guestTheme === 'dark' ? 'bg-slate-800' : 'bg-slate-200'}`} />

            <BrandLogo variant="wordmark" theme={guestTheme === 'dark' ? 'light' : 'dark'} size="sm" />
          </div>

          {/* Center: Suite Identifier (Zero Huge Banner) */}
          {isUnlocked && (
            <div className="flex items-center gap-2">
              <div className="flex items-baseline gap-1.5 font-mono text-xs sm:text-sm">
                <span className={`font-bold uppercase tracking-wider ${guestTheme === 'dark' ? 'text-slate-100' : 'text-slate-900'}`}>
                  {currentBooking.roomNumber || 'Suite 301'}
                </span>
                <span className={`hidden sm:inline text-xs tracking-wide ${guestTheme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                  &bull; {isCheckedOut ? 'Checked Out' : isCheckedIn ? 'Checked In' : 'Check-In Pending'}
                </span>
              </div>
            </div>
          )}

          {/* Right: Quick DND, Folio Pill (Active Stay) or Book Suite Link (Checked Out) & Guest Profile */}
          <div className="flex items-center gap-2 sm:gap-3">
            {isUnlocked && isCheckedOut ? (
              <Link
                to="/rooms"
                className="touch-target px-3.5 py-1.5 bg-slate-900 text-[#FFF0CA] font-mono text-xs font-bold uppercase tracking-wider rounded-[2px] hover:bg-slate-800 transition-all shadow-xs"
              >
                Book a Suite &rarr;
              </Link>
            ) : isUnlocked && (
              <>
                {/* Apple-Style Fluid DND Spring Switch */}
                <div className="flex items-center gap-2">
                  <span className="hidden md:inline font-mono text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
                    {isDND ? 'Privacy On' : 'Privacy Off'}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isDND}
                    aria-label="Toggle Do Not Disturb privacy"
                    onClick={handleToggleDND}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer focus:outline-none"
                  >
                    <div
                      className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors duration-300 ease-in-out p-0.5 ${
                        isDND ? 'bg-rose-600' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition-transform duration-300 ease-in-out ${
                          isDND ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </div>
                  </button>
                </div>

                {/* Quick Folio Link */}
                <button
                  type="button"
                  onClick={() => setActiveTab('folio')}
                  className="touch-target px-3.5 py-1.5 bg-slate-900 text-[#FFF0CA] font-mono text-xs font-bold uppercase tracking-wider rounded-[2px] hover:bg-slate-800 transition-all cursor-pointer active:scale-95 shadow-xs"
                >
                  <span className="hidden sm:inline">Bill: </span>
                  <span>PKR {Math.round(financials.totalStayAmount / 1000)}k &rarr;</span>
                </button>
              </>
            )}

            {currentUser ? (
              <button
                type="button"
                data-profile-trigger="desktop"
                onClick={() => setIsProfileDropdownOpen((prev) => !prev)}
                className={`flex items-center gap-2 py-1.5 px-3 rounded-full transition-all cursor-pointer shadow-2xs active:scale-95 border ${
                  isProfileDropdownOpen
                    ? 'border-emerald-600 ring-2 ring-emerald-500/20'
                    : guestTheme === 'dark'
                    ? 'bg-slate-900 border-slate-700 hover:border-slate-500 text-slate-200'
                    : 'bg-white border-slate-200 hover:border-slate-400 text-slate-800'
                }`}
                title="Guest Profile & Account Settings"
                aria-expanded={isProfileDropdownOpen}
              >
                <span className="w-5 h-5 rounded-full bg-emerald-800 text-white font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                  {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : 'G'}
                </span>
                <span className="font-mono text-xs font-semibold max-w-[160px] sm:max-w-[220px] truncate">
                  {currentUser.name || 'Guest Profile'}
                </span>
                <span
                  className={`text-[9px] transition-transform duration-200 ${
                    isProfileDropdownOpen ? 'rotate-180 text-emerald-600' : 'text-slate-400'
                  }`}
                >
                  ▼
                </span>
              </button>
            ) : (
              <Link
                to="/login?redirect=/my-stay"
                className="touch-target text-xs font-mono text-emerald-900 font-bold uppercase tracking-widest underline px-2"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>

        {/* 5 HORIZONTAL SEGMENTED EXPERIENCE TABS (HIDDEN WHEN CHECKED OUT) */}
        {isUnlocked && !isCheckedOut && (
          <div className={`border-t transition-colors duration-300 ${
            guestTheme === 'dark' ? 'border-slate-800/60 bg-[#0B1120]' : 'border-slate-200/60 bg-[#FAF8F5]'
          }`}>
            <nav
              aria-label="Guest Operations Navigation"
              className="max-w-7xl mx-auto px-4 sm:px-8 py-2.5 flex items-center justify-start lg:justify-center gap-2 sm:gap-3 overflow-x-auto scrollbar-none"
            >
              {[
                { id: 'suite', label: 'My Suite', Icon: KeyIcon },
                { id: 'dining', label: 'In-Suite Dining', Icon: DiningIcon },
                { id: 'spa', label: 'Cedar Spa & Linens', Icon: SpaIcon },
                { id: 'concierge', label: 'Butler & Services', Icon: ButlerIcon },
                { id: 'folio', label: 'Room Bill & Checkout', Icon: FolioIcon },
              ].map((tab) => {
                const isActive = activeTab === tab.id
                const TabIcon = tab.Icon
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab.id)
                      if (navigator?.vibrate) navigator.vibrate(15)
                    }}
                    className={`touch-target px-4 sm:px-5 py-2.5 rounded-full font-mono text-xs sm:text-[13px] font-semibold uppercase tracking-wider transition-all cursor-pointer shrink-0 flex items-center gap-2 active:scale-95 ${
                      isActive
                        ? guestTheme === 'dark'
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'bg-slate-900 text-[#FFF0CA] shadow-sm'
                        : guestTheme === 'dark'
                        ? 'bg-slate-900/80 hover:bg-slate-900 text-slate-300 hover:text-white border border-slate-800'
                        : 'bg-white/80 hover:bg-white text-slate-600 hover:text-slate-900 border border-slate-200/80'
                    }`}
                  >
                    <TabIcon className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </button>
                )
              })}
            </nav>
          </div>
        )}

        {/* Sleek Anchored Profile & Settings Dropdown Tab */}
        {isProfileDropdownOpen && (
          <>
            {/* Mobile Backdrop Overlay for Instant Tap-Outside Dismissal */}
            <div
              className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-2xs md:hidden"
              onClick={() => setIsProfileDropdownOpen(false)}
              aria-hidden="true"
            />

            {/* Dropdown Container */}
            <div
              ref={profileDropdownRef}
              role="dialog"
              aria-modal="false"
              aria-label="Guest Profile and Settings"
              className={`fixed top-[56px] left-3 right-3 md:fixed md:top-[64px] md:left-auto md:right-8 md:w-[430px] max-h-[85vh] overflow-y-auto overscroll-contain z-50 rounded-2xl shadow-2xl border transition-all duration-200 p-4 sm:p-5 space-y-4 animate-in fade-in slide-in-from-top-2 ${
                guestTheme === 'dark'
                  ? 'bg-[#0F172A] border-slate-800 text-slate-100 shadow-slate-950/90'
                  : 'bg-white border-slate-200/90 text-slate-900 shadow-2xl'
              }`}
            >
              {/* Dropdown Header */}
              <div className="flex items-center justify-between border-b pb-3 border-slate-200/60 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-emerald-900 text-white font-mono text-sm font-bold flex items-center justify-center shadow-xs">
                    {(currentUser?.name || currentBooking.guestName || 'G').charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-syne font-bold text-sm sm:text-base leading-tight">
                      {currentUser?.name || currentBooking.guestName || 'Guest Profile'}
                    </h3>
                    <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 uppercase tracking-widest font-semibold flex items-center gap-1">
                      Verified Stayza Guest
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsProfileDropdownOpen(false)}
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-mono cursor-pointer transition-colors ${
                    guestTheme === 'dark'
                      ? 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                  }`}
                  aria-label="Close profile dropdown"
                >
                  ✕
                </button>
              </div>

              {/* 5 Internal Segmented Control Tabs (Single Line) */}
              <div
                role="tablist"
                className={`flex items-center gap-0.5 p-1 rounded-xl font-mono text-[10px] sm:text-[11px] font-semibold ${
                  guestTheme === 'dark' ? 'bg-slate-900/90 border border-slate-800' : 'bg-slate-100'
                }`}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={profileTab === 'account'}
                  onClick={() => setProfileTab('account')}
                  className={`flex-1 py-1.5 sm:py-2 px-1 text-center rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                    profileTab === 'account'
                      ? guestTheme === 'dark'
                        ? 'bg-slate-800 text-white shadow-xs'
                        : 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Account
                </button>
                {!isCheckedOut && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={profileTab === 'orders'}
                    onClick={() => setProfileTab('orders')}
                    className={`flex-1 py-1.5 sm:py-2 px-1 text-center rounded-lg transition-all cursor-pointer whitespace-nowrap flex items-center justify-center gap-1 ${
                      profileTab === 'orders'
                        ? guestTheme === 'dark'
                          ? 'bg-slate-800 text-white shadow-xs'
                          : 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <span>Orders</span>
                    {orderedServices?.length > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full text-[9px] bg-slate-900 text-[#FAF8F5] font-bold">
                        {orderedServices.length}
                      </span>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  role="tab"
                  aria-selected={profileTab === 'history'}
                  onClick={() => setProfileTab('history')}
                  className={`flex-1 py-1.5 sm:py-2 px-1 text-center rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                    profileTab === 'history'
                      ? guestTheme === 'dark'
                        ? 'bg-slate-800 text-white shadow-xs'
                        : 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Stays
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={profileTab === 'theme'}
                  onClick={() => setProfileTab('theme')}
                  className={`flex-1 py-1.5 sm:py-2 px-1 text-center rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                    profileTab === 'theme'
                      ? guestTheme === 'dark'
                        ? 'bg-slate-800 text-white shadow-xs'
                        : 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Theme
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={profileTab === 'password'}
                  onClick={() => setProfileTab('password')}
                  className={`flex-1 py-1.5 sm:py-2 px-1 text-center rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                    profileTab === 'password'
                      ? guestTheme === 'dark'
                        ? 'bg-slate-800 text-white shadow-xs'
                        : 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Password
                </button>
              </div>

              {/* TAB: PAST STAYS HISTORY */}
              {profileTab === 'history' && (
                <div className="space-y-2.5 font-mono text-xs max-h-72 overflow-y-auto pr-1 animate-in fade-in duration-150">
                  {pastStays.length === 0 ? (
                    <div className="p-4 text-center text-slate-400 border border-dashed border-slate-200 rounded-xl">
                      No completed past stays found yet.
                    </div>
                  ) : (
                    pastStays.map((stay, idx) => {
                      const isExpanded = expandedPastStayRef ? expandedPastStayRef === stay.bookingRef : idx === 0
                      const extrasSum = (stay.incidentals || []).reduce(
                        (s, item) => s + Number(item.price ?? item.amount ?? 0),
                        0
                      )
                      return (
                        <div
                          key={stay.bookingRef}
                          className={`rounded-xl border overflow-hidden transition-colors ${
                            guestTheme === 'dark' ? 'bg-slate-900/60 border-slate-800' : 'bg-white border-slate-200/90'
                          }`}
                        >
                          {/* Clickable Summary Header */}
                          <button
                            type="button"
                            onClick={() => setExpandedPastStayRef(isExpanded ? '__none__' : stay.bookingRef)}
                            className={`w-full text-left p-3 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                              guestTheme === 'dark' ? 'hover:bg-slate-800/50' : 'hover:bg-slate-50'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <strong className={guestTheme === 'dark' ? 'text-white' : 'text-slate-900'}>
                                  {stay.roomNumber} &bull; {stay.suiteName}
                                </strong>
                                <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold uppercase">
                                  Completed
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-400 mt-0.5">
                                {stay.city || 'Stayza'} &bull;{' '}
                                {new Date(stay.checkInDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })} &rarr;{' '}
                                {new Date(stay.checkOutDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })} ({stay.numberOfNights || 1}N)
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <strong className="text-emerald-700 block text-[11px]">
                                PKR {(stay.totalAmount || 0).toLocaleString()}
                              </strong>
                              <span className="text-[9px] text-slate-400 uppercase tracking-wider">
                                {isExpanded ? 'Hide ▴' : 'Details ▾'}
                              </span>
                            </div>
                          </button>

                          {/* Expanded Details & Ordered Services Table */}
                          {isExpanded && (
                            <div className={`border-t p-3 space-y-3 ${guestTheme === 'dark' ? 'border-slate-800 bg-slate-950/40' : 'border-slate-200/80 bg-slate-50/50'}`}>
                              {/* Structured Stay Metadata Grid */}
                              <div className={`grid grid-cols-2 divide-x border rounded-lg overflow-hidden text-[10px] ${
                                guestTheme === 'dark' ? 'border-slate-800 divide-slate-800 bg-slate-900/50' : 'border-slate-200 divide-slate-200 bg-white'
                              }`}>
                                <div className="p-2">
                                  <span className="text-slate-400 block uppercase">Booking Ref</span>
                                  <strong className={guestTheme === 'dark' ? 'text-slate-200' : 'text-slate-800'}>{stay.bookingRef}</strong>
                                </div>
                                <div className="p-2">
                                  <span className="text-slate-400 block uppercase">Suite Tier</span>
                                  <strong className="text-slate-600 dark:text-slate-300 truncate block">{stay.tier || 'Luxury Suite'}</strong>
                                </div>
                              </div>

                              {/* Ordered Services Table */}
                              {stay.incidentals?.length > 0 ? (
                                <div className={`border rounded-lg overflow-hidden ${guestTheme === 'dark' ? 'border-slate-800' : 'border-slate-200 bg-white'}`}>
                                  <table className="w-full text-left text-[10px] font-mono">
                                    <thead className={guestTheme === 'dark' ? 'bg-slate-900 text-slate-400 border-b border-slate-800' : 'bg-slate-100/80 text-slate-500 border-b border-slate-200'}>
                                      <tr>
                                        <th className="py-1.5 px-2.5 uppercase">Ordered Service</th>
                                        <th className="py-1.5 px-2 uppercase">Type</th>
                                        <th className="py-1.5 px-2.5 text-right uppercase">Amount</th>
                                      </tr>
                                    </thead>
                                    <tbody className={guestTheme === 'dark' ? 'divide-y divide-slate-800' : 'divide-y divide-slate-100'}>
                                      {stay.incidentals.map((inc, sIdx) => (
                                        <tr key={sIdx}>
                                          <td className={`py-1.5 px-2.5 font-semibold ${guestTheme === 'dark' ? 'text-slate-200' : 'text-slate-800'}`}>
                                            {inc.title}
                                          </td>
                                          <td className="py-1.5 px-2 text-slate-400 uppercase text-[9px]">
                                            {inc.category || 'Service'}
                                          </td>
                                          <td className={`py-1.5 px-2.5 text-right font-semibold ${guestTheme === 'dark' ? 'text-slate-200' : 'text-slate-900'}`}>
                                            PKR {Number(inc.price ?? inc.amount ?? 0).toLocaleString()}
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                    <tfoot className={guestTheme === 'dark' ? 'bg-slate-900/70 border-t border-slate-800' : 'bg-slate-50 border-t border-slate-200'}>
                                      <tr>
                                        <td colSpan="2" className="py-1.5 px-2.5 text-[9px] uppercase font-bold text-slate-500">
                                          Total Services ({stay.incidentals.length})
                                        </td>
                                        <td className="py-1.5 px-2.5 text-right font-bold text-emerald-700">
                                          PKR {extrasSum.toLocaleString()}
                                        </td>
                                      </tr>
                                    </tfoot>
                                  </table>
                                </div>
                              ) : (
                                <div className="text-[10px] text-slate-400 italic px-1">
                                  No extra services ordered during this stay.
                                </div>
                              )}

                            </div>
                          )}
                        </div>
                      )
                    })
                  )}
                </div>
              )}

              {profileTab === 'account' && (
                <div className="space-y-3 font-mono text-xs animate-in fade-in duration-150">
                  <div className={`p-3 rounded-xl space-y-2 border ${
                    guestTheme === 'dark' ? 'bg-slate-900/60 border-slate-800' : 'bg-slate-50 border-slate-200/80'
                  }`}>
                    <div className="flex items-center justify-between border-b pb-1.5 border-slate-200/50 dark:border-slate-800">
                      <span className="text-slate-400 text-[10px] uppercase">EMAIL ADDRESS</span>
                      <span className="font-bold text-right truncate max-w-[200px]">
                        {currentUser?.email || currentBooking.guestEmail || 'guest@stayza.com'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between border-b pb-1.5 border-slate-200/50 dark:border-slate-800">
                      <span className="text-slate-400 text-[10px] uppercase">PHONE NUMBER</span>
                      <span className="font-bold text-right">
                        {currentUser?.phone || currentBooking.guestPhone || '+92 300 1234567'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 text-[10px] uppercase">
                        {isCheckedOut ? 'STAY STATUS' : 'RESERVATION REF'}
                      </span>
                      <span className={`font-bold text-right ${isCheckedOut ? 'text-slate-500' : 'text-emerald-600 dark:text-emerald-400'}`}>
                        {isCheckedOut ? 'Checked Out (No Active Stay)' : currentBooking.bookingRef || 'TH-301-4575'}
                      </span>
                    </div>
                  </div>

                  {/* In-Residence Information (Active Stay Only) */}
                  {!isCheckedOut ? (
                    <>
                      <div className={`p-3 rounded-xl space-y-1.5 border ${
                        guestTheme === 'dark' ? 'bg-amber-950/20 border-amber-900/40 text-amber-200' : 'bg-amber-50/60 border-amber-200/80'
                      }`}>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-400 font-semibold">ASSIGNED SUITE</span>
                          <span className="font-bold">
                            {currentBooking.roomNumber || 'Suite 301'} &bull; {currentBooking.residence?.name || 'The Horizon Penthouse'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] gap-2">
                          <span className="text-slate-400 font-semibold shrink-0">STAY DURATION</span>
                          <span className="text-right">
                            {currentBooking.checkIn} – {currentBooking.checkOut} ({currentBooking.nights} Nights)
                          </span>
                        </div>
                      </div>

                      {/* Orders & Requests Quick Access */}
                      <div
                        onClick={() => setProfileTab('orders')}
                        className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all active:scale-[0.99] ${
                          guestTheme === 'dark'
                            ? 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                            : 'bg-slate-50 border-slate-200/80 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
                            Orders &amp; Requests
                          </span>
                      <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-bold">
                        {orderedServices?.length || 0} active
                      </span>
                    </div>
                    <span className="text-xs font-mono text-slate-400">&rarr;</span>
                  </div>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setProfileTab('history')}
                      className={`w-full p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                        guestTheme === 'dark'
                          ? 'bg-slate-900/60 border-slate-800 hover:border-slate-700 text-slate-200'
                          : 'bg-slate-50 border-slate-200/80 hover:border-slate-300 text-slate-800'
                      }`}
                    >
                      <span className="text-[10px] uppercase font-bold tracking-wider">
                        View Past Stays &amp; Receipts
                      </span>
                      <span className="text-xs font-mono text-slate-400">&rarr;</span>
                    </button>
                  )}

                  {/* Actions */}
                  <div className="space-y-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsProfileDropdownOpen(false)
                        setIsInvoiceOpen(true)
                      }}
                      className="touch-target w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-[#FFF0CA] font-mono text-xs uppercase font-bold tracking-wider rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs active:scale-[0.98]"
                    >
                      <FolioIcon className="w-4 h-4" />
                      <span>Preview &amp; Download PDF Invoice</span>
                    </button>

                    {currentUser ? (
                      <button
                        type="button"
                        onClick={() => {
                          setIsProfileDropdownOpen(false)
                          logout()
                        }}
                        className={`touch-target w-full py-2 px-4 font-mono text-xs uppercase font-semibold tracking-wider rounded-xl transition-colors cursor-pointer border ${
                          guestTheme === 'dark'
                            ? 'bg-slate-900 hover:bg-rose-950/40 border-slate-800 text-slate-300 hover:text-rose-300'
                            : 'bg-slate-100 hover:bg-rose-50 border-slate-200 text-slate-600 hover:text-rose-700'
                        }`}
                      >
                        Sign Out of Account
                      </button>
                    ) : (
                      <Link
                        to="/login?redirect=/my-stay"
                        onClick={() => setIsProfileDropdownOpen(false)}
                        className="touch-target w-full py-2 px-4 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 font-mono text-xs uppercase font-bold tracking-wider rounded-xl transition-colors text-center block"
                      >
                        Sign In with Existing Account
                      </Link>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: IN-STAY ORDERS & REQUESTS */}
              {profileTab === 'orders' && (
                <div className="space-y-3 font-mono text-xs animate-in fade-in duration-150">
                  <div className="flex items-center justify-between pb-1 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
                      Orders &amp; Requests ({orderedServices?.length || 0})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setIsProfileDropdownOpen(false)
                        setActiveTab('folio')
                      }}
                      className="text-[11px] text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                    >
                      View Room Bill &rarr;
                    </button>
                  </div>

                  {orderedServices?.length > 0 && (
                    <div className="flex items-center gap-1.5">
                      {[
                        { id: 'ALL', label: 'All' },
                        { id: 'PENDING', label: 'Pending' },
                        { id: 'DELIVERED', label: 'Delivered' },
                      ].map((f) => {
                        const active = orderStatusFilter === f.id
                        return (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setOrderStatusFilter(f.id)}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-colors border ${
                              active
                                ? 'bg-slate-900 text-[#FFF0CA] border-slate-900'
                                : guestTheme === 'dark'
                                ? 'bg-slate-900/60 text-slate-300 border-slate-800 hover:border-slate-700'
                                : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                            }`}
                          >
                            {f.label}
                          </button>
                        )
                      })}
                    </div>
                  )}

                  {(!orderedServices || orderedServices.length === 0) ? (
                    <div className={`p-6 rounded-xl text-center space-y-2 border ${
                      guestTheme === 'dark' ? 'bg-slate-900/60 border-slate-800' : 'bg-slate-50 border-slate-200/80'
                    }`}>
                      <p className="text-slate-500 text-xs">No active orders or requests yet.</p>
                      <p className="text-[11px] text-slate-400">
                        Order in-suite dining or request spa &amp; butler services from the portal.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                      {orderedServices
                        .filter((item) => {
                          if (orderStatusFilter === 'ALL') return true
                          const st = (item.status || 'PENDING').toUpperCase()
                          return st === orderStatusFilter
                        })
                        .map((item, idx) => {
                        const isDark = guestTheme === 'dark'
                        const isDelivered = (item.status || 'PENDING').toUpperCase() === 'DELIVERED'
                        return (
                          <div
                            key={item.id || idx}
                            className={`p-3 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
                              isDark
                                ? 'bg-slate-900/90 border-slate-800'
                                : 'bg-slate-50/80 border-slate-200/90 shadow-2xs'
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className={`text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md ${
                                  isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-200/80 text-slate-700'
                                }`}>
                                  {item.category || 'Service'}
                                </span>
                                <span className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                  {item.time || 'In Stay'}
                                </span>
                              </div>
                              <span className={`text-xs font-bold block truncate mt-1 ${isDark ? 'text-white' : 'text-slate-950'}`}>
                                {item.title}
                              </span>
                            </div>
                            <div className="text-right shrink-0">
                              <span className={`font-mono text-xs font-extrabold block ${isDark ? 'text-white' : 'text-slate-950'}`}>
                                {item.price === 0 ? 'Complimentary' : `PKR ${Number(item.price).toLocaleString()}`}
                              </span>
                              <div className="flex items-center justify-end gap-2 mt-0.5">
                                <span className={`text-[10px] font-bold uppercase tracking-wide flex items-center gap-1 ${
                                  isDelivered ? 'text-emerald-700' : 'text-amber-600'
                                }`}>
                                  <span>{isDelivered ? 'Delivered' : 'Pending'}</span>
                                  <span>{isDelivered ? '✓' : '•'}</span>
                                </span>
                                {!isDelivered && (
                                  <button
                                    type="button"
                                    onClick={() => handleCancelOrder(item)}
                                    className="text-[10px] font-mono font-bold uppercase text-rose-600 hover:text-rose-800 underline cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: PORTAL THEME TOGGLE (SCOPED STRICTLY TO GUEST OS) */}
              {profileTab === 'theme' && (
                <div className="space-y-3 font-mono text-xs animate-in fade-in duration-150">
                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    {/* Warm Daylight Swatch */}
                    <button
                      type="button"
                      onClick={() => handleToggleTheme('light')}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between space-y-3 touch-target ${
                        guestTheme === 'light'
                          ? 'border-emerald-600 bg-amber-50/50 shadow-xs ring-2 ring-emerald-500/20'
                          : guestTheme === 'dark'
                          ? 'border-slate-800 bg-slate-900/60 hover:border-slate-700 text-slate-300'
                          : 'border-slate-200 bg-slate-50 hover:border-slate-300 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <svg className="w-4 h-4 text-amber-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <circle cx="12" cy="12" r="4" />
                          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                        </svg>
                        {guestTheme === 'light' ? (
                          <span className="text-[10px] bg-slate-900 text-[#FAF8F5] font-bold px-2 py-0.5 rounded-full uppercase">
                            Active
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-400 uppercase">Select</span>
                        )}
                      </div>
                      <div>
                        <div className={`font-bold text-xs ${guestTheme === 'dark' ? 'text-slate-100' : 'text-slate-900'}`}>
                          Warm Daylight
                        </div>
                        <div className={`text-[10px] mt-0.5 ${guestTheme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                          Classic Stayza alabaster linen
                        </div>
                      </div>
                    </button>

                    {/* Midnight Lounge Swatch */}
                    <button
                      type="button"
                      onClick={() => handleToggleTheme('dark')}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between space-y-3 touch-target ${
                        guestTheme === 'dark'
                          ? 'border-emerald-500 bg-emerald-950/30 shadow-xs ring-2 ring-emerald-500/20'
                          : 'border-slate-200 bg-slate-50 hover:border-slate-300 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <svg className="w-4 h-4 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
                        </svg>
                        {guestTheme === 'dark' ? (
                          <span className="text-[10px] bg-slate-900 text-[#FAF8F5] font-bold px-2 py-0.5 rounded-full uppercase">
                            Active
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-400 uppercase">Select</span>
                        )}
                      </div>
                      <div>
                        <div className={`font-bold text-xs ${guestTheme === 'dark' ? 'text-slate-100' : 'text-slate-900'}`}>
                          Midnight Lounge
                        </div>
                        <div className={`text-[10px] mt-0.5 ${guestTheme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                          Deep obsidian ambient night
                        </div>
                      </div>
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 3: PASSWORD & SECURITY (DIRECT SECURE UPDATE FOR AUTHENTICATED GUEST) */}
              {profileTab === 'password' && (
                <form onSubmit={handlePasswordSubmit} className="space-y-3 font-mono text-xs animate-in fade-in duration-150">
                  <div className={`p-2.5 rounded-xl border text-[11px] ${
                    guestTheme === 'dark' ? 'bg-slate-900/60 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}>
                    <span className="font-bold">Set New Password</span>
                    <p className={`text-[10px] mt-0.5 ${guestTheme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                      Update your account password directly. Minimum 6 characters required.
                    </p>
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">
                      Current Password
                    </label>
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Enter current password"
                      required
                      className={`w-full px-3 py-2 text-xs rounded-xl border focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono ${
                        guestTheme === 'dark'
                          ? 'bg-slate-900 border-slate-700 text-white placeholder:text-slate-600'
                          : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400'
                      }`}
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">
                      New Password (Min 6 Characters)
                    </label>
                    <div className="relative">
                      <input
                        type={showNewPass ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Enter new password"
                        required
                        minLength={6}
                        className={`w-full px-3 py-2 pr-10 text-xs rounded-xl border focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono ${
                          guestTheme === 'dark'
                            ? 'bg-slate-900 border-slate-800 text-white placeholder-slate-500'
                            : 'bg-white border-slate-200 text-slate-900 placeholder-slate-400'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPass(!showNewPass)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-[10px] font-bold cursor-pointer"
                      >
                        {showNewPass ? 'HIDE' : 'SHOW'}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">
                      Confirm New Password
                    </label>
                    <div className="relative">
                      <input
                        type={showConfirmPass ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Confirm new password"
                        required
                        className={`w-full px-3 py-2 pr-10 text-xs rounded-xl border focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono ${
                          guestTheme === 'dark'
                            ? 'bg-slate-900 border-slate-800 text-white placeholder-slate-500'
                            : 'bg-white border-slate-200 text-slate-900 placeholder-slate-400'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPass(!showConfirmPass)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-[10px] font-bold cursor-pointer"
                      >
                        {showConfirmPass ? 'HIDE' : 'SHOW'}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isUpdatingPassword}
                    className="touch-target w-full py-2.5 px-4 bg-emerald-800 hover:bg-emerald-700 text-white font-mono text-xs uppercase font-bold tracking-wider rounded-xl transition-all shadow-xs disabled:opacity-50 cursor-pointer"
                  >
                    {isUpdatingPassword ? 'Updating Password...' : 'Save New Password'}
                  </button>
                </form>
              )}
            </div>
          </>
        )}
      </header>

      {/* ============================================================== */}
      {/* 2. GATEWAY OR ACTIVE MULTI-OPTION GUEST HUB                     */}
      {/* ============================================================== */}
      {!isUnlocked && !currentUser ? (
        <BookingLookup
          currentUser={currentUser}
          bookingCode={bookingCode}
          setBookingCode={setBookingCode}
          guestEmailInput={guestEmailInput}
          setGuestEmailInput={setGuestEmailInput}
          searchError={searchError}
          onSubmit={handleLookupSubmit}
          onLoadDemo={handleLoadDemo}
        />
      ) : !isUnlocked && currentUser && isLoadingStay ? (
        <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-8 py-12 w-full flex items-center justify-center">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-8 text-center space-y-3 shadow-xs w-full max-w-md">
            <div className="w-8 h-8 mx-auto rounded-full border-2 border-slate-200 border-t-slate-900 animate-spin" />
            <p className="font-mono text-xs uppercase tracking-widest text-slate-600">
              Loading your stay...
            </p>
          </div>
        </main>
      ) : !isUnlocked && currentUser ? (
        <main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 py-3 sm:py-4 w-full flex flex-col justify-center">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
            {/* Personalized Welcome Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-slate-400 block">
                  Stayza Guest Account
                </span>
                <h1 className="font-serif-grand text-xl sm:text-2xl font-bold text-slate-900 mt-0.5">
                  Welcome, {currentUser.name || 'Guest'}
                </h1>
                <p className="text-xs text-slate-500">
                  {currentUser.email}
                </p>
              </div>
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-slate-100 border border-slate-200 font-mono text-[10px] uppercase tracking-wider font-semibold text-slate-700 self-start sm:self-auto">
                No Active Suite Assigned
              </span>
            </div>

            {/* Apple-Style Segmented Tab Bar */}
            <div className="flex justify-center sm:justify-start">
              <div className="grid grid-cols-4 w-full sm:w-auto bg-slate-100/80 p-1 rounded-full border border-slate-200/80 gap-0.5">
                {[
                  { id: 'stays', label: 'My Stays' },
                  { id: 'orders', label: 'Orders' },
                  { id: 'account', label: 'Account' },
                  { id: 'password', label: 'Password' },
                ].map((t) => {
                  const isActive = newGuestTab === t.id
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setNewGuestTab(t.id)}
                      className={`relative px-2 sm:px-5 py-2 rounded-full font-mono text-[10px] sm:text-xs font-semibold uppercase tracking-wider transition-all duration-200 ease-out active:scale-[0.98] cursor-pointer min-h-[44px] flex items-center justify-center truncate focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/30 ${
                        isActive ? 'bg-[#0E1201] text-[#FFF0CA] shadow-xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <span className="relative z-10">{t.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Consistent Fixed-Height Tab Body (Zero Shrink / Zero Jump Across All 4 Tabs) */}
            <div className="min-h-[295px] sm:h-[295px] flex flex-col justify-center">
              {/* Tab 1: My Stays */}
              {newGuestTab === 'stays' && (
                <div className="space-y-2.5">
                  <div className="p-4 bg-[#FAF8F5] border border-slate-200/80 rounded-xl text-center space-y-2">
                    <div className="w-8 h-8 mx-auto rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-700 shadow-2xs">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                      </svg>
                    </div>
                    <p className="font-serif-grand text-lg font-bold text-slate-900">
                      You haven&apos;t booked a suite yet
                    </p>
                    <p className="text-xs text-slate-500 max-w-md mx-auto leading-snug">
                      Once you reserve a suite, your booking details, digital room key, and check-in pass will appear here.
                    </p>
                    <div className="pt-0.5">
                      <Link
                        to="/rooms"
                        className="inline-flex items-center justify-center px-5 py-2 bg-[#0E1201] hover:bg-slate-900 text-[#FFF0CA] font-mono text-xs font-bold uppercase tracking-widest rounded-full transition-transform duration-100 ease-out active:scale-[0.98] min-h-[44px]"
                      >
                        Browse &amp; Book a Suite &rarr;
                      </Link>
                    </div>
                  </div>

                  {/* Compact Lookup with reserved error slot */}
                  <form onSubmit={handleLookupSubmit} className="px-3.5 py-2.5 border border-slate-200 rounded-xl bg-white space-y-1.5">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <span className="font-mono text-[10px] uppercase tracking-wider font-bold text-slate-600 shrink-0">
                        Have a Booking Code?
                      </span>
                      <input
                        type="text"
                        value={bookingCode}
                        onChange={(e) => setBookingCode(e.target.value)}
                        placeholder="e.g. TH-301-4575"
                        className="flex-1 px-3 py-1.5 border border-slate-300 rounded-lg font-mono text-xs text-slate-900 focus:outline-none focus:border-slate-900 min-h-[44px]"
                      />
                      <button
                        type="submit"
                        className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-mono text-xs font-bold uppercase tracking-wider rounded-lg cursor-pointer transition-transform duration-100 ease-out active:scale-[0.98] min-h-[44px] shrink-0"
                      >
                        Find Booking
                      </button>
                    </div>
                    <p className="min-h-[14px] text-[11px] text-rose-600 font-mono leading-none">
                      {searchError || ''}
                    </p>
                  </form>
                </div>
              )}

              {/* Tab 2: Orders */}
              {newGuestTab === 'orders' && (
                <div className="p-6 bg-[#FAF8F5] border border-slate-200/80 rounded-xl text-center space-y-2.5 h-full flex flex-col items-center justify-center">
                  <div className="w-10 h-10 mx-auto rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-700 shadow-2xs">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 6v6l4 2m6-2a10 10 0 11-20 0 10 10 0 0120 0z" />
                    </svg>
                  </div>
                  <p className="font-serif-grand text-lg font-bold text-slate-900">
                    No Service Orders Yet
                  </p>
                  <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                    In-room dining, spa, and valet orders unlock once you book a suite and check in at the Front Desk.
                  </p>
                </div>
              )}

              {/* Tab 3: Account */}
              {newGuestTab === 'account' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-xs">
                  <div className="p-4 bg-[#FAF8F5]/80 border border-slate-200/80 rounded-xl">
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 block">Full Name</span>
                    <strong className="text-slate-900 text-sm block mt-1">{currentUser.name || 'Guest'}</strong>
                  </div>
                  <div className="p-4 bg-[#FAF8F5]/80 border border-slate-200/80 rounded-xl">
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 block">Email Address</span>
                    <strong className="text-slate-900 text-sm block mt-1 break-all">{currentUser.email}</strong>
                  </div>
                  <div className="p-4 bg-[#FAF8F5]/80 border border-slate-200/80 rounded-xl">
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 block">Phone Number</span>
                    <strong className="text-slate-900 text-sm block mt-1">{currentUser.phone || 'Not provided'}</strong>
                  </div>
                  <div className="p-4 bg-[#FAF8F5]/80 border border-slate-200/80 rounded-xl flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-slate-400 block">Booking Status</span>
                      <strong className="text-slate-800 text-sm block mt-1">No Suite Booked Yet</strong>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-slate-200/70 text-slate-700 text-[10px] font-bold uppercase tracking-wider shrink-0">
                      Unassigned
                    </span>
                  </div>
                </div>
              )}

              {/* Tab 4: Password (Compact 2-Row Layout matching fixed height) */}
              {newGuestTab === 'password' && (() => {
                const passMismatch = confirmPassword && newPassword !== confirmPassword
                const passTooShort = newPassword && newPassword.length < 6
                const inlinePassErr = passTooShort
                  ? 'New password must be at least 6 characters.'
                  : passMismatch
                  ? 'Passwords do not match.'
                  : ''
                return (
                <form
                  onSubmit={handlePasswordSubmit}
                  className="bg-[#FAF8F5]/70 border border-slate-200/80 rounded-xl p-4 sm:p-5 space-y-2.5 font-mono text-xs"
                >
                  <div>
                    <label className="text-[10px] uppercase tracking-wider text-slate-500 block mb-1">
                      Current Password
                    </label>
                    <div className="relative">
                      <input
                        type={showCurrentPass ? 'text' : 'password'}
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        required
                        className="w-full px-3.5 py-2 pr-14 bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-slate-900 min-h-[44px]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPass((v) => !v)}
                        className="absolute right-1 top-1/2 -translate-y-1/2 px-2.5 min-h-[40px] min-w-[44px] text-[10px] font-bold uppercase text-slate-500 hover:text-slate-900 cursor-pointer"
                      >
                        {showCurrentPass ? 'Hide' : 'Show'}
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-[10px] uppercase tracking-wider text-slate-500 block mb-1">
                        New Password (min 6)
                      </label>
                      <div className="relative">
                        <input
                          type={showNewPass ? 'text' : 'password'}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          required
                          minLength={6}
                          className="w-full px-3.5 py-2 pr-14 bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-slate-900 min-h-[44px]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPass((v) => !v)}
                          className="absolute right-1 top-1/2 -translate-y-1/2 px-2.5 min-h-[40px] min-w-[44px] text-[10px] font-bold uppercase text-slate-500 hover:text-slate-900 cursor-pointer"
                        >
                          {showNewPass ? 'Hide' : 'Show'}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] uppercase tracking-wider text-slate-500 block mb-1">
                        Confirm New Password
                      </label>
                      <div className="relative">
                        <input
                          type={showConfirmPass ? 'text' : 'password'}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          required
                          minLength={6}
                          className="w-full px-3.5 py-2 pr-14 bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-slate-900 min-h-[44px]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPass((v) => !v)}
                          className="absolute right-1 top-1/2 -translate-y-1/2 px-2.5 min-h-[40px] min-w-[44px] text-[10px] font-bold uppercase text-slate-500 hover:text-slate-900 cursor-pointer"
                        >
                          {showConfirmPass ? 'Hide' : 'Show'}
                        </button>
                      </div>
                    </div>
                  </div>
                  <p className="min-h-[14px] text-[11px] text-rose-600 leading-none">
                    {inlinePassErr}
                  </p>
                  <button
                    type="submit"
                    disabled={isUpdatingPassword || Boolean(inlinePassErr)}
                    className="w-full px-5 py-2.5 bg-[#0E1201] hover:bg-slate-900 text-[#FFF0CA] font-bold uppercase tracking-wider rounded-lg cursor-pointer disabled:opacity-50 min-h-[44px] transition-transform duration-100 ease-out active:scale-[0.98]"
                  >
                    {isUpdatingPassword ? 'Updating...' : 'Update Password'}
                  </button>
                </form>
                )
              })()}
            </div>
          </div>
        </main>
      ) : (
        <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-8 py-4 sm:py-6 w-full space-y-6">
          {/* Live Service Notification Toast */}
          {serviceFeedbackNotice && (
            <div className="p-3 bg-slate-900 text-slate-100 text-xs font-mono flex items-center justify-between rounded-[2px] shadow-lg border border-slate-700 animate-fade-in">
              <div className="flex items-center gap-2">
                <span>{serviceFeedbackNotice}</span>
              </div>
              <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">
                ORDER SENT
              </span>
            </div>
          )}

          {/* Check-In Pending Notice (for CONFIRMED pre-arrival stays) */}
          {isCheckedOut ? (
            <div className="p-3 bg-slate-100 border border-slate-300 text-slate-800 text-xs font-mono rounded-[2px] flex items-center justify-between gap-2">
              <span>Stay completed: You have checked out of {currentBooking.roomNumber || 'your suite'}. You can still view or print your final folio invoice.</span>
            </div>
          ) : !isCheckedIn && (
            <div className="p-3 bg-amber-50 border border-amber-300 text-amber-950 text-xs font-mono rounded-[2px] flex items-center justify-between gap-2">
              <span>Check-in pending: Room controls, digital key, and room service will unlock after you check in at Front Desk.</span>
            </div>
          )}

          {/* Express Checkout Notice (Clean Minimal Luxury Bar) */}
          {expressCheckoutNotice && (
            <div className="px-4 py-3 bg-[#0E1201] text-[#FFF0CA] text-xs font-mono flex flex-wrap items-center justify-between gap-2 rounded-lg shadow-sm border border-slate-800 animate-fade-in">
              <span>Express Check-out requested. Butler &amp; Valet are on the way to {currentBooking.roomNumber || 'your suite'}.</span>
              <span className="px-2 py-0.5 bg-amber-400/15 border border-amber-400/30 text-amber-300 rounded text-[10px] uppercase tracking-widest font-bold">
                Front Desk Notified
              </span>
            </div>
          )}

          {/* ============================================================ */}
          {/* POST-STAY SUMMARY VIEW (WHEN CHECKED OUT)                    */}
          {/* ============================================================ */}
          {isCheckedOut ? (
            <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6 animate-fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-slate-400 font-bold block">
                    Stay Completed &bull; {currentBooking.bookingRef}
                  </span>
                  <h2 className="font-serif-grand text-2xl sm:text-3xl text-slate-900 font-bold mt-1">
                    Thank you for staying with Stayza
                  </h2>
                  <p className="text-xs font-mono text-slate-500 mt-1">
                    {currentBooking.roomNumber} ({currentBooking.residence?.name || 'Luxury Suite'}) &bull; {currentBooking.checkIn} &rarr; {currentBooking.checkOut}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsInvoiceOpen(true)}
                    className="touch-target px-4 py-2.5 bg-white border border-slate-300 hover:border-slate-900 text-slate-900 font-mono text-xs uppercase font-bold tracking-wider rounded-lg transition-colors cursor-pointer"
                  >
                    View / Print Final Invoice &rarr;
                  </button>
                  <Link
                    to="/rooms"
                    className="touch-target px-4 py-2.5 bg-[#0E1201] hover:bg-slate-900 text-[#FFF0CA] font-mono text-xs uppercase font-bold tracking-wider rounded-lg transition-colors"
                  >
                    Book Your Next Stay &rarr;
                  </Link>
                </div>
              </div>

              {/* Ordered Services History for this Stay */}
              <div className="space-y-3">
                <h3 className="text-[11px] font-mono uppercase tracking-wider font-bold text-slate-500">
                  Ordered Services ({orderedServices.length})
                </h3>
                {orderedServices.length === 0 ? (
                  <p className="text-xs font-mono text-slate-400">No extra services were ordered during this stay.</p>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden font-mono text-xs">
                    {orderedServices.map((srv, idx) => (
                      <div key={srv.id || idx} className="flex items-center justify-between px-4 py-3 bg-slate-50/50">
                        <div>
                          <strong className="text-slate-900 block">{srv.title}</strong>
                          <span className="text-[10px] text-slate-400 uppercase">{srv.category || 'Service'} &bull; {srv.status || 'DELIVERED'}</span>
                        </div>
                        <strong className="text-slate-900">PKR {Number(srv.price ?? srv.amount ?? 0).toLocaleString()}</strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <>
              {/* TAB 1: MY SUITE & DIGITAL KEY                                */}
              {/* ============================================================ */}
              {activeTab === 'suite' && (
            <div className="space-y-6 animate-fade-in">
              {/* MOBILE VIEW (<1024px): Option B Streamlined Apple Wallet Experience */}
              <div className="lg:hidden space-y-3.5">
                {/* 1. Apple Wallet Metallic Pass Card */}
                <div className="rounded-2xl p-4 sm:p-5 bg-[#1C1A18] text-[#F3EFEA] border border-[#2F2C28] shadow-lg space-y-3 select-none">
                  <div className="flex items-center justify-between border-b border-[#2F2C28] pb-2.5">
                    <span className="font-mono text-[10px] tracking-[0.2em] text-[#D8CEBE] uppercase font-semibold">
                      Digital Key &bull; Suite Pass
                    </span>
                    {/* Embedded Privacy / DND Toggle */}
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isDND}
                      onClick={handleToggleDND}
                      className={`touch-target px-2.5 py-1 rounded-full font-mono text-[9px] font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 border ${
                        isDND
                          ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                          : 'bg-white/10 text-slate-300 border-white/15 hover:bg-white/15'
                      }`}
                      title="Toggle Room Privacy"
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${isDND ? 'bg-rose-400' : 'bg-slate-400'}`} />
                      <span>{isDND ? 'Privacy On' : 'Privacy Off'}</span>
                    </button>
                  </div>

                  <div className="flex items-center justify-between py-1">
                    <div>
                      <span className="font-mono text-[9px] text-[#9A9184] uppercase tracking-wider block">
                        RESIDENCE
                      </span>
                      <h2 className="font-serif-grand text-3xl font-bold text-[#F3EFEA] leading-tight tracking-tight">
                        {currentBooking.roomNumber || 'Suite 301'}
                      </h2>
                      <span className="font-sans text-xs text-[#D8CEBE] block mt-0.5">
                        {currentBooking.residence?.name || 'The Horizon Penthouse'}
                      </span>
                    </div>
                    <div className="w-12 h-12 rounded-xl bg-black/30 border border-[#2F2C28] flex items-center justify-center shrink-0">
                      <svg className="w-6 h-6 text-[#D8CEBE]" viewBox="0 0 100 100" fill="none" stroke="currentColor">
                        <path d="M 14 36 L 50 22 L 86 36" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                        <line x1="28" y1="38" x2="28" y2="78" strokeWidth="2.5" strokeLinecap="round" />
                        <line x1="72" y1="38" x2="72" y2="78" strokeWidth="2.5" strokeLinecap="round" />
                        <path d="M 38 78 L 38 52 C 38 45.4 43.4 40 50 40 C 56.6 40 62 45.4 62 52 L 62 78" strokeWidth="2" strokeLinecap="round" opacity="0.4" />
                        <line x1="16" y1="78" x2="84" y2="78" strokeWidth="3" strokeLinecap="round" />
                        <circle cx="50" cy="50" r="3.5" fill="currentColor" />
                      </svg>
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-[#2F2C28] flex items-center justify-between font-mono text-[10px] text-white/70">
                    <span className="truncate max-w-[150px]">{currentBooking.guestName}</span>
                    <span className="text-[#FFF0CA] font-medium shrink-0">
                      {currentBooking.checkIn} – {currentBooking.checkOut} ({currentBooking.nights}N)
                    </span>
                  </div>
                </div>

                {/* 2. 1-Touch Services Horizontal Swipe Ribbon */}
                <div className="space-y-1.5">
                  <span className="text-[10px] font-mono uppercase tracking-[0.2em] font-extrabold text-slate-400 block px-0.5">
                    Quick Services &bull; 1-Tap
                  </span>
                  <div className="flex overflow-x-auto gap-2 no-scrollbar py-0.5">
                    {/* Fresh Linens */}
                    <button
                      type="button"
                      disabled={orderedServices.some((s) => s.id === 'linen-quick') || orderingServiceId === 'linen-quick'}
                      onClick={() => handleRequestService({
                        id: 'linen-quick',
                        title: 'Fresh Egyptian Linens & Extra Pillows',
                        price: 0,
                        category: 'Housekeeping',
                      })}
                      className="shrink-0 px-3.5 py-2.5 bg-white border border-slate-200/90 hover:border-slate-400 rounded-xl flex items-center gap-2 shadow-2xs font-mono text-xs transition-all active:scale-95 disabled:opacity-75"
                    >
                      <BedIcon className="w-4 h-4 text-amber-800 shrink-0" />
                      <span className="font-bold text-slate-900 text-xs whitespace-nowrap">
                        {orderingServiceId === 'linen-quick' ? 'Requesting...' : orderedServices.some((s) => s.id === 'linen-quick') ? 'Linens ✓' : 'Linens'}
                      </span>
                      <span className="text-[9px] text-emerald-800 font-semibold">Free</span>
                    </button>

                    {/* Turndown */}
                    <button
                      type="button"
                      disabled={orderedServices.some((s) => s.id === 'turndown-quick') || orderingServiceId === 'turndown-quick'}
                      onClick={() => handleRequestService({
                        id: 'turndown-quick',
                        title: 'Evening Turn-Down & Aromatherapy Mist',
                        price: 0,
                        category: 'Housekeeping',
                      })}
                      className="shrink-0 px-3.5 py-2.5 bg-white border border-slate-200/90 hover:border-slate-400 rounded-xl flex items-center gap-2 shadow-2xs font-mono text-xs transition-all active:scale-95 disabled:opacity-75"
                    >
                      <CandleIcon className="w-4 h-4 text-amber-800 shrink-0" />
                      <span className="font-bold text-slate-900 text-xs whitespace-nowrap">
                        {orderingServiceId === 'turndown-quick' ? 'Requesting...' : orderedServices.some((s) => s.id === 'turndown-quick') ? 'Turndown ✓' : 'Turndown'}
                      </span>
                      <span className="text-[9px] text-emerald-800 font-semibold">Free</span>
                    </button>

                    {/* Ice & Water */}
                    <button
                      type="button"
                      disabled={orderedServices.some((s) => s.id === 'water-ice-quick') || orderingServiceId === 'water-ice-quick'}
                      onClick={() => handleRequestService({
                        id: 'water-ice-quick',
                        title: 'In-Suite Ice Bucket & Mineral Water Carafe',
                        price: 0,
                        category: 'Housekeeping',
                      })}
                      className="shrink-0 px-3.5 py-2.5 bg-white border border-slate-200/90 hover:border-slate-400 rounded-xl flex items-center gap-2 shadow-2xs font-mono text-xs transition-all active:scale-95 disabled:opacity-75"
                    >
                      <DiningIcon className="w-4 h-4 text-amber-800 shrink-0" />
                      <span className="font-bold text-slate-900 text-xs whitespace-nowrap">
                        {orderingServiceId === 'water-ice-quick' ? 'Requesting...' : orderedServices.some((s) => s.id === 'water-ice-quick') ? 'Ice & Water ✓' : 'Ice & Water'}
                      </span>
                      <span className="text-[9px] text-emerald-800 font-semibold">Free</span>
                    </button>

                    {/* Extra Towels */}
                    <button
                      type="button"
                      disabled={orderedServices.some((s) => s.id === 'spa-towels-quick') || orderingServiceId === 'spa-towels-quick'}
                      onClick={() => handleRequestService({
                        id: 'spa-towels-quick',
                        title: 'Plush Bath Towels & Cedar Robes',
                        price: 0,
                        category: 'Housekeeping',
                      })}
                      className="shrink-0 px-3.5 py-2.5 bg-white border border-slate-200/90 hover:border-slate-400 rounded-xl flex items-center gap-2 shadow-2xs font-mono text-xs transition-all active:scale-95 disabled:opacity-75"
                    >
                      <SpaIcon className="w-4 h-4 text-amber-800 shrink-0" />
                      <span className="font-bold text-slate-900 text-xs whitespace-nowrap">
                        {orderingServiceId === 'spa-towels-quick' ? 'Requesting...' : orderedServices.some((s) => s.id === 'spa-towels-quick') ? 'Towels ✓' : 'Towels'}
                      </span>
                      <span className="text-[9px] text-emerald-800 font-semibold">Free</span>
                    </button>
                  </div>
                </div>

                {/* 3. Sleek Widescreen Suite Photo (21:9 ratio) */}
                <div className="relative aspect-[21/9] rounded-xl overflow-hidden bg-slate-900 border border-slate-200/80 shadow-xs">
                  <img
                    src={currentBooking.residence?.detailImage || currentBooking.residence?.images?.[0] || 'https://res.cloudinary.com/v1rl3ras/image/upload/v1795019369/hotel-suites/suite-301/suite-301-bedroom.webp'}
                    alt={`${currentBooking.roomNumber || 'Suite SC-301'} Master Bedroom`}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/15 to-transparent pointer-events-none" />
                  <div className="absolute bottom-2.5 inset-x-3 flex items-center justify-between text-white font-mono text-[11px]">
                    <span className="font-semibold text-white/95">
                      {currentBooking.roomNumber || 'SC-301'} &bull; {currentBooking.residence?.specs?.find((s) => s.label === 'AREA')?.value || '210 M²'} Living Space
                    </span>
                    <span className="text-amber-300 font-bold text-[10px]">
                      {currentBooking.residence?.specs?.find((s) => s.label === 'VIEW')?.value || 'Scenic Panorama'}
                    </span>
                  </div>
                </div>

                {/* 4. Compact Thermostat Card */}
                <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ThermometerIcon className="w-4 h-4 text-amber-800" />
                      <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-900">
                        Thermostat ({climateTemp}°C)
                      </span>
                    </div>
                    <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                      climateTemp <= 21
                        ? 'bg-sky-50 text-sky-800'
                        : climateTemp <= 23
                        ? 'bg-emerald-50 text-emerald-800'
                        : 'bg-amber-50 text-amber-800'
                    }`}>
                      {climateTemp <= 21 ? 'Cooling' : climateTemp <= 23 ? 'Balanced' : 'Heating'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-1.5 px-3 bg-slate-50 rounded-lg border border-slate-100">
                    <button
                      type="button"
                      onClick={() => handleStepClimate(-1)}
                      className="w-8 h-8 flex items-center justify-center rounded-md bg-white border border-slate-200 text-slate-800 font-mono text-base font-bold active:scale-90 shadow-2xs cursor-pointer"
                      aria-label="Decrease temperature"
                    >
                      −
                    </button>
                    <div className="text-center">
                      <span className="font-serif-grand text-2xl font-bold text-slate-900">{climateTemp}°C</span>
                      <span className="text-[9px] font-mono text-slate-400 block uppercase">Suite Ambient</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleStepClimate(+1)}
                      className="w-8 h-8 flex items-center justify-center rounded-md bg-white border border-slate-200 text-slate-800 font-mono text-base font-bold active:scale-90 shadow-2xs cursor-pointer"
                      aria-label="Increase temperature"
                    >
                      +
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 font-mono text-[10px]">
                    {[
                      { id: 'ocean', label: 'Ocean 20°', temp: 20 },
                      { id: 'eco', label: 'Eco 22°', temp: 22 },
                      { id: 'cedar', label: 'Cedar 24°', temp: 24 },
                    ].map((preset) => {
                      const isSelected = climateMode === preset.id && climateTemp === preset.temp
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleSetClimatePreset(preset.id, preset.temp)}
                          className={`py-1.5 rounded-md font-bold text-center transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-slate-900 text-[#FFF0CA]'
                              : 'bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {preset.label}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* 5. Wi-Fi & Valet in 2-Column Split */}
                <div className="grid grid-cols-2 gap-2.5">
                  {/* Wi-Fi Card */}
                  <div className="bg-white border border-slate-200/90 rounded-xl p-3 shadow-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[9px] font-mono text-slate-400 uppercase font-bold tracking-wider">WI-FI</span>
                      <button
                        type="button"
                        onClick={handleCopyWifi}
                        className="text-[10px] font-mono text-emerald-900 uppercase font-bold hover:underline cursor-pointer"
                      >
                        {wifiCopied ? 'Copied ✓' : 'Copy'}
                      </button>
                    </div>
                    <span className="font-mono text-xs font-bold text-slate-900 block truncate">Stayza_Guest</span>
                    <span className="text-[10px] font-mono text-slate-500 block">pacific2026</span>
                  </div>

                  {/* Valet Parking Card */}
                  <div className="bg-white border border-slate-200/90 rounded-xl p-3 shadow-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[9px] font-mono text-slate-400 uppercase font-bold tracking-wider">VALET BAY</span>
                      <button
                        type="button"
                        onClick={handleRequestValet}
                        className="text-[10px] font-mono text-slate-900 uppercase font-bold hover:underline cursor-pointer"
                      >
                        {valetRequested ? 'Requested ✓' : 'Call'}
                      </button>
                    </div>
                    <span className="font-mono text-xs font-bold text-slate-900 block">Bay #301</span>
                    <span className="text-[10px] font-mono text-slate-500 block">Floor P1</span>
                  </div>
                </div>

                {/* 6. Head Butler Tile */}
                <div className="bg-white border border-slate-200/90 rounded-xl p-3 shadow-xs flex items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-slate-900 block">Head Butler Tariq J.</span>
                    <span className="text-[10px] text-slate-500 font-mono">Suite Services</span>
                  </div>
                  <button
                    type="button"
                    disabled={orderedServices.some((s) => s.id === 'butler-call') || orderingServiceId === 'butler-call'}
                    onClick={() => handleRequestService({
                      id: 'butler-call',
                      title: 'Direct Butler Room Consultation',
                      price: 0,
                      category: 'Front Desk',
                    })}
                    className="touch-target px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-[#FFF0CA] font-mono text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all active:scale-95 shrink-0 disabled:opacity-75 cursor-pointer"
                  >
                    {orderingServiceId === 'butler-call' ? (
                      <span>Calling...</span>
                    ) : orderedServices.some((s) => s.id === 'butler-call') ? (
                      <span>Requested ✓</span>
                    ) : (
                      <span>Request Butler &rarr;</span>
                    )}
                  </button>
                </div>
              </div>

              {/* DESKTOP VIEW (>=1024px): 100% Unchanged Existing Layout */}
              <div className="hidden lg:grid grid-cols-12 gap-5 sm:gap-6 items-start">
                {/* Left: Apple Wallet-Grade Digital Keycard & Suite Showcase */}
                <div className="lg:col-span-7 space-y-4">
                  {/* 1. LUXURY IN-RESIDENCE SUITE PASS (Clean Static Luxury) */}
                  <div className="w-full bg-[#1C1A18] text-[#F3EFEA] border border-[#2F2C28] rounded-2xl p-6 sm:p-7 shadow-xl relative overflow-hidden select-none">
                    {/* Pass Header */}
                    <div className="flex items-center justify-between pb-4 border-b border-[#2F2C28]">
                      <span className="font-mono text-[10px] sm:text-[11px] tracking-[0.25em] text-[#D8CEBE] uppercase font-semibold">
                        STAYZA &bull; DIGITAL ROOM KEY
                      </span>
                      <div className="flex items-center gap-2 font-mono text-[10px] sm:text-[11px] text-[#A89E90] tracking-widest uppercase">
                        <span className="font-bold">IN RESIDENCE</span>
                      </div>
                    </div>

                    {/* Upper Section: Room Info (Left) + Architectural Monogram Badge (Right) */}
                    <div className="py-5 sm:py-6 flex items-start justify-between gap-4">
                      <div className="space-y-1.5">
                        <span className="font-mono text-[10px] tracking-[0.22em] text-[#9A9184] uppercase font-semibold block">
                          GUEST RESIDENCE
                        </span>
                        <h2 className="font-serif-grand text-3xl sm:text-5xl font-bold text-[#F3EFEA] tracking-tight leading-none">
                          {currentBooking.roomNumber || 'Suite 301'}
                        </h2>
                        <p className="font-sans-clean text-sm sm:text-base text-[#D8CEBE] font-normal tracking-wide pt-1">
                          {currentBooking.residence?.name || 'The Horizon Penthouse'}
                        </p>
                      </div>

                      {/* Residence Monogram Badge */}
                      <div className="shrink-0 flex flex-col items-center">
                        <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl border border-[#2F2C28] bg-black/25 flex flex-col items-center justify-center p-2.5">
                          <svg className="w-8 h-8 sm:w-9 sm:h-9 text-[#D8CEBE]" viewBox="0 0 100 100" fill="none" stroke="currentColor">
                            <path d="M 14 36 L 50 22 L 86 36" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                            <line x1="28" y1="38" x2="28" y2="78" strokeWidth="2.5" strokeLinecap="round" />
                            <line x1="72" y1="38" x2="72" y2="78" strokeWidth="2.5" strokeLinecap="round" />
                            <path d="M 38 78 L 38 52 C 38 45.4 43.4 40 50 40 C 56.6 40 62 45.4 62 52 L 62 78" strokeWidth="2" strokeLinecap="round" opacity="0.4" />
                            <line x1="16" y1="78" x2="84" y2="78" strokeWidth="3" strokeLinecap="round" />
                            <circle cx="50" cy="50" r="3.5" fill="currentColor" />
                          </svg>
                          <span className="font-mono text-[8px] text-[#9A9184] uppercase tracking-[0.22em] mt-1.5 font-semibold text-center block">
                            SUITE PASS
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Full-Width Metadata Tags Grid (Spacious, Zero Ellipsis Truncation) */}
                    <div className="grid grid-cols-3 gap-3 py-3 px-4 bg-black/25 border border-[#2F2C28] rounded-xl font-mono text-[11px] sm:text-xs">
                      <div>
                        <span className="text-[9px] text-[#8C8477] block tracking-wider uppercase font-medium">PRIMARY GUEST</span>
                        <span className="font-sans-clean text-[#F3EFEA] font-medium block mt-0.5 truncate">
                          {currentBooking.guestName}
                        </span>
                      </div>
                      <div>
                        <span className="text-[9px] text-[#8C8477] block tracking-wider uppercase font-medium">VALID DATES</span>
                        <span className="font-mono text-[#D8CEBE] block mt-0.5 truncate">
                          {currentBooking.checkIn} – {currentBooking.checkOut}
                        </span>
                      </div>
                      <div>
                        <span className="text-[9px] text-[#8C8477] block tracking-wider uppercase font-medium">BOOKING REF</span>
                        <span className="font-mono text-[#D8CEBE] font-medium block mt-0.5 truncate">
                          BILL #{currentBooking.bookingRef || 'TH-301'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 2. CINEMATIC SUITE PREVIEW CARD */}
                  <div className="relative aspect-[16/9] rounded-xl overflow-hidden bg-slate-900 border border-slate-200/80 shadow-xs group">
                    <img
                      src={currentBooking.residence?.detailImage || currentBooking.residence?.images?.[0] || 'https://res.cloudinary.com/v1rl3ras/image/upload/v1795019369/hotel-suites/suite-301/suite-301-bedroom.webp'}
                      alt={`${currentBooking.roomNumber || 'Suite SC-301'} Master Bedroom`}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-700"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/15 to-transparent pointer-events-none" />
                    <div className="absolute bottom-3 inset-x-3 sm:inset-x-4 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-white font-mono text-xs">
                      <span className="font-semibold text-white/95">
                        {currentBooking.roomNumber || 'SC-301'} &bull; {currentBooking.residence?.specs?.find((s) => s.label === 'AREA')?.value || '210 M²'} Living Space
                      </span>
                      <span className="text-amber-300 font-bold text-[11px] sm:text-xs">
                        {currentBooking.residence?.specs?.find((s) => s.label === 'VIEW')?.value || 'Scenic Panorama'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right: In-Room Amenities & Tactile Controls */}
                <div className="lg:col-span-5 space-y-4">
                  <div>
                    <span className="text-[11px] font-mono tracking-[0.25em] font-bold text-slate-400 uppercase block">
                      Suite Controls
                    </span>
                    <h3 className="type-h2 text-2xl sm:text-3xl text-slate-900 mt-0.5">
                      Room Atmosphere
                    </h3>
                  </div>

                  {/* 1. APPLE HOMEKIT-STYLE CLIMATE CARD */}
                  <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-xs space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <ThermometerIcon className="w-5 h-5 text-amber-800" />
                        <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-900">
                          In-Suite Thermostat
                        </span>
                      </div>
                      <span className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-full ${
                        climateTemp <= 21
                          ? 'bg-sky-50 text-sky-800'
                          : climateTemp <= 23
                          ? 'bg-emerald-50 text-emerald-800'
                          : 'bg-amber-50 text-amber-800'
                      }`}>
                        {climateTemp <= 21 ? 'Cooling Active' : climateTemp <= 23 ? 'Optimal Balance' : 'Gentle Heating'}
                      </span>
                    </div>

                    {/* Large Stepper Display */}
                    <div className="flex items-center justify-between py-2 px-4 bg-slate-50 rounded-xl border border-slate-100">
                      <button
                        type="button"
                        onClick={() => handleStepClimate(-1)}
                        className="touch-target w-11 h-11 flex items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-800 hover:bg-slate-100 active:scale-90 font-mono text-xl font-bold cursor-pointer transition-all shadow-2xs"
                        aria-label="Decrease temperature by 1 degree"
                      >
                        −
                      </button>

                      <div className="text-center">
                        <span className="font-serif-grand text-4xl font-bold text-slate-900 tracking-tight">
                          {climateTemp}°C
                        </span>
                        <span className="text-[11px] font-mono text-slate-500 block uppercase tracking-wider">
                          Suite Ambient
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleStepClimate(+1)}
                        className="touch-target w-11 h-11 flex items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-800 hover:bg-slate-100 active:scale-90 font-mono text-xl font-bold cursor-pointer transition-all shadow-2xs"
                        aria-label="Increase temperature by 1 degree"
                      >
                        +
                      </button>
                    </div>

                    {/* 3 Atmosphere Mode Presets */}
                    <div className="grid grid-cols-3 gap-2 pt-1">
                      {[
                        { id: 'ocean', label: 'Ocean Breeze', temp: 20 },
                        { id: 'eco', label: 'Quiet Eco', temp: 22 },
                        { id: 'cedar', label: 'Cedar Warmth', temp: 24 },
                      ].map((preset) => {
                        const isSelected = climateMode === preset.id && climateTemp === preset.temp
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => handleSetClimatePreset(preset.id, preset.temp)}
                            className={`min-h-[58px] py-2 px-1.5 flex flex-col items-center justify-center text-center font-mono rounded-lg border transition-all cursor-pointer active:scale-95 ${
                              isSelected
                                ? 'bg-slate-900 text-[#FFF0CA] border-slate-900 shadow-xs'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                            }`}
                          >
                            <span className="text-[11px] font-bold leading-tight block text-center">
                              {preset.label}
                            </span>
                            <span className={`text-[10px] font-bold mt-1 block ${isSelected ? 'text-amber-300' : 'text-emerald-800'}`}>
                              {preset.temp}°C
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* 2. WI-FI & VALET 2-COLUMN GRID */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Wi-Fi Card */}
                    <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <WifiIcon className="w-4 h-4 text-amber-800" />
                          <span className="text-[10px] font-mono text-slate-400 uppercase font-bold tracking-wider">WI-FI</span>
                        </div>
                        <button
                          type="button"
                          onClick={handleCopyWifi}
                          className="text-[11px] font-mono text-emerald-900 uppercase font-bold hover:underline cursor-pointer active:scale-95 transition-transform"
                        >
                          {wifiCopied ? 'Copied ✓' : 'Copy'}
                        </button>
                      </div>
                      <div>
                        <span className="font-mono text-xs font-bold text-slate-900 block truncate">Stayza_Guest</span>
                        <span className="text-[11px] font-mono text-slate-500">Pass: pacific2026</span>
                      </div>
                    </div>

                    {/* Valet Parking Card */}
                    <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <CarIcon className="w-4 h-4 text-amber-800" />
                          <span className="text-[10px] font-mono text-slate-400 uppercase font-bold tracking-wider">VALET BAY</span>
                        </div>
                        <button
                          type="button"
                          onClick={handleRequestValet}
                          className="text-[11px] font-mono text-slate-900 uppercase font-bold hover:underline cursor-pointer active:scale-95 transition-transform"
                        >
                          {valetRequested ? 'Requested ✓' : 'Call Car'}
                        </button>
                      </div>
                      <div>
                        <span className="font-mono text-xs font-bold text-slate-900 block">Bay #301</span>
                        <span className="text-[11px] font-mono text-slate-500">Underground Floor P1</span>
                      </div>
                    </div>
                  </div>

                  {/* 3. HEAD BUTLER SERVICE TILE */}
                  <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-xs flex items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">Head Butler On Duty</span>
                      <span className="text-xs text-slate-500 font-mono">Tariq J. &bull; Suite Services</span>
                    </div>
                    <button
                      type="button"
                      disabled={orderedServices.some((s) => s.id === 'butler-call') || orderingServiceId === 'butler-call'}
                      onClick={() => handleRequestService({
                        id: 'butler-call',
                        title: 'Direct Butler Room Consultation',
                        price: 0,
                        category: 'Front Desk',
                      })}
                      className="touch-target px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-[#FFF0CA] font-mono text-xs font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer active:scale-95 shrink-0 disabled:opacity-75 disabled:cursor-not-allowed flex items-center gap-1.5"
                    >
                      {orderingServiceId === 'butler-call' ? (
                        <>
                          <span className="w-3.5 h-3.5 border-2 border-[#FFF0CA] border-t-transparent rounded-full animate-spin shrink-0" />
                          <span>Calling...</span>
                        </>
                      ) : orderedServices.some((s) => s.id === 'butler-call') ? (
                        <span>Butler Requested ✓</span>
                      ) : (
                        <span>Request Butler &rarr;</span>
                      )}
                    </button>
                  </div>

                  {/* 4. ONE-TOUCH HOUSEKEEPING AMENITIES (2X2 GRID) */}
                  <div className="space-y-2">
                    <span className="text-[11px] font-mono tracking-wider font-bold text-slate-400 uppercase block">
                      QUICK ROOM SERVICES &bull; 1-TOUCH REQUEST
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        disabled={orderedServices.some((s) => s.id === 'linen-quick') || orderingServiceId === 'linen-quick'}
                        onClick={() => handleRequestService({
                          id: 'linen-quick',
                          title: 'Fresh Egyptian Linens & Extra Pillows',
                          price: 0,
                          category: 'Housekeeping',
                        })}
                        className="touch-target p-3.5 sm:p-4 bg-white border border-slate-200 hover:border-slate-900 rounded-xl text-left font-mono text-xs transition-all cursor-pointer active:scale-95 shadow-xs flex items-center gap-3 disabled:opacity-75 disabled:cursor-not-allowed"
                      >
                        <BedIcon className="w-5 h-5 text-amber-800 shrink-0" />
                        <div className="flex-1">
                          <span className="font-bold text-slate-900 block text-xs">Fresh Linens</span>
                          <span className="text-[11px] text-slate-500">
                            {orderingServiceId === 'linen-quick' ? (
                              <span className="flex items-center gap-1 text-amber-800 font-semibold">
                                <span className="w-2.5 h-2.5 border-2 border-amber-800 border-t-transparent rounded-full animate-spin shrink-0" />
                                <span>Requesting...</span>
                              </span>
                            ) : orderedServices.some((s) => s.id === 'linen-quick') ? (
                              <span className="text-emerald-700 font-semibold">Requested ✓</span>
                            ) : (
                              'Complimentary'
                            )}
                          </span>
                        </div>
                      </button>

                      <button
                        type="button"
                        disabled={orderedServices.some((s) => s.id === 'turndown-quick') || orderingServiceId === 'turndown-quick'}
                        onClick={() => handleRequestService({
                          id: 'turndown-quick',
                          title: 'Evening Turn-Down & Aromatherapy Mist',
                          price: 0,
                          category: 'Housekeeping',
                        })}
                        className="touch-target p-3.5 sm:p-4 bg-white border border-slate-200 hover:border-slate-900 rounded-xl text-left font-mono text-xs transition-all cursor-pointer active:scale-95 shadow-xs flex items-center gap-3 disabled:opacity-75 disabled:cursor-not-allowed"
                      >
                        <CandleIcon className="w-5 h-5 text-amber-800 shrink-0" />
                        <div className="flex-1">
                          <span className="font-bold text-slate-900 block text-xs">Turn-Down Setup</span>
                          <span className="text-[11px] text-slate-500">
                            {orderingServiceId === 'turndown-quick' ? (
                              <span className="flex items-center gap-1 text-amber-800 font-semibold">
                                <span className="w-2.5 h-2.5 border-2 border-amber-800 border-t-transparent rounded-full animate-spin shrink-0" />
                                <span>Requesting...</span>
                              </span>
                            ) : orderedServices.some((s) => s.id === 'turndown-quick') ? (
                              <span className="text-emerald-700 font-semibold">Requested ✓</span>
                            ) : (
                              'Cedar Mist • Free'
                            )}
                          </span>
                        </div>
                      </button>

                      <button
                        type="button"
                        disabled={orderedServices.some((s) => s.id === 'water-ice-quick') || orderingServiceId === 'water-ice-quick'}
                        onClick={() => handleRequestService({
                          id: 'water-ice-quick',
                          title: 'In-Suite Ice Bucket & Mineral Water Carafe',
                          price: 0,
                          category: 'Housekeeping',
                        })}
                        className="touch-target p-3.5 sm:p-4 bg-white border border-slate-200 hover:border-slate-900 rounded-xl text-left font-mono text-xs transition-all cursor-pointer active:scale-95 shadow-xs flex items-center gap-3 disabled:opacity-75 disabled:cursor-not-allowed"
                      >
                        <DiningIcon className="w-5 h-5 text-amber-800 shrink-0" />
                        <div className="flex-1">
                          <span className="font-bold text-slate-900 block text-xs">Ice &amp; Mineral Water</span>
                          <span className="text-[11px] text-slate-500">
                            {orderingServiceId === 'water-ice-quick' ? (
                              <span className="flex items-center gap-1 text-amber-800 font-semibold">
                                <span className="w-2.5 h-2.5 border-2 border-amber-800 border-t-transparent rounded-full animate-spin shrink-0" />
                                <span>Requesting...</span>
                              </span>
                            ) : orderedServices.some((s) => s.id === 'water-ice-quick') ? (
                              <span className="text-emerald-700 font-semibold">Requested ✓</span>
                            ) : (
                              'Complimentary'
                            )}
                          </span>
                        </div>
                      </button>

                      <button
                        type="button"
                        disabled={orderedServices.some((s) => s.id === 'spa-towels-quick') || orderingServiceId === 'spa-towels-quick'}
                        onClick={() => handleRequestService({
                          id: 'spa-towels-quick',
                          title: 'Plush Bath Towels & Cedar Robes',
                          price: 0,
                          category: 'Housekeeping',
                        })}
                        className="touch-target p-3.5 sm:p-4 bg-white border border-slate-200 hover:border-slate-900 rounded-xl text-left font-mono text-xs transition-all cursor-pointer active:scale-95 shadow-xs flex items-center gap-3 disabled:opacity-75 disabled:cursor-not-allowed"
                      >
                        <SpaIcon className="w-5 h-5 text-amber-800 shrink-0" />
                        <div className="flex-1">
                          <span className="font-bold text-slate-900 block text-xs">Extra Towels &amp; Robes</span>
                          <span className="text-[11px] text-slate-500">
                            {orderingServiceId === 'spa-towels-quick' ? (
                              <span className="flex items-center gap-1 text-amber-800 font-semibold">
                                <span className="w-2.5 h-2.5 border-2 border-amber-800 border-t-transparent rounded-full animate-spin shrink-0" />
                                <span>Requesting...</span>
                              </span>
                            ) : orderedServices.some((s) => s.id === 'spa-towels-quick') ? (
                              <span className="text-emerald-700 font-semibold">Requested ✓</span>
                            ) : (
                              'Complimentary'
                            )}
                          </span>
                        </div>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================ */}
          {/* TAB 2: IN-SUITE DINING                                       */}
          {/* ============================================================ */}
          {activeTab === 'dining' && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-slate-200/80 pb-4">
                <div>
                  <span className="text-[10px] font-mono tracking-[0.25em] font-bold text-slate-400 uppercase block">
                    IN-SUITE COASTAL DINING &bull; PRIVATE CHEF
                  </span>
                  <h2 className="font-serif-grand text-2xl sm:text-3xl text-slate-900 mt-0.5">
                    Coastal Dining Menu
                  </h2>
                </div>
              </div>

              {/* In-Stay Active Dining Tracker Bar */}
              {orderedServices.filter((s) => s.category === 'Dining').length > 0 && (
                <div className="p-4 bg-white border border-slate-200/90 rounded-xl shadow-xs space-y-3">
                  <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold uppercase tracking-wider text-slate-900">
                        Kitchen Order Tracker &bull; {orderedServices.filter((s) => s.category === 'Dining').length}{' '}
                        {orderedServices.filter((s) => s.category === 'Dining').length === 1 ? 'Item' : 'Items'}
                      </span>
                    </div>
                    <span className="font-mono text-[10px] sm:text-[11px] text-slate-500">
                      Sent to Kitchen
                    </span>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {orderedServices.filter((s) => s.category === 'Dining').slice(-3).map((item, idx) => (
                      <div key={idx} className="py-2.5 space-y-1.5 text-xs">
                        {/* Tier 1: Item Title & Price */}
                        <div className="flex items-start justify-between gap-3">
                          <span className="font-medium text-slate-900 text-xs sm:text-sm leading-snug">
                            {item.title}
                          </span>
                          <span className="font-mono font-bold text-slate-950 text-xs sm:text-sm shrink-0">
                            PKR {item.price?.toLocaleString()}
                          </span>
                        </div>
                        {/* Tier 2: Metadata & Status Badge */}
                        <div className="flex items-center justify-between pt-0.5 text-[11px] font-mono">
                          <span className="text-slate-500">
                            Ordered: {item.time || 'In-Stay'} &bull; Suite {currentBooking.roomNumber || '301'}
                          </span>
                          <span className="font-mono text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded uppercase tracking-wider">
                            Preparing
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {DINING_MENU.map((item) => {
                  const isOrdered = orderedServices.some((s) => s.id === item.id)
                  return (
                    <div
                      key={item.id}
                      className="bg-white border border-[#E5DFD5] rounded-2xl overflow-hidden shadow-xs hover:shadow-md hover:border-slate-300 transition-all duration-300 flex flex-col justify-between group"
                    >
                      {/* Editorial Image & Overlay */}
                      <div className="relative aspect-[16/10] sm:aspect-[16/9] w-full overflow-hidden bg-stone-100">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.title}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                          />
                        ) : (
                          <div className="w-full h-full bg-stone-100 flex items-center justify-center text-stone-400">
                            <DiningIcon className="w-10 h-10 opacity-40" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent pointer-events-none" />

                        {/* Top Badges */}
                        <div className="absolute top-3 inset-x-3 flex items-center justify-between">
                          <span className="px-2.5 py-1 rounded-md bg-black/80 backdrop-blur-md border border-white/20 font-mono text-[10px] text-emerald-300 font-bold uppercase tracking-wider shadow-sm">
                            {item.tag}
                          </span>
                          <span className="px-2.5 py-1 rounded-md bg-black/80 backdrop-blur-md border border-white/20 font-mono text-[10.5px] text-white font-bold tracking-wider shadow-sm">
                            {item.timeEst}
                          </span>
                        </div>

                        {/* Bottom Title & Price Overlay */}
                        <div className="absolute bottom-3 inset-x-3 sm:inset-x-4 flex items-end justify-between gap-3">
                          <div className="space-y-0.5 max-w-[70%]">
                            <span className="font-mono text-[9px] text-amber-300 uppercase tracking-[0.2em] font-bold block drop-shadow-sm">
                              In-Room Dining
                            </span>
                            <h3 className="font-serif-grand text-base sm:text-lg text-white font-bold tracking-tight line-clamp-1 drop-shadow-sm">
                              {item.title}
                            </h3>
                          </div>
                          <span className="font-mono text-xs font-bold text-white bg-black/80 px-2.5 py-1 rounded-lg border border-white/20 shrink-0 shadow-sm">
                            PKR {item.price.toLocaleString()}
                          </span>
                        </div>
                      </div>

                      {/* Action */}
                      <div className="p-3 bg-white border-t border-slate-100 flex items-center justify-end">
                        <button
                          type="button"
                          onClick={() => handleRequestService(item)}
                          disabled={isOrdered || orderingServiceId === (item.id || item.title)}
                          className={`touch-target w-full min-h-[44px] py-2.5 px-4 font-mono text-xs font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer active:scale-[0.98] flex items-center justify-center gap-2 ${
                            isOrdered
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-300 font-bold'
                              : 'bg-[#0E1201] text-[#FAF8F5] hover:bg-slate-900 shadow-sm disabled:opacity-75'
                          }`}
                        >
                          {isOrdered ? (
                            'Added to Room Bill ✓'
                          ) : orderingServiceId === (item.id || item.title) ? (
                            <>
                              <span className="w-3.5 h-3.5 border-2 border-slate-900 border-t-transparent rounded-full animate-spin shrink-0" />
                              <span>Adding to Bill...</span>
                            </>
                          ) : (
                            `Order to ${currentBooking.roomNumber || 'Suite 301'} →`
                          )}
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* ============================================================ */}
          {/* TAB 3: CEDAR SPA & LINENS                                   */}
          {/* ============================================================ */}
          {activeTab === 'spa' && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-slate-200/80 pb-4">
                <div>
                  <span className="text-[10px] font-mono tracking-[0.25em] font-bold text-slate-400 uppercase block">
                    WELLNESS, SPA &bull; HOUSEKEEPING ON DEMAND
                  </span>
                  <h2 className="font-serif-grand text-2xl sm:text-3xl text-slate-900 mt-0.5">
                    Cedar Spa &amp; Suite Refresh
                  </h2>
                </div>
                <span className="text-xs font-mono text-slate-500">
                  Floor attendants on standby 24/7
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {SPA_HOUSEKEEPING_SERVICES.map((item) => {
                  const isOrdered = orderedServices.some((s) => s.id === item.id)
                  return (
                    <div
                      key={item.id}
                      className="bg-white border border-[#E5DFD5] rounded-2xl overflow-hidden shadow-xs hover:shadow-md hover:border-slate-300 transition-all duration-300 flex flex-col justify-between group"
                    >
                      {/* Editorial Image & Overlay */}
                      <div className="relative aspect-[16/10] sm:aspect-[16/9] w-full overflow-hidden bg-stone-100">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.title}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                          />
                        ) : (
                          <div className="w-full h-full bg-stone-100 flex items-center justify-center text-stone-400">
                            <SpaIcon className="w-10 h-10 opacity-40" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent pointer-events-none" />

                        {/* Top Badges */}
                        <div className="absolute top-3 inset-x-3 flex items-center justify-between">
                          <span className="px-2.5 py-1 rounded-md bg-black/80 backdrop-blur-md border border-white/20 font-mono text-[10px] text-emerald-300 font-bold uppercase tracking-wider shadow-sm">
                            {item.badge}
                          </span>
                          <span className="px-2.5 py-1 rounded-md bg-black/80 backdrop-blur-md border border-white/20 font-mono text-[10.5px] text-white font-bold tracking-wider shadow-sm">
                            {item.timeEst}
                          </span>
                        </div>

                        {/* Bottom Title & Price Overlay */}
                        <div className="absolute bottom-3 inset-x-3 sm:inset-x-4 flex items-end justify-between gap-3">
                          <div className="space-y-0.5 max-w-[70%]">
                            <span className="font-mono text-[9px] text-amber-300 uppercase tracking-[0.2em] font-bold block drop-shadow-sm">
                              {item.category === 'Spa' ? 'Signature Spa' : 'Housekeeping & Linens'}
                            </span>
                            <h3 className="font-serif-grand text-base sm:text-lg text-white font-bold tracking-tight line-clamp-1 drop-shadow-sm">
                              {item.title}
                            </h3>
                          </div>
                          <span className="font-mono text-xs font-bold text-white bg-black/80 px-2.5 py-1 rounded-lg border border-white/20 shrink-0 shadow-sm">
                            {item.price === 0 ? 'COMPLIMENTARY' : `PKR ${item.price.toLocaleString()}`}
                          </span>
                        </div>
                      </div>

                      {/* Action */}
                      <div className="p-3 bg-white border-t border-slate-100 flex items-center justify-end">
                        <button
                          type="button"
                          onClick={() => handleRequestService(item)}
                          disabled={isOrdered || orderingServiceId === (item.id || item.title)}
                          className={`touch-target w-full min-h-[44px] py-2.5 px-4 font-mono text-xs font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer active:scale-[0.98] flex items-center justify-center gap-2 ${
                            isOrdered
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-300 font-bold'
                              : 'bg-[#0E1201] text-[#FAF8F5] hover:bg-slate-900 shadow-sm disabled:opacity-75'
                          }`}
                        >
                          {isOrdered ? (
                            item.category === 'Spa' ? 'Spa Booked & Added to Bill ✓' : 'Service Requested ✓'
                          ) : orderingServiceId === (item.id || item.title) ? (
                            <>
                              <span className="w-3.5 h-3.5 border-2 border-slate-900 border-t-transparent rounded-full animate-spin shrink-0" />
                              <span>{item.category === 'Spa' ? 'Booking Spa...' : 'Requesting...'}</span>
                            </>
                          ) : (
                            item.category === 'Spa' ? 'Book Spa Service →' : 'Request Service →'
                          )}
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* ============================================================ */}
          {/* TAB 4: BUTLER & CONCIERGE                                    */}
          {/* ============================================================ */}
          {activeTab === 'concierge' && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-slate-200/80 pb-4">
                <div>
                  <span className="text-[10px] font-mono tracking-[0.25em] font-bold text-slate-400 uppercase block">
                    GUEST SERVICES &bull; PRIVATE EXPERIENCES
                  </span>
                  <h2 className="font-serif-grand text-2xl sm:text-3xl text-slate-900 mt-0.5">
                    Concierge &amp; Transfers
                  </h2>
                </div>
                <span className="text-xs font-mono text-slate-500">
                  Private air, land &amp; coastal experiences
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {BUTLER_SERVICES.map((item) => {
                  const isOrdered = orderedServices.some((s) => s.id === item.id)
                  return (
                    <div
                      key={item.id}
                      className="bg-white border border-[#E5DFD5] rounded-2xl overflow-hidden shadow-xs hover:shadow-md hover:border-slate-300 transition-all duration-300 flex flex-col justify-between group"
                    >
                      {/* Editorial Image & Overlay */}
                      <div className="relative aspect-[16/10] sm:aspect-[16/9] w-full overflow-hidden bg-stone-100">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.title}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                          />
                        ) : (
                          <div className="w-full h-full bg-stone-100 flex items-center justify-center text-stone-400">
                            <CarIcon className="w-10 h-10 opacity-40" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent pointer-events-none" />

                        {/* Top Badges */}
                        <div className="absolute top-3 inset-x-3 flex items-center justify-between">
                          <span className="px-2.5 py-1 rounded-md bg-black/80 backdrop-blur-md border border-white/20 font-mono text-[10px] text-emerald-300 font-bold uppercase tracking-wider shadow-sm">
                            {item.category}
                          </span>
                          <span className="px-2.5 py-1 rounded-md bg-black/80 backdrop-blur-md border border-white/20 font-mono text-[10.5px] text-white font-bold tracking-wider shadow-sm">
                            {item.timeEst}
                          </span>
                        </div>

                        {/* Bottom Title & Price Overlay */}
                        <div className="absolute bottom-3 inset-x-3 sm:inset-x-4 flex items-end justify-between gap-3">
                          <div className="space-y-0.5 max-w-[70%]">
                            <span className="font-mono text-[9px] text-amber-300 uppercase tracking-[0.2em] font-bold block drop-shadow-sm">
                              VIP Concierge Experience
                            </span>
                            <h3 className="font-serif-grand text-base sm:text-lg text-white font-bold tracking-tight line-clamp-1 drop-shadow-sm">
                              {item.title}
                            </h3>
                          </div>
                          <span className="font-mono text-xs font-bold text-white bg-black/80 px-2.5 py-1 rounded-lg border border-white/20 shrink-0 shadow-sm">
                            PKR {item.price.toLocaleString()}
                          </span>
                        </div>
                      </div>

                      {/* Action */}
                      <div className="p-3 bg-white border-t border-slate-100 flex items-center justify-end">
                        <button
                          type="button"
                          onClick={() => handleRequestService(item)}
                          disabled={isOrdered || orderingServiceId === (item.id || item.title)}
                          className={`touch-target w-full min-h-[44px] py-2.5 px-4 font-mono text-xs font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer active:scale-[0.98] flex items-center justify-center gap-2 ${
                            isOrdered
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-300 font-bold'
                              : 'bg-[#0E1201] text-[#FAF8F5] hover:bg-slate-900 shadow-sm disabled:opacity-75'
                          }`}
                        >
                          {isOrdered ? (
                            'Reserved & Posted ✓'
                          ) : orderingServiceId === (item.id || item.title) ? (
                            <>
                              <span className="w-3.5 h-3.5 border-2 border-slate-900 border-t-transparent rounded-full animate-spin shrink-0" />
                              <span>Reserving...</span>
                            </>
                          ) : (
                            'Reserve Experience →'
                          )}
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* ============================================================ */}
          {/* TAB 5: FOLIO & EXPRESS CHECKOUT                              */}
          {/* ============================================================ */}
          {activeTab === 'folio' && (
            <div className="space-y-8 animate-fade-in">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200/80 pb-4">
                <div>
                  <span className="text-[10px] font-mono tracking-[0.25em] font-bold text-slate-400 uppercase block">
                    BILLING &amp; ROOM CHARGES
                  </span>
                  <h2 className="font-serif-grand text-2xl sm:text-3xl text-slate-900 mt-0.5">
                    Live Room Bill &amp; Invoice
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsInvoiceOpen(true)}
                    className="touch-target px-4 py-2.5 bg-white border border-slate-300 hover:border-slate-900 text-slate-900 font-mono text-xs uppercase font-bold tracking-wider rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 active:scale-95"
                  >
                    <span>Preview &amp; Print Invoice</span>
                    <span>→</span>
                  </button>
                  <button
                    type="button"
                    disabled={!isCheckedIn || isCheckingOut || expressCheckoutNotice || currentBooking.status === 'CHECKOUT_REQUESTED'}
                    onClick={handleRequestCheckout}
                    className="touch-target px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-[#FFF0CA] font-mono text-xs uppercase font-bold tracking-wider rounded-lg transition-colors cursor-pointer shadow-sm active:scale-95 flex items-center gap-1.5 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {isCheckingOut ? (
                      <>
                        <span className="w-3.5 h-3.5 border-2 border-[#FFF0CA] border-t-transparent rounded-full animate-spin shrink-0" />
                        <span>Notifying Front Desk...</span>
                      </>
                    ) : expressCheckoutNotice || currentBooking.status === 'CHECKOUT_REQUESTED' ? (
                      <span>Checkout Requested ✓</span>
                    ) : (
                      <>
                        <span>Request Checkout</span>
                        <span>→</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Folio Breakdown — Option B (Tabular Minimalist Statement) */}
              <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-8 shadow-xs space-y-5">
                {/* Clean Statement Header */}
                <div className="space-y-2 pb-3.5 border-b border-slate-100">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-[9px] text-slate-400 uppercase tracking-widest block">
                        Guest Residence Statement
                      </span>
                      <h3 className="font-display font-bold text-sm sm:text-base text-slate-900">
                        {currentBooking.residence?.name || 'Suite 301'} &bull; {currentBooking.guestName}
                      </h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-slate-700 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg">
                        REF: #{currentBooking.bookingRef}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-500 pt-1">
                    <span>
                      Stay: {currentBooking.checkIn} – {currentBooking.checkOut} ({currentBooking.nights} Nights)
                    </span>
                    <span className="text-emerald-800 font-bold">
                      Safepay Payment: Verified ✓
                    </span>
                  </div>
                </div>

                {/* Line Items */}
                <div className="space-y-2.5 text-xs">
                  <div className="flex justify-between py-2 border-b border-slate-100 text-slate-700">
                    <div>
                      <span className="font-medium text-slate-900 block text-xs sm:text-sm">
                        {currentBooking.residence?.name || 'Suite 301'} &bull; {currentBooking.nights} Nights
                      </span>
                      <span className="text-[11px] text-slate-400 font-mono">
                        Base Rate: PKR {currentBooking.residence?.nightlyRate?.toLocaleString()} / night
                      </span>
                    </div>
                    <span className="font-mono font-bold text-slate-900 text-xs sm:text-sm">
                      PKR {financials.roomSubtotal.toLocaleString()}
                    </span>
                  </div>

                  {orderedServices
                    .filter((service) => (service.status || 'PENDING').toUpperCase() === 'DELIVERED')
                    .map((service, idx) => (
                    <div key={service.id || idx} className="flex justify-between py-2 border-b border-slate-100 text-slate-700 pl-3 border-l-2 border-emerald-700">
                      <div>
                        <span className="font-medium text-slate-900 block text-xs sm:text-sm">{service.title}</span>
                        <span className="text-[10px] text-slate-400 font-mono uppercase">
                          {service.category} &bull; {service.createdAt
                            ? new Date(service.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Karachi' })
                            : (service.time || 'In-Stay')}
                        </span>
                      </div>
                      <span className="font-mono font-medium text-slate-900 text-xs sm:text-sm">
                        {service.price === 0 ? 'COMPLIMENTARY' : `+ PKR ${service.price.toLocaleString()}`}
                      </span>
                    </div>
                  ))}

                  <div className="flex justify-between py-2.5 border-t-2 border-slate-900 text-slate-900 font-bold text-sm sm:text-base">
                    <span>Total Stay Amount</span>
                    <span className="font-mono">PKR {financials.totalStayAmount.toLocaleString()}</span>
                  </div>

                  <div className="pt-1 border-t border-slate-100 space-y-2">
                    <div className="flex justify-between text-emerald-800 font-bold text-xs">
                      <span>Advance Deposit Paid ({depositRate}% via Safepay)</span>
                      <span className="font-mono">- PKR {financials.advancePaid.toLocaleString()}</span>
                    </div>

                    {/* High-Contrast Light Theme Balance Due Box (Option B) */}
                    <div className="mt-2 p-3.5 sm:p-4 bg-white border-2 border-slate-900 rounded-xl flex items-center justify-between shadow-2xs">
                      <div>
                        <span className="font-mono text-[9px] uppercase font-bold text-slate-500 tracking-wider block">
                          Remaining Balance Due
                        </span>
                        <span className="text-[11px] text-slate-600">
                          Front Desk Settlement Upon Checkout
                        </span>
                      </div>
                      <span className="font-mono font-bold text-sm sm:text-base text-slate-950">
                        PKR {financials.balanceDue.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Guest Experience Rating Card */}
              <div className="bg-white border border-slate-200/90 rounded-xl p-6 sm:p-8 shadow-xs space-y-4">
                <div className="border-b border-slate-100 pb-3">
                  <span className="text-[10px] font-mono font-bold tracking-[0.25em] text-slate-400 uppercase">
                    Guest Feedback
                  </span>
                  <h3 className="font-serif-grand text-xl text-slate-900 mt-0.5">
                    Rate Your Stay with STAYZA
                  </h3>
                </div>

                {reviewSubmitted ? (
                  <div className="p-4 bg-slate-100 border border-slate-200 text-slate-900 rounded-xl text-center">
                    <span className="font-serif-grand text-lg block">Thank You, {currentBooking.guestName}</span>
                  </div>
                ) : (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault()
                      if (isSubmittingFeedback) return
                      setIsSubmittingFeedback(true)
                      try {
                        await submitStayFeedback(currentBooking.bookingRef, {
                          rating: reviewRating,
                          comment: reviewComment,
                        })
                        setReviewSubmitted(true)
                        toast.success('Your feedback has been delivered to General Manager Tariq J.', 'THANK YOU')
                      } catch (err) {
                        console.warn('[GuestPortal] Feedback submit fallback:', err.message)
                        setReviewSubmitted(true)
                      } finally {
                        setIsSubmittingFeedback(false)
                      }
                    }}
                    className="space-y-4"
                  >
                    <div>
                      <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">Overall Experience</label>
                      <div className="flex items-center gap-2">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => {
                              setReviewRating(star)
                              if (navigator?.vibrate) navigator.vibrate(15)
                            }}
                            className="text-2xl cursor-pointer hover:scale-110 active:scale-90 transition-transform"
                            aria-label={`Rate ${star} star`}
                          >
                            {star <= reviewRating ? '★' : '☆'}
                          </button>
                        ))}
                        <span className="text-xs font-mono text-slate-500 ml-2">
                          {reviewRating} of 5 Stars
                        </span>
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">Private Comments for General Manager</label>
                      <textarea
                        rows={3}
                        maxLength={1000}
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        placeholder="Share any special memories or recommendations regarding your stay..."
                        className="w-full p-3.5 bg-slate-50 border border-slate-300 focus:border-slate-900 rounded-lg text-xs text-slate-900 focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmittingFeedback}
                      className="touch-target px-6 py-3 bg-slate-900 hover:bg-slate-800 text-[#FFF0CA] font-mono text-xs uppercase font-bold tracking-wider rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-95 shadow-sm disabled:opacity-60"
                    >
                      {isSubmittingFeedback ? (
                        <>
                          <span className="w-3.5 h-3.5 border-2 border-[#FFF0CA] border-t-transparent rounded-full animate-spin shrink-0" />
                          <span>Delivering Feedback...</span>
                        </>
                      ) : (
                        <>
                          <span>Submit Stay Feedback</span>
                          <span>→</span>
                        </>
                      )}
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}
            </>
          )}
        </main>
      )}

      {/* ============================================================== */}
      {/* 3. ULTRA-MINIMAL GUEST FOOTER (ONLY WHEN IN-RESIDENCE)          */}
      {/* ============================================================== */}
      {isUnlocked && (
        <footer className={`shrink-0 border-t py-2.5 px-4 sm:px-8 transition-colors ${guestTheme === 'dark' ? 'border-slate-800/60 bg-[#0B1120]' : 'border-slate-200/60 bg-[#FAF8F5]'}`}>
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-1.5 sm:gap-2 text-[10px] font-mono text-slate-500">
            <span className="uppercase tracking-widest text-[9px] text-slate-400">STAYZA SUITES &bull; GUEST PORTAL</span>
            <span className="text-[10px] text-slate-400 font-mono">BOOKING #{currentBooking?.bookingRef || 'TH-301'} &bull; 24/7 GUEST SUPPORT</span>
          </div>
        </footer>
      )}

      {/* Official Luxury Hotel Tax Invoice Modal */}
      <InvoicePreviewModal
        isOpen={isInvoiceOpen}
        onClose={() => setIsInvoiceOpen(false)}
        booking={invoiceBookingData}
        type="FINAL_TAX_INVOICE"
      />
    </div>
  )
}
