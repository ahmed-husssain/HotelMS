import React, { useState, useEffect, useRef } from 'react'
import { fetchAdminGuests } from '../../services/api'
import { useToast } from '../../context/ToastContext'
import { useHotelData } from '../../context/HotelDataContext'

const STAY_FILTERS = [
  { id: 'ALL', label: 'All Guests' },
  { id: 'STAYING_NOW', label: 'Staying Now (Checked-In)' },
  { id: 'CONFIRMED', label: 'Upcoming (Confirmed)' },
  { id: 'COMPLETED', label: 'Completed Stays' },
  { id: 'NO_STAYS', label: 'No Stays Yet' },
  { id: 'BALANCE_DUE', label: 'Balance Due' },
  { id: 'RETURNING_VIP', label: 'Returning / VIP' },
]

function matchesStayFilter(g, filterId) {
  switch (filterId) {
    case 'STAYING_NOW':
      return ['CHECKED_IN', 'CHECKOUT_REQUESTED'].includes(g.bookingStatus)
    case 'CONFIRMED':
      return g.bookingStatus === 'CONFIRMED'
    case 'COMPLETED':
      return (g.totalStays || 0) > 0 && !['CHECKED_IN', 'CHECKOUT_REQUESTED', 'CONFIRMED'].includes(g.bookingStatus)
    case 'NO_STAYS':
      return (g.totalStays || 0) === 0 && !g.suiteNumber
    case 'BALANCE_DUE':
      return Number(g.balanceDue || 0) > 0
    case 'RETURNING_VIP':
      return (g.totalStays || 0) >= 2 || Number(g.lifetimeSpend || 0) > 800000
    default:
      return true
  }
}

