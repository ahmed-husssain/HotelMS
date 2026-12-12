import React, { useState, useEffect, useMemo, useRef } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import BrandLogo from '../components/BrandLogo'
import { RESIDENCES, SUITE_CAPACITIES } from '../data/residences'
import { useAuth } from '../context/AuthContext'
import { useHotelData } from '../context/HotelDataContext'
import {
  buildPublicResidences,
  getCachedPublicRooms,
  setCachedPublicRooms,
} from '../utils/residenceCatalog'
import { validateEmailDomain } from '../utils/emailValidation'
import StayDatesForm from '../components/booking/StayDatesForm'
import GuestInfoForm from '../components/booking/GuestInfoForm'
import ExtraServices, { CONCIERGE_ADDONS } from '../components/booking/ExtraServices'
import BookingSummary from '../components/booking/BookingSummary'
import SafepayCheckoutModal from '../components/booking/SafepayCheckoutModal'
import {
  createCheckoutHold,
  createPaymentSession,
  cancelPaymentSession,
  fetchPublicRooms,
  fetchRoomQuote,
  fetchRoomDetails,
  fetchAllBookedRanges,
} from '../services/api'

export default function BookingPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { currentUser } = useAuth()
  const { systemSettings } = useHotelData()
  const [initialCache] = useState(() => getCachedPublicRooms())
  const [publicRooms, setPublicRooms] = useState(() => initialCache || [])
  const [hasLoadedRemote, setHasLoadedRemote] = useState(() => Boolean(initialCache))
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(() => !initialCache)
  const [isSuiteLocked, setIsSuiteLocked] = useState(false)
  const [liveDepositRate, setLiveDepositRate] = useState(null)

  useEffect(() => {
    let isCurrent = true
    fetchPublicRooms()
      .then((res) => {
        if (!isCurrent) return
        const list = res?.rooms || res?.data || (Array.isArray(res) ? res : [])
        if (Array.isArray(list)) {
          setCachedPublicRooms(list)
          setPublicRooms(list)
          setHasLoadedRemote(true)
        }
      })
      .catch(() => {})
      .finally(() => {
        if (isCurrent) setIsLoadingCatalog(false)
      })
    return () => {
      isCurrent = false
    }
  }, [])

  // Strictly use public non-maintenance catalog (never bleed Admin contextRooms into public booking)
  const allSuites = useMemo(() => {
    if (isLoadingCatalog) return []
    return buildPublicResidences(publicRooms, { hasLoadedRemote })
  }, [isLoadingCatalog, hasLoadedRemote, publicRooms])

  // 1. Resolve Active Suite (?room=SC-301, ?room=301, ?room=HZ-101, etc.)
  const roomParam = searchParams.get('room')
  const selectedResidence = useMemo(() => {
    if (!roomParam) return allSuites[0] || RESIDENCES[0]
    const match = allSuites.find(
      (r) => r.roomNumber === roomParam || r.displayNumber === roomParam || r.id === roomParam
    )
    return match || allSuites[0] || RESIDENCES[0]
  }, [roomParam, allSuites])

  // 2. Real Stay Parameters (Dates & Nights)
  const getTomorrowStr = () => {
    const d = new Date()
    d.setDate(d.getDate() + 1)
    return d.toISOString().split('T')[0]
  }
  const getDefaultCheckoutStr = () => {
    const d = new Date()
    d.setDate(d.getDate() + 4)
    return d.toISOString().split('T')[0]
  }

  const [checkInDate, setCheckInDate] = useState(getTomorrowStr)
  const [checkOutDate, setCheckOutDate] = useState(getDefaultCheckoutStr)
  const [guestCount, setGuestCount] = useState(2)
  const [selectedAddons, setSelectedAddons] = useState([])

  // Cancellation return handling
  const isCancelled = searchParams.get('cancelled') === 'true'
  const cancelledRef = searchParams.get('ref')
  const [showCancelledBanner, setShowCancelledBanner] = useState(isCancelled)

  useEffect(() => {
    if (isCancelled && cancelledRef) {
      cancelPaymentSession(cancelledRef).catch(() => {})
      setIsAvailable(true)
    }
  }, [isCancelled, cancelledRef])

  const nights = useMemo(() => {
    const d1 = new Date(checkInDate)
    const d2 = new Date(checkOutDate)
    const diff = Math.round((d2 - d1) / (1000 * 60 * 60 * 24))
    return Math.max(1, isNaN(diff) ? 1 : diff)
  }, [checkInDate, checkOutDate])

  const handleQuickNights = (n) => {
    const d1 = new Date(checkInDate || getTomorrowStr())
    const d2 = new Date(d1)
    d2.setDate(d2.getDate() + n)
    setCheckOutDate(d2.toISOString().split('T')[0])
  }

  // 3. Live Availability Verification against MongoDB
  const [isAvailable, setIsAvailable] = useState(true)
  const [isCheckingAvailability, setIsCheckingAvailability] = useState(false)
  const [bookedRanges, setBookedRanges] = useState([])
  const [allBookedRanges, setAllBookedRanges] = useState({})
  const [scheduleModalRoom, setScheduleModalRoom] = useState(null)

  // Load booked date ranges across all 18 suites once on mount (zero PII)
  useEffect(() => {
    let isCurrent = true
    fetchAllBookedRanges()
      .then((res) => {
        if (isCurrent && res?.success && res?.data) {
          setAllBookedRanges(res.data)
        }
      })
      .catch(() => {})
    return () => {
      isCurrent = false
    }
  }, [])

  // Load upcoming booked ranges for the active suite and auto-continue dates after booked blocks
  useEffect(() => {
    let isCurrent = true
    const loadSuiteRanges = async () => {
      if (!selectedResidence?.roomNumber) return
      setIsSuiteLocked(false)
      try {
        const res = await fetchRoomDetails(selectedResidence.roomNumber)
        if (isCurrent && res?.data?.room?.status === 'MAINTENANCE') {
          setIsSuiteLocked(true)
          setIsAvailable(false)
        }
        if (isCurrent && res?.data?.bookedRanges) {
          const ranges = res.data.bookedRanges
          setBookedRanges(ranges)

          // If current dates overlap any booked range, continue from the day AFTER the booked range ends (e.g. booked 8-11 -> start 12-15)
          if (ranges.length > 0 && checkInDate && checkOutDate) {
            const sorted = ranges
              .map((r) => ({
                start: String(r.checkInDate || r.checkIn || '').slice(0, 10),
                end: String(r.checkOutDate || r.checkOut || '').slice(0, 10),
              }))
              .filter((r) => r.start && r.end)
              .sort((a, b) => a.start.localeCompare(b.start))

            const overlapsCurrent = sorted.some((r) => r.start <= checkOutDate && r.end >= checkInDate)
            if (overlapsCurrent) {
              const addDays = (ymd, days) => {
                const d = new Date(`${ymd}T12:00:00Z`)
                d.setUTCDate(d.getUTCDate() + days)
                return d.toISOString().split('T')[0]
              }
              let nextIn = checkInDate
              for (const r of sorted) {
                const nextInPlus1 = addDays(nextIn, 1)
                if (r.start <= nextInPlus1 && r.end >= nextIn) {
                  nextIn = addDays(r.end, 1)
                }
              }
              let nextOut = addDays(nextIn, 3)
              const blockingAfter = sorted.find((r) => r.start > nextIn && r.start <= nextOut)
              if (blockingAfter) {
                nextOut = addDays(blockingAfter.start, -1)
              }
              setCheckInDate(nextIn)
              setCheckOutDate(nextOut)
            }
          }
        }
      } catch (err) {
        console.warn('[Booking] Could not fetch booked ranges:', err.message)
      }
    }
    loadSuiteRanges()
    return () => {
      isCurrent = false
    }
  }, [selectedResidence?.roomNumber])

  useEffect(() => {
    let isCurrent = true
    const checkLiveAvail = async () => {
      if (!selectedResidence?.roomNumber || !checkInDate || !checkOutDate) return
      setIsCheckingAvailability(true)
      try {
        const quoteRes = await fetchRoomQuote(
          selectedResidence.roomNumber,
          new Date(checkInDate).toISOString(),
          new Date(checkOutDate).toISOString()
        )
        if (isCurrent && quoteRes?.data) {
          setIsAvailable(quoteRes.data.isAvailable !== false)
          if (quoteRes.data.suite?.status === 'MAINTENANCE') {
            setIsSuiteLocked(true)
          }
          if (quoteRes.data.pricing?.advancePercent !== undefined) {
            setLiveDepositRate(quoteRes.data.pricing.advancePercent)
          }
        }
      } catch (err) {
        console.warn('[Booking] Live availability check notice:', err.message)
        if (isCurrent) setIsAvailable(false)
      } finally {
        if (isCurrent) setIsCheckingAvailability(false)
      }
    }

    const timer = setTimeout(checkLiveAvail, 300)
    return () => {
      isCurrent = false
      clearTimeout(timer)
    }
  }, [selectedResidence?.roomNumber, checkInDate, checkOutDate])

  // 4. Guest Information
  useEffect(() => {
    const max = selectedResidence?.maxGuests || 4
    if (guestCount > max) {
      setGuestCount(max)
    }
  }, [selectedResidence?.maxGuests, guestCount])

  const [guestDossier, setGuestDossier] = useState(() => ({
    fullName: currentUser?.name || '',
    email: currentUser?.email || '',
    phone: currentUser?.phone || '',
    identificationNumber: '',
    specialRequests: '',
    password: '',
  }))

  const [formErrors, setFormErrors] = useState({})
  const [touchedFields, setTouchedFields] = useState({})
  const [isSuitePickerOpen, setIsSuitePickerOpen] = useState(false)
  const [suitePickerLocation, setSuitePickerLocation] = useState('ALL')
  const desktopPickerRef = useRef(null)
  const mobilePickerRef = useRef(null)

  // Outside click & Escape key dismiss listener for Suite Picker Dropdown (Zero modal overlay)
  useEffect(() => {
    if (!isSuitePickerOpen) return
    const handleClickOutside = (e) => {
      const inDesktop = desktopPickerRef.current && desktopPickerRef.current.contains(e.target)
      const inMobile = mobilePickerRef.current && mobilePickerRef.current.contains(e.target)
      if (!inDesktop && !inMobile) {
        setIsSuitePickerOpen(false)
      }
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsSuitePickerOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isSuitePickerOpen])

  // Filtered suites by destination tab
  const filteredPickerSuites = useMemo(() => {
    if (suitePickerLocation === 'ALL') return allSuites
    const loc = suitePickerLocation.toLowerCase()
    return allSuites.filter((r) => {
      const city = (r.city || '').toLowerCase()
      const locId = (r.locationId || '').toLowerCase()
      if (loc === 'sindh') return locId.includes('sindh') || city.includes('karachi') || city.includes('sindh')
      return locId.includes(loc) || city.includes(loc)
    })
  }, [suitePickerLocation, allSuites])

  const validateForm = () => {
    const errors = {}
    const nameTrimmed = (guestDossier.fullName || '').trim()
    if (!nameTrimmed || nameTrimmed.length < 2) {
      errors.fullName = 'Please enter your name'
    }

    const cnicDigits = (guestDossier.identificationNumber || '').replace(/\D/g, '')
    if (!cnicDigits) {
      errors.identificationNumber = 'CNIC / National ID is required'
    } else if (cnicDigits.length !== 13) {
      errors.identificationNumber = `13-digit CNIC required (${cnicDigits.length}/13 entered)`
    }

    const emailErr = validateEmailDomain(guestDossier.email)
    if (emailErr) {
      errors.email = emailErr
    }

    const phoneDigits = (guestDossier.phone || '').replace(/\D/g, '')
    if (!phoneDigits || phoneDigits.length < 10) {
      errors.phone = 'Please provide a valid mobile number (min. 10 digits)'
    } else if (phoneDigits.length > 15) {
      errors.phone = 'Phone number cannot exceed 15 digits'
    }

    // Password validation for new guests to ensure account creation succeeds
    if (!currentUser) {
      const pass = (guestDossier.password || '').trim()
      if (!pass) {
        errors.password = 'Password is required to create your guest account'
      } else if (pass.length < 6) {
        errors.password = 'Password must be at least 6 characters'
      }
    }

    setFormErrors(errors)
    return errors
  }

  // Auto-fill if user logs in
  useEffect(() => {
    if (currentUser) {
      setGuestDossier((prev) => ({
        ...prev,
        fullName: prev.fullName || currentUser.name || '',
        email: prev.email || currentUser.email || '',
        phone: prev.phone || currentUser.phone || '',
      }))
    }
  }, [currentUser])

  // 5. Processing & Safepay Gateway State
  const [isProcessing, setIsProcessing] = useState(false)
  const [activeCheckoutSession, setActiveCheckoutSession] = useState(null)
  const [duplicateBookingPrompt, setDuplicateBookingPrompt] = useState(null)

  const handleCancelHold = async () => {
    if (activeCheckoutSession?.bookingRef) {
      try {
        await cancelPaymentSession(activeCheckoutSession.bookingRef)
      } catch (err) {
        console.warn('[Booking] Hold release notice:', err.message)
      }
    }
    setActiveCheckoutSession(null)
    setIsAvailable(true)
  }

  const toggleAddon = (addonId) => {
    setSelectedAddons((prev) =>
      prev.includes(addonId) ? prev.filter((id) => id !== addonId) : [...prev, addonId]
    )
  }

  // 6. Zero-Trust Financial Calculations
  const addonTotal = useMemo(() => {
    return selectedAddons.reduce((sum, id) => {
      const item = CONCIERGE_ADDONS.find((a) => a.id === id)
      return sum + (item ? item.price : 0)
    }, 0)
  }, [selectedAddons])

  const suiteSubtotal = selectedResidence.nightlyRate * nights
  const netSubtotal = suiteSubtotal + addonTotal
  const depositRate = liveDepositRate ?? systemSettings?.depositRate ?? 30
  const totalValuation = netSubtotal
  const advanceDeposit = Math.round(totalValuation * (depositRate / 100))
  const remainingBalance = totalValuation - advanceDeposit

  // 7. Initiate 5-Minute Hold & Safepay 30% Advance Session
  const handleConfirmReservation = async (e, confirmDuplicate = false) => {
    if (e?.preventDefault) e.preventDefault()

    const errors = validateForm()
    setTouchedFields({
      fullName: true,
      identificationNumber: true,
      email: true,
      phone: true,
      password: true,
    })

    if (Object.keys(errors).length > 0) return
    if (nights > 7) {
      toast.error('Maximum stay is 7 nights per online reservation.', 'Date Limit')
      return
    }
    if (!isAvailable) return

    setIsProcessing(true)

    try {
      const arrival = new Date(checkInDate)
      const departure = new Date(checkOutDate)

      // 1. Create 5-minute pessimistic hold in MongoDB Atlas
      const holdRes = await createCheckoutHold({
        roomId: selectedResidence.roomNumber || selectedResidence.id,
        checkInDate: arrival.toISOString(),
        checkOutDate: departure.toISOString(),
        confirmDuplicate,
        guestDetails: {
          name: guestDossier.fullName,
          email: guestDossier.email,
          phone: guestDossier.phone,
          identificationNumber: guestDossier.identificationNumber,
          specialRequests: guestDossier.specialRequests,
          password: guestDossier.password || undefined,
        },
      })

      if (holdRes?.requiresDuplicateConfirmation) {
        setDuplicateBookingPrompt(holdRes.existingBooking || {})
        return
      }
      setDuplicateBookingPrompt(null)

      const finalBookingRef =
        holdRes?.data?.bookingReference ||
        `TH-${selectedResidence.roomNumber}-${Math.floor(1000 + Math.random() * 9000)}`

      // 2. Initiate Safepay 30% Advance Checkout Session
      // Safepay auto-appends ?order_id=...&tracker=... to redirect_url, so keep base clean
      const successUrl = `${window.location.origin}/payment/verify`
      const cancelUrl = `${window.location.origin}/reserve?room=${selectedResidence.roomNumber}&cancelled=true&ref=${finalBookingRef}`

      const sessionRes = await createPaymentSession(finalBookingRef, successUrl, cancelUrl)

      const trackerToken =
        sessionRes?.data?.trackerToken || `track_${finalBookingRef.toLowerCase()}_${Date.now()}`
      const checkoutUrl =
        sessionRes?.data?.checkoutUrl && sessionRes.data.checkoutUrl !== '#'
          ? sessionRes.data.checkoutUrl
          : `https://sandbox.api.getsafepay.com/checkout?env=sandbox&beacon=${trackerToken}&order_id=${encodeURIComponent(
              finalBookingRef
            )}&source=magento2&webhooks=true&redirect_url=${encodeURIComponent(
              successUrl
            )}&cancel_url=${encodeURIComponent(cancelUrl)}`

      const sessionData = {
        bookingRef: finalBookingRef,
        trackerToken,
        checkoutUrl,
        depositRate,
        advanceAmount: sessionRes?.data?.advanceAmount ?? advanceDeposit,
        totalAmount: totalValuation,
        currency: sessionRes?.data?.currency || 'PKR',
        roomNumber: selectedResidence.roomNumber,
        residence: selectedResidence,
        nights,
        guestDossier,
      }

      try {
        sessionStorage.setItem('stayza_checkout_session', JSON.stringify(sessionData))
      } catch {
        // Ignore storage exceptions
      }

      setActiveCheckoutSession(sessionData)
    } catch (apiErr) {
      console.error('[Booking] Hold creation failed:', apiErr.message)
      setIsAvailable(false)
      setFormErrors((prev) => ({
        ...prev,
        submit:
          apiErr.message ||
          'This suite is no longer available for the selected dates. Please choose another date or suite.',
      }))
    } finally {
      setIsProcessing(false)
    }
  }

  // Luxury Inline Suite Dropdown (anchored directly beneath trigger, zero modal backdrop)
  const renderSuiteDropdown = () => (
    <div
      data-lenis-prevent="true"
      className="absolute right-0 top-full mt-2 w-[340px] sm:w-[420px] max-w-[calc(100vw-2rem)] bg-white border border-slate-200/90 shadow-2xl rounded-2xl z-40 overflow-hidden flex flex-col max-h-[480px] animate-fade-in"
      role="listbox"
      aria-label="Select Suite"
    >
      {/* Header with Title and close button */}
      <div className="px-4 py-3 bg-slate-50/90 backdrop-blur-xs font-mono text-[10px] text-slate-500 uppercase tracking-widest font-bold flex justify-between items-center shrink-0 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <span>Select Suite ({allSuites.length} Available)</span>
        </div>
        <button
          type="button"
          onClick={() => setIsSuitePickerOpen(false)}
          className="w-6 h-6 rounded-full hover:bg-slate-200/70 flex items-center justify-center text-slate-400 hover:text-slate-900 text-sm font-bold cursor-pointer transition-colors"
          aria-label="Close suite selector"
        >
          &times;
        </button>
      </div>

      {/* Destination Filter Tabs */}
      <div className="flex items-center gap-1 px-3 py-2 bg-white border-b border-slate-100 overflow-x-auto shrink-0 no-scrollbar">
        {[
          { id: 'ALL', label: 'All', count: allSuites.length },
          { id: 'Sindh', label: 'Sindh', count: allSuites.filter((r) => (r.locationId || '').includes('sindh') || (r.city || '').toLowerCase().includes('karachi') || (r.city || '').toLowerCase().includes('sindh')).length },
          { id: 'Hunza', label: 'Hunza', count: allSuites.filter((r) => (r.locationId || '').includes('hunza') || (r.city || '').toLowerCase().includes('hunza')).length },
          { id: 'Lahore', label: 'Lahore', count: allSuites.filter((r) => (r.locationId || '').includes('lahore') || (r.city || '').toLowerCase().includes('lahore')).length },
          { id: 'Murree', label: 'Murree', count: allSuites.filter((r) => (r.locationId || '').includes('murree') || (r.city || '').toLowerCase().includes('murree')).length },
        ].map((tab) => {
          const isActive = suitePickerLocation === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSuitePickerLocation(tab.id)}
              className={`px-2.5 py-1 rounded-full text-[10px] font-mono whitespace-nowrap transition-all cursor-pointer ${
                isActive
                  ? 'bg-[#0F172A] text-white font-bold shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label} ({tab.count})
            </button>
          )
        })}
      </div>

      {/* Suite Options List */}
      <div
        data-lenis-prevent="true"
        className="overflow-y-auto overscroll-contain divide-y divide-slate-100 flex-1 touch-pan-y"
      >
        {filteredPickerSuites.map((res) => {
          const isSelected = res.roomNumber === selectedResidence.roomNumber
          const thumb = res.detailImage || res.gallery?.[0]?.url
          const cap = SUITE_CAPACITIES[res.roomNumber]
          const roomRanges = allBookedRanges[res.roomNumber] || []
          const selStart = checkInDate ? new Date(`${checkInDate}T00:00:00`) : null
          const selEnd = checkOutDate ? new Date(`${checkOutDate}T00:00:00`) : null
          const clashesSelected = Boolean(
            selStart &&
              selEnd &&
              roomRanges.some((r) => {
                const rStart = new Date(r.checkInDate)
                const rEnd = new Date(r.checkOutDate)
                return rStart < selEnd && rEnd > selStart
              })
          )
          return (
            <div
              key={res.id}
              role="button"
              tabIndex={0}
              onClick={() => {
                setSearchParams({ room: res.roomNumber })
                setIsSuitePickerOpen(false)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  if (e?.preventDefault) e.preventDefault()
                  setSearchParams({ room: res.roomNumber })
                  setIsSuitePickerOpen(false)
                }
              }}
              className={`w-full text-left px-3.5 py-3 flex items-center justify-between text-xs transition-colors cursor-pointer gap-3 ${
                isSelected ? 'bg-slate-200/75 border-l-4 border-l-slate-900 text-slate-900' : 'hover:bg-slate-50 text-slate-800'
              }`}
            >
              <img
                src={thumb}
                alt={res.name}
                width="52"
                height="52"
                loading="lazy"
                decoding="async"
                className="w-13 h-13 rounded-xl object-cover shrink-0 border border-slate-200/60 shadow-xs"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-mono font-bold uppercase text-[11px] text-slate-900">
                    Suite {res.roomNumber}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    &bull; {res.city}
                  </span>
                  {clashesSelected ? (
                    <span className="px-1.5 py-0.5 rounded-[3px] text-[9px] font-mono font-bold uppercase bg-rose-50 text-rose-700 border border-rose-200">
                      Booked for Your Dates
                    </span>
                  ) : roomRanges.length === 0 ? (
                    <span className="px-1.5 py-0.5 rounded-[3px] text-[9px] font-mono font-semibold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                      Available
                    </span>
                  ) : null}
                </div>
                <span className="text-[12px] block truncate font-medium mt-0.5 text-slate-900">
                  {res.name}
                </span>
                <div className="flex items-center justify-between mt-1 gap-2 flex-wrap">
                  <span className="text-[10px] font-mono font-semibold text-emerald-700">
                    PKR {res.nightlyRate?.toLocaleString()} / night
                  </span>
                  <div className="flex items-center gap-1.5">
                    {roomRanges.length > 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setScheduleModalRoom({
                            roomNumber: res.roomNumber,
                            name: res.name,
                            ranges: roomRanges,
                          })
                        }}
                        className="text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 cursor-pointer transition-colors"
                      >
                        Booked Dates ({roomRanges.length})
                      </button>
                    )}
                    {(res.maxGuests || cap?.total) && (
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                        Up to {res.maxGuests || cap?.total} Guests
                      </span>
                    )}
                  </div>
                </div>
              </div>
              {isSelected && (
                <div className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs shrink-0">
                  ✓
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-slate-900 font-sans-clean antialiased selection:bg-emerald-100 selection:text-emerald-950 pb-32 lg:pb-20 overflow-x-hidden">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-[#FAF8F5]/90 backdrop-blur-md border-b border-slate-200/60 px-4 sm:px-8 lg:px-12 py-3.5 flex items-center justify-between">
        <Link
          to="/"
          className="group inline-flex items-center gap-1.5 sm:gap-2 text-xs font-mono tracking-wider text-slate-600 hover:text-slate-950 uppercase transition-colors"
        >
          <span className="transition-transform group-hover:-translate-x-1">&larr;</span>
          <span className="hidden sm:inline">Return to </span>
          <span>Suites</span>
        </Link>

        <BrandLogo variant="wordmark" theme="dark" size="sm" />

        <div className="text-[11px] font-mono text-slate-700 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-full font-medium">
          Suite {selectedResidence.roomNumber} &bull; Guaranteed Rate
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 py-6 sm:py-8 lg:py-10">
        {/* Cancelled Notice Banner */}
        {showCancelledBanner && (
          <div className="mb-6 p-4 bg-amber-50 border border-amber-200/90 rounded-xl flex items-center justify-between text-xs text-amber-950 shadow-xs animate-in fade-in duration-300">
            <div className="flex items-center gap-3">
              <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
              <span>
                <strong>Reservation Hold Released:</strong> Checkout was cancelled on Safepay. No charges were made, and your temporary hold on Suite {selectedResidence.roomNumber} has been released.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowCancelledBanner(false)}
              className="text-amber-800 hover:text-amber-950 font-bold px-2 py-1 cursor-pointer text-sm"
              aria-label="Dismiss notice"
            >
              &times;
            </button>
          </div>
        )}

        {/* Maintenance Lock Guard Banner */}
        {isSuiteLocked && (
          <div className="mb-6 p-4 bg-rose-50 border border-rose-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-rose-950 shadow-xs">
            <div className="flex items-center gap-3">
              <span className="w-2 h-2 rounded-full bg-rose-600 shrink-0" />
              <span>
                <strong>Suite Unavailable:</strong> Suite {selectedResidence.roomNumber} is currently locked for maintenance and cannot be booked. Please switch to another available suite.
              </span>
            </div>
            <Link
              to="/suites"
              className="px-3 py-1.5 bg-rose-900 text-white rounded-lg font-mono text-[10px] font-bold uppercase tracking-wider shrink-0 text-center"
            >
              Browse Available Suites
            </Link>
          </div>
        )}

        {/* Mobile Suite Anchor Banner (< md: Compact Visual Showcase) */}
        <div ref={mobilePickerRef} className="md:hidden relative mb-6">
          <div className="p-3 bg-white rounded-xl border border-[#E5DFD5] shadow-xs flex items-center gap-3">
            <img
              src={
                selectedResidence.detailImage ||
                selectedResidence.gallery?.[0]?.url ||
                'https://res.cloudinary.com/v1rl3ras/image/upload/v1795019369/hotel-suites/suite-301/suite-301-bedroom.webp'
              }
              alt={selectedResidence.name}
              loading="lazy"
              decoding="async"
              width="64"
              height="64"
              className="w-16 h-16 rounded-lg object-cover shrink-0 border border-slate-100"
            />
            <div className="flex-1 min-w-0">
              <span className="text-[9px] font-mono uppercase tracking-wider text-slate-500 font-bold block truncate">
                {selectedResidence.tier || 'Luxury Residence'}
              </span>
              <h2 className="font-serif-grand font-bold text-sm text-slate-900 truncate">
                Suite {selectedResidence.roomNumber} &bull; {selectedResidence.name}
              </h2>
              <div className="flex items-center justify-between mt-1">
                <span className="font-mono text-[11px] text-slate-600 font-medium">
                  PKR {selectedResidence.nightlyRate.toLocaleString()} <span className="text-[9px] text-slate-400">/night</span>
                </span>
                <button
                  type="button"
                  onClick={() => setIsSuitePickerOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-[10px] font-mono text-emerald-800 font-bold hover:underline cursor-pointer"
                  aria-expanded={isSuitePickerOpen}
                >
                  <span>Switch Suite</span>
                  <svg className={`w-3 h-3 transition-transform ${isSuitePickerOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
          {isSuitePickerOpen && renderSuiteDropdown()}
        </div>

        {/* Desktop Page Header & Suite Switcher (hidden md:flex — 100% Intact) */}
        <div className="hidden md:flex mb-8 border-b border-slate-200/80 pb-5 flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="text-[11px] font-mono tracking-[0.2em] font-extrabold text-emerald-900 uppercase block mb-1">
              {selectedResidence.locationName || 'Stayza Suites'} &bull; SUITE {selectedResidence.roomNumber}
            </span>
            <h1 className="font-serif-grand text-2xl sm:text-4xl lg:text-5xl font-bold text-slate-900 tracking-tight">
              {selectedResidence.name}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-mono mt-1">
              PKR {selectedResidence.nightlyRate.toLocaleString()} / Night &bull; {selectedResidence.city || 'Pakistan'}
            </p>
          </div>

          {/* Suite Switcher Dropdown (Anchored Inline — Zero Modal Overlay) */}
          <div ref={desktopPickerRef} className="relative self-start md:self-end">
            <button
              type="button"
              onClick={() => setIsSuitePickerOpen((prev) => !prev)}
              className="inline-flex items-center gap-2.5 px-4 py-2.5 bg-white hover:bg-slate-50 border border-slate-300 hover:border-slate-900 rounded-full text-xs font-mono tracking-wider text-slate-800 hover:text-slate-950 shadow-xs transition-all cursor-pointer min-h-[44px] group"
              aria-expanded={isSuitePickerOpen}
              aria-haspopup="listbox"
            >
              <svg className="w-3.5 h-3.5 text-slate-500 group-hover:text-slate-900 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
              </svg>
              <span className="font-semibold uppercase tracking-wide">Switch Suite</span>
              <span className="text-[11px] text-slate-400 group-hover:text-slate-600 font-normal">
                &bull; {allSuites.length} Available
              </span>
              <svg
                className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${isSuitePickerOpen ? 'rotate-180 text-slate-900' : ''}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2.5"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {/* Anchored Inline Dropdown */}
            {isSuitePickerOpen && renderSuiteDropdown()}
          </div>
        </div>

        {/* 2-Column Responsive Layout */}
        <form onSubmit={handleConfirmReservation} className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Column (7 cols): The 3-Step Booking Journey */}
          <div className="lg:col-span-7 space-y-8">
            <StayDatesForm
              checkInDate={checkInDate}
              setCheckInDate={setCheckInDate}
              checkOutDate={checkOutDate}
              setCheckOutDate={setCheckOutDate}
              nights={nights}
              onQuickNights={handleQuickNights}
              guestCount={guestCount}
              setGuestCount={setGuestCount}
              isAvailable={isAvailable}
              isCheckingAvailability={isCheckingAvailability}
              roomNumber={selectedResidence.roomNumber}
              bookedRanges={bookedRanges}
              residence={selectedResidence}
            />

            <GuestInfoForm
              guestDossier={guestDossier}
              setGuestDossier={setGuestDossier}
              currentUser={currentUser}
              errors={formErrors}
              touched={touchedFields}
              setTouched={setTouchedFields}
            />

            <ExtraServices selectedAddons={selectedAddons} toggleAddon={toggleAddon} />
          </div>

          {/* Right Column (5 cols): Sticky Visual Order Ledger */}
          <div className="lg:col-span-5 lg:sticky lg:top-20">
            <BookingSummary
              selectedResidence={selectedResidence}
              nights={nights}
              suiteSubtotal={suiteSubtotal}
              addonTotal={addonTotal}
              totalValuation={totalValuation}
              advanceDeposit={advanceDeposit}
              remainingBalance={remainingBalance}
              isProcessing={isProcessing}
              isAvailable={isAvailable}
              checkInDate={checkInDate}
              checkOutDate={checkOutDate}
              depositRate={depositRate}
            />
          </div>
        </form>
      </main>

      {/* Clean Safepay Hosted Checkout Modal */}
      {activeCheckoutSession && (
        <SafepayCheckoutModal
          session={activeCheckoutSession}
          residence={selectedResidence}
          onCancel={handleCancelHold}
        />
      )}

      {/* Persistent Mobile Bottom Sticky Bar (< lg) */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-[#E5DFD5] px-4 py-3 flex items-center justify-between shadow-2xl z-40">
        <div className="min-w-0 pr-3">
          <span className="text-[9px] font-mono text-slate-500 font-bold uppercase tracking-wider block truncate">
            {depositRate}% Deposit Due Today
          </span>
          <span className="font-mono font-extrabold text-sm sm:text-base text-slate-900 block truncate">
            PKR {advanceDeposit.toLocaleString()}
          </span>
        </div>

        <button
          type="button"
          onClick={handleConfirmReservation}
          disabled={isProcessing || !isAvailable}
          className={`px-5 py-3 text-xs font-mono font-bold uppercase tracking-wider rounded-full shadow-lg flex items-center gap-2 cursor-pointer active:scale-95 transition-all shrink-0 ${
            !isAvailable
              ? 'bg-rose-100 text-rose-800 border border-rose-300 cursor-not-allowed'
              : isProcessing
              ? 'bg-slate-300 text-slate-600 cursor-wait'
              : 'bg-[#0F172A] hover:bg-slate-800 text-white'
          }`}
        >
          {isProcessing ? (
            <span>Securing Hold...</span>
          ) : !isAvailable ? (
            <span>Unavailable</span>
          ) : (
            <>
              <span>Pay {depositRate}% Deposit</span>
              <span>&rarr;</span>
            </>
          )}
        </button>
      </div>

      {/* Booked Dates Schedule Mini-Modal (Zero Clutter, Zero PII) */}
      {/* Overlapping Guest Booking Soft-Warning Modal */}
      {duplicateBookingPrompt && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setDuplicateBookingPrompt(null)}
        >
          <div
            className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1">
              <span className="font-mono text-[10px] uppercase tracking-widest text-amber-700 font-bold block">
                Existing Reservation Detected
              </span>
              <h3 className="font-serif-grand text-xl text-slate-900">
                You Already Have an Active Booking
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed pt-1">
                A reservation with your email or ID is already active for overlapping dates. Do you want to proceed and book an additional suite?
              </p>
            </div>

            <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs font-mono space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Existing Suite:</span>
                <span className="font-bold text-slate-900">{duplicateBookingPrompt.roomNumber || 'Suite'}</span>
              </div>
              {duplicateBookingPrompt.bookingReference && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Reference:</span>
                  <span className="font-bold text-slate-900">{duplicateBookingPrompt.bookingReference}</span>
                </div>
              )}
              {duplicateBookingPrompt.checkInDate && duplicateBookingPrompt.checkOutDate && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Dates:</span>
                  <span className="font-semibold text-slate-800">
                    {new Date(duplicateBookingPrompt.checkInDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                    {' - '}
                    {new Date(duplicateBookingPrompt.checkOutDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setDuplicateBookingPrompt(null)}
                className="flex-1 py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 font-mono text-xs font-bold uppercase tracking-wider rounded-xl cursor-pointer min-h-[44px]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleConfirmReservation(null, true)}
                disabled={isProcessing}
                className="flex-1 py-2.5 px-4 bg-[#0E1201] hover:bg-slate-900 text-[#FFF0CA] font-mono text-xs font-bold uppercase tracking-wider rounded-xl cursor-pointer min-h-[44px]"
              >
                Yes, Book Another
              </button>
            </div>
          </div>
        </div>
      )}
      {scheduleModalRoom && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setScheduleModalRoom(null)}
        >
          <div
            className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-widest text-amber-800 font-bold block">
                  Reserved Schedule &bull; Suite {scheduleModalRoom.roomNumber}
                </span>
                <h3 className="font-serif-grand text-lg font-bold text-slate-900 mt-0.5">
                  {scheduleModalRoom.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setScheduleModalRoom(null)}
                className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-mono text-xs font-bold flex items-center justify-center cursor-pointer shrink-0"
                aria-label="Close booked dates modal"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {scheduleModalRoom.ranges.map((r, idx) => {
                const start = new Date(r.checkInDate)
                const end = new Date(r.checkOutDate)
                const nightsCount = Math.max(1, Math.round((end - start) / 86400000))
                const fmt = (d) => d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
                return (
                  <div
                    key={idx}
                    className="p-3 bg-[#FAF8F5] border border-slate-200/80 rounded-xl flex items-center justify-between gap-2 font-mono text-xs"
                  >
                    <div>
                      <strong className="text-slate-900 block">
                        {fmt(start)} &ndash; {fmt(end)}
                      </strong>
                      <span className="text-[10px] text-slate-500">
                        {nightsCount} {nightsCount === 1 ? 'Night' : 'Nights'}
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold uppercase tracking-wider shrink-0">
                      Booked
                    </span>
                  </div>
                )
              })}
            </div>

            <button
              type="button"
              onClick={() => setScheduleModalRoom(null)}
              className="w-full py-2.5 bg-[#0E1201] hover:bg-slate-900 text-[#FFF0CA] font-mono text-xs font-bold uppercase tracking-wider rounded-xl cursor-pointer min-h-[44px]"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