function getGuestStayBadge(g) {
  if (['CHECKED_IN', 'CHECKOUT_REQUESTED'].includes(g.bookingStatus)) {
    return { label: 'Staying Now', cls: 'bg-amber-100 text-amber-900 border-amber-200' }
  }
  if (g.bookingStatus === 'CONFIRMED') {
    return { label: 'Confirmed', cls: 'bg-blue-50 text-blue-800 border-blue-200' }
  }
  if ((g.totalStays || 0) > 0) {
    return { label: 'Completed Stay', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' }
  }
  return { label: 'No Stays Yet', cls: 'bg-slate-100 text-slate-600 border-slate-200' }
}

function formatStayDate(val, fallback) {
  if (!val) return fallback
  const d = new Date(val)
  if (Number.isNaN(d.getTime())) return String(val)
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

export default function GuestList() {
  const { showToast } = useToast()
  const { systemSettings } = useHotelData()
  const defaultDepositRate = systemSettings?.depositRate ?? 30
  const [guests, setGuests] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [tierFilter, setTierFilter] = useState('ALL')
  const [isTierOpen, setIsTierOpen] = useState(false)
  const tierRef = useRef(null)
  const [selectedGuest, setSelectedGuest] = useState(null)
  const [isProfileOpen, setIsProfileOpen] = useState(false)

  // Click-outside listener for custom tier dropdown
  useEffect(() => {
    function handleClickOutside(e) {
      if (tierRef.current && !tierRef.current.contains(e.target)) {
        setIsTierOpen(false)
      }
    }
    if (isTierOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      document.addEventListener('touchstart', handleClickOutside)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('touchstart', handleClickOutside)
    }
  }, [isTierOpen])

  const loadGuests = async () => {
    try {
      setLoading(true)
      const res = await fetchAdminGuests()
      if (res.success && Array.isArray(res.data) && res.data.length > 0) {
        setGuests(res.data)
      }
    } catch (err) {
      console.warn('[GuestList] Remote Atlas sync warning:', err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadGuests()
  }, [])

  // Lock body scroll when profile modal is open
  useEffect(() => {
    document.body.style.overflow = isProfileOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [isProfileOpen])

  // ESC key listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsProfileOpen(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const handleOpenProfile = (guest) => {
    setSelectedGuest(guest)
    setIsProfileOpen(true)
  }

  const handleCopyCode = (code) => {
    if (!code) return
    const clean = code.split('?')[0].split('&')[0]
    navigator.clipboard?.writeText(clean)
    showToast({
      type: 'success',
      title: 'Confirmation Code Copied',
      message: `Reservation code ${clean} copied to clipboard.`,
    })
  }

  const filteredGuests = guests.filter((g) => {
    if (!matchesStayFilter(g, tierFilter)) {
      return false
    }
    if (!searchQuery) return true
    const q = searchQuery.toLowerCase()
    return (
      g.name?.toLowerCase().includes(q) ||
      g.email?.toLowerCase().includes(q) ||
      g.phone?.toLowerCase().includes(q) ||
      g.suiteNumber?.toLowerCase().includes(q) ||
      g.activeReservationCode?.toLowerCase().includes(q)
    )
  })

  return (
    <div className="bg-white border border-slate-200/90 rounded-[2px] shadow-xs overflow-hidden">
      {/* 1. Header with Controls */}
      <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-serif-grand text-xl text-slate-900">Guest Profiles &amp; Stays</h3>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto">
          <input
            type="text"
            placeholder="Search by name, email, phone, code..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-900 w-full sm:w-64 min-h-[36px] shadow-2xs"
          />

          {/* Stay & Guest Status Filter Dropdown */}
          <div ref={tierRef} className="relative inline-block text-left">
            <button
              type="button"
              onClick={() => setIsTierOpen(!isTierOpen)}
              className="inline-flex items-center justify-between gap-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono transition-colors shadow-2xs min-h-[36px] cursor-pointer"
            >
              <span className="font-bold text-slate-900">
                {STAY_FILTERS.find((t) => t.id === tierFilter)?.label || 'All Guests'} ({guests.filter((g) => matchesStayFilter(g, tierFilter)).length})
              </span>
              <svg
                className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-150 shrink-0 ${
                  isTierOpen ? 'rotate-180 text-slate-900' : ''
                }`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {isTierOpen && (
              <div className="absolute left-0 mt-1.5 w-64 bg-white border border-slate-200/90 rounded-xl shadow-xl py-1 z-50 overflow-hidden text-xs font-mono">
                {STAY_FILTERS.map((filterOpt) => {
                  const isSelected = tierFilter === filterOpt.id
                  const count = guests.filter((g) => matchesStayFilter(g, filterOpt.id)).length
                  return (
                    <button
                      key={filterOpt.id}
                      type="button"
                      onClick={() => {
                        setTierFilter(filterOpt.id)
                        setIsTierOpen(false)
                      }}
                      className={`w-full text-left px-3.5 py-2 flex items-center justify-between transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-slate-900 text-[#FFF0CA] font-bold'
                          : 'text-slate-800 hover:bg-slate-100 font-medium'
                      }`}
                    >
                      <span>{filterOpt.label}</span>
                      <span className={`text-[10px] font-bold ${isSelected ? 'text-amber-300' : 'text-slate-400'}`}>
                        {count} {isSelected ? '✓' : ''}
                      </span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={loadGuests}
            disabled={loading}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-mono uppercase font-bold tracking-wider rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50 min-h-[36px]"
          >
            <span>{loading ? '...' : '↻ Refresh'}</span>
          </button>

          <span className="px-3 py-1.5 bg-slate-100 text-slate-700 text-xs font-mono font-bold rounded-lg whitespace-nowrap min-h-[36px] flex items-center">
            {filteredGuests.length} / {guests.length} Profiles
          </span>
        </div>
      </div>

      {/* 2. Guest Directory Table with zero scrollbars */}
      <div className="overflow-x-auto scrollbar-none no-scrollbar [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <table className="w-full min-w-[780px] text-left text-xs font-mono">
          <thead className="bg-slate-50 border-b border-slate-200/80 text-[10px] text-slate-500 uppercase tracking-wider">
            <tr>
              <th className="py-3 px-5 whitespace-nowrap">Guest Name</th>
              <th className="py-3 px-4 whitespace-nowrap">Contact Details</th>
              <th className="py-3 px-4 whitespace-nowrap">Loyalty Tier</th>
              <th className="py-3 px-4 whitespace-nowrap">Total Visits</th>
              <th className="py-3 px-4 whitespace-nowrap">Total Spent</th>
              <th className="py-3 px-4 whitespace-nowrap">Current / Active Suite</th>
              <th className="py-3 px-5 text-right whitespace-nowrap">Profile</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredGuests.map((g) => (
              <tr key={g.id} className="hover:bg-slate-50/80 transition-colors">
                <td className="py-3.5 px-5 font-bold text-slate-900">
                  {g.name}
                </td>
                <td className="py-3.5 px-4 text-slate-600">
                  <div>{g.email}</div>
                  <div className="text-[10px] text-slate-400">{g.phone}</div>
                </td>
                <td className="py-3.5 px-4 whitespace-nowrap">
                  <span className="px-2 py-0.5 bg-amber-100 text-amber-900 text-[10px] font-bold rounded whitespace-nowrap inline-block">
                    {g.tier || 'STANDARD GUEST'}
                  </span>
                </td>
                <td className="py-3.5 px-4 font-bold text-slate-800 whitespace-nowrap">
                  {g.totalStays ?? 0} {(g.totalStays ?? 0) === 1 ? 'Stay' : 'Stays'}
                </td>
                <td className="py-3.5 px-4 text-emerald-900 font-bold whitespace-nowrap">
                  PKR {(g.lifetimeSpend || 0).toLocaleString()}
                </td>
                <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`font-semibold ${!g.suiteNumber ? 'text-slate-400 italic font-normal' : ''}`}>
                      {g.suiteNumber || 'No Suite Booked'}
                    </span>
                    {(() => {
                      const badge = getGuestStayBadge(g)
                      return (
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase border ${badge.cls}`}>
                          {badge.label}
                        </span>
                      )
                    })()}
                  </div>
                  {g.activeReservationCode && (
                    <div className="text-[10px] text-slate-400 font-mono">
                      Ref: {g.activeReservationCode.split('?')[0].split('&')[0]}
                    </div>
                  )}
                </td>
                <td className="py-3.5 px-5 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleOpenProfile(g)}
                    className="px-3 py-1.5 bg-[#0E1201] hover:bg-slate-900 text-[#FFF0CA] text-[10px] font-mono uppercase font-bold tracking-wider rounded-[2px] transition-colors cursor-pointer"
                  >
                    View Details &rarr;
                  </button>
                </td>
              </tr>
            ))}
            {filteredGuests.length === 0 && (
              <tr>
                <td colSpan="7" className="py-8 text-center text-slate-400 font-mono text-xs">
                  No guest profiles match the search query "{searchQuery}".
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* 3. RICH GUEST PROFILE MODAL */}
      {isProfileOpen && selectedGuest && (
        <div
          data-lenis-prevent="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsProfileOpen(false)
          }}
          className="fixed inset-0 z-50 bg-slate-950/65 flex items-center justify-center p-4 cursor-pointer"
        >
          <div
            data-lenis-prevent="true"
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FAF8F5] border border-slate-300 rounded-[3px] shadow-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto p-6 sm:p-8 space-y-6 cursor-default"
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 bg-amber-100 text-amber-900 text-[10px] font-mono font-bold rounded">
                    {selectedGuest.tier || 'STANDARD GUEST'}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    ID: {selectedGuest.id}
                  </span>
                </div>
                <h3 className="font-serif-grand text-2xl text-slate-900">
                  {selectedGuest.name}
                </h3>
                <p className="text-xs font-mono text-slate-500">
                  {selectedGuest.email} &bull; {selectedGuest.phone}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsProfileOpen(false)}
                aria-label="Close guest profile"
                className="w-8 h-8 rounded-full hover:bg-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-900 text-lg cursor-pointer"
              >
                &times;
              </button>
            </div>

            {/* Section 1: Active Stay & Room Details (Tabular Ledger Format) */}
            <div className="bg-white border border-slate-200 rounded-[2px] font-mono text-xs overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border-b border-slate-200 px-4 py-2.5">
                <span className="text-[10px] uppercase font-bold tracking-wider text-slate-600">
                  Active Stay &amp; Room Assignment
                </span>
                {selectedGuest.activeReservationCode && (
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-slate-400 uppercase">Code:</span>
                    <strong className="text-slate-900 bg-white border border-slate-200 px-2 py-0.5 rounded-[2px] text-[11px]">
                      {selectedGuest.activeReservationCode.split('?')[0].split('&')[0]}
                    </strong>
                    <button
                      type="button"
                      onClick={() => handleCopyCode(selectedGuest.activeReservationCode)}
                      className="text-[10px] text-emerald-800 hover:text-emerald-950 hover:underline uppercase font-bold cursor-pointer px-1"
                    >
                      Copy
                    </button>
                  </div>
                )}
              </div>

              <div className="divide-y divide-slate-200">
                <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
                  <div className="px-4 py-3">
                    <span className="text-[10px] text-slate-400 block uppercase tracking-wider">Assigned Suite</span>
                    <strong className="text-slate-900 text-sm font-sans-clean block mt-0.5">
                      {selectedGuest.suiteNumber || 'No Suite Booked Yet'}
                    </strong>
                  </div>
                  <div className="px-4 py-3">
                    <span className="text-[10px] text-slate-400 block uppercase tracking-wider">Government ID / CNIC</span>
                    <strong className="text-slate-900 text-sm block mt-0.5">
                      {selectedGuest.cnic || 'Not Provided'}
                    </strong>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
                  <div className="px-4 py-3">
                    <span className="text-[10px] text-slate-400 block uppercase tracking-wider">Check-In</span>
                    <span className="text-slate-800 font-semibold block mt-0.5">
                      {formatStayDate(selectedGuest.checkInDate, '—')}
                    </span>
                  </div>
                  <div className="px-4 py-3">
                    <span className="text-[10px] text-slate-400 block uppercase tracking-wider">Check-Out</span>
                    <span className="text-slate-800 font-semibold block mt-0.5">
                      {selectedGuest.checkOutDate
                        ? `${formatStayDate(selectedGuest.checkOutDate, '—')} (${selectedGuest.numberOfNights || 1} ${(selectedGuest.numberOfNights || 1) === 1 ? 'Night' : 'Nights'})`
                        : '—'}
                    </span>
                  </div>
                </div>

                {/* Financial Split */}
                {(() => {
                  const advPct = selectedGuest.advancePercent || defaultDepositRate
                  const balPct = Math.max(0, 100 - advPct)
                  const total = Number(selectedGuest.totalStayAmount ?? 0)
                  const paid = Number(selectedGuest.advancePaid ?? Math.round((total * advPct) / 100))
                  const due = selectedGuest.balanceDue && Number(selectedGuest.balanceDue) > 0
                    ? Number(selectedGuest.balanceDue)
                    : Math.max(0, total - paid)
                  return (
                    <div className="grid grid-cols-3 divide-x divide-slate-200 text-center bg-slate-50/70">
                      <div className="px-3 py-3">
                        <span className="text-[9px] uppercase tracking-wider text-slate-500 block">Total Stay</span>
                        <strong className="text-slate-900 text-xs sm:text-sm block mt-0.5">
                          PKR {total.toLocaleString()}
                        </strong>
                      </div>
                      <div className="px-3 py-3">
                        <span className="text-[9px] uppercase tracking-wider text-emerald-800 block">{advPct}% Paid Online</span>
                        <strong className="text-emerald-900 text-xs sm:text-sm block mt-0.5">
                          PKR {paid.toLocaleString()}
                        </strong>
                      </div>
                      <div className="px-3 py-3">
                        <span className="text-[9px] uppercase tracking-wider text-amber-800 block">{balPct}% Due At Desk</span>
                        <strong className="text-amber-950 text-xs sm:text-sm block mt-0.5">
                          PKR {due.toLocaleString()}
                        </strong>
                      </div>
                    </div>
                  )
                })()}
              </div>
            </div>

            {/* Section 2: Lifetime History & Preferences (Tabular Format) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-mono text-xs">
              <div className="bg-white border border-slate-200 rounded-[2px] overflow-hidden">
                <div className="bg-slate-50 border-b border-slate-200 px-4 py-2">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-slate-600">
                    Past Stays &amp; Visits
                  </span>
                </div>
                <div className="divide-y divide-slate-100">
                  <div className="flex justify-between items-center px-4 py-2.5">
                    <span className="text-slate-500">Total Stays</span>
                    <strong className="text-slate-900">
                      {selectedGuest.totalStays || 1} {(selectedGuest.totalStays || 1) === 1 ? 'Stay' : 'Stays'}
                    </strong>
                  </div>
                  <div className="flex justify-between items-center px-4 py-2.5">
                    <span className="text-slate-500">Lifetime Revenue</span>
                    <strong className="text-emerald-900 font-bold">
                      PKR {(selectedGuest.lifetimeSpend || 0).toLocaleString()}
                    </strong>
                  </div>
                  <div className="flex justify-between items-center px-4 py-2.5">
                    <span className="text-slate-500">Guest Tier</span>
                    <strong className="text-amber-900 font-bold uppercase">{selectedGuest.tier || 'STANDARD'}</strong>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-[2px] overflow-hidden">
                <div className="bg-slate-50 border-b border-slate-200 px-4 py-2">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-slate-600">
                    Guest Preferences
                  </span>
                </div>
                <div className="divide-y divide-slate-100">
                  <div className="px-4 py-2.5">
                    <span className="text-slate-400 text-[10px] block uppercase tracking-wider">Climate Setting</span>
                    <strong className="text-slate-800 block mt-0.5">
                      {selectedGuest.climatePreference || '20°C Ocean Breeze'}
                    </strong>
                  </div>
                  <div className="px-4 py-2.5">
                    <span className="text-slate-400 text-[10px] block uppercase tracking-wider">Pillow &amp; Linen</span>
                    <strong className="text-slate-800 block mt-0.5">
                      {selectedGuest.pillowType || 'Hypoallergenic Egyptian Cotton'}
                    </strong>
                  </div>
                  <div className="px-4 py-2.5">
                    <span className="text-slate-400 text-[10px] block uppercase tracking-wider">Special Requests</span>
                    <span className="text-slate-600 text-[11px] block mt-0.5 leading-relaxed">
                      {selectedGuest.preferences || 'High-thread-count Egyptian linen, Silent check-in'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex justify-between items-center pt-2 border-t border-slate-200">
              <span className="text-[10px] font-mono text-slate-400">
                Stayza Hotel Guest Directory
              </span>
              <button
                type="button"
                onClick={() => setIsProfileOpen(false)}
                className="px-5 py-2 bg-slate-900 hover:bg-slate-950 text-[#FFF0CA] font-mono text-xs font-bold uppercase tracking-wider rounded-[2px] cursor-pointer"
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
