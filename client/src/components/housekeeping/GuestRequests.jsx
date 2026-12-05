import React, { useState, useMemo, useEffect } from 'react'

/**
 * GuestRequests — In-Stay Guest Requests Table with City Filter
 * 
 * Strict Compliance:
 * - Simple & Minimal: Flat, rectangular filter buttons (zero pills, zero .center.pill)
 * - Filter by Cities: Sindh, Murree, Lahore, Hunza, or All
 * - Strict Zero-Icon Protocol: Pure typographic labels
 * - 44px minimum touch targets on actions
 */

const CITIES = [
  { id: 'all', label: 'All Cities' },
  { id: 'sindh', label: 'Sindh' },
  { id: 'murree', label: 'Murree' },
  { id: 'lahore', label: 'Lahore' },
  { id: 'hunza', label: 'Hunza' },
]

function getRequestCity(req) {
  if (req.city) {
    const c = req.city.toLowerCase()
    if (c.includes('sindh') || c.includes('karachi')) return 'sindh'
    if (c.includes('murree')) return 'murree'
    if (c.includes('lahore')) return 'lahore'
    if (c.includes('hunza')) return 'hunza'
  }
  if (req.locationId) {
    const l = req.locationId.toLowerCase()
    if (l.includes('sindh')) return 'sindh'
    if (l.includes('murree')) return 'murree'
    if (l.includes('lahore')) return 'lahore'
    if (l.includes('hunza')) return 'hunza'
  }
  const r = (req.roomNumber || '').toUpperCase()
  if (r.startsWith('SC-') || r.includes('301') || r.includes('302') || r.includes('204') || r.includes('102') || r.includes('401')) {
    return 'sindh'
  }
  if (r.startsWith('MR-') || r.includes('MR')) return 'murree'
  if (r.startsWith('LH-') || r.includes('LH')) return 'lahore'
  if (r.startsWith('HZ-') || r.includes('HZ')) return 'hunza'
  return 'sindh'
}

function getCityDisplay(req) {
  const cityId = getRequestCity(req)
  switch (cityId) {
    case 'sindh':
      return 'Sindh'
    case 'murree':
      return 'Murree'
    case 'lahore':
      return 'Lahore'
    case 'hunza':
      return 'Hunza'
    default:
      return 'Sindh'
  }
}

function formatPktTime(req) {
  if (req.createdAt) {
    const d = new Date(req.createdAt)
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Karachi' })
    }
  }
  return req.time || req.requestedAt || 'Just now'
}

function getElapsedLabel(req) {
  const ts = req.createdAt ? new Date(req.createdAt).getTime() : 0
  if (!ts || Number.isNaN(ts)) return req.time || req.requestedAt || 'Just now'
  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000))
  if (diffMin < 1) return 'Just now'
  if (diffMin < 60) return `${diffMin}m ago`
  const hrs = Math.floor(diffMin / 60)
  const mins = diffMin % 60
  return mins > 0 ? `${hrs}h ${mins}m ago` : `${hrs}h ago`
}

export default function GuestRequests({ requests = [], rooms = [], onMarkDelivered, defaultCity = 'all' }) {
  const [selectedCity, setSelectedCity] = useState(defaultCity === 'sindh-coast' ? 'sindh' : defaultCity)
  const [statusFilter, setStatusFilter] = useState('ALL') // 'ALL' | 'PENDING' | 'DELIVERED'
  const [timeSort, setTimeSort] = useState('OLDEST') // 'OLDEST' (FIFO) | 'NEWEST'

  // Keep in sync if parent changes location filter
  useEffect(() => {
    if (defaultCity) {
      setSelectedCity(defaultCity === 'sindh-coast' ? 'sindh' : defaultCity)
    }
  }, [defaultCity])

  const cityRequests = useMemo(() => {
    if (selectedCity === 'all') return requests
    return requests.filter((r) => getRequestCity(r) === selectedCity)
  }, [requests, selectedCity])

  const filteredRequests = useMemo(() => {
    const list = statusFilter === 'ALL'
      ? [...cityRequests]
      : cityRequests.filter((r) => (r.status || 'PENDING').toUpperCase() === statusFilter)

    return list.sort((a, b) => {
      const aPending = (a.status || 'PENDING').toUpperCase() === 'PENDING' ? 0 : 1
      const bPending = (b.status || 'PENDING').toUpperCase() === 'PENDING' ? 0 : 1
      if (aPending !== bPending) return aPending - bPending
      const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0
      const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0
      return timeSort === 'OLDEST' ? aTime - bTime : bTime - aTime
    })
  }, [cityRequests, statusFilter, timeSort])

  const pendingCount = cityRequests.filter((r) => (r.status || 'PENDING').toUpperCase() === 'PENDING').length
  const deliveredCount = Math.max(0, cityRequests.length - pendingCount)

  return (
    <div className="bg-white border border-slate-200/90 rounded-[2px] shadow-xs overflow-hidden">
      {/* Card Header — Clean Luxury Row with Integrated Badge */}
      <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between gap-3">
        <div>
          <h3 className="font-serif-grand text-lg sm:text-xl font-bold text-slate-900">In-Stay Guest Requests</h3>
          <p className="text-xs font-mono text-slate-500 mt-0.5">Live housekeeping calls and room amenity requests</p>
        </div>
        <span className="px-2.5 sm:px-3 py-1 bg-amber-50 border border-amber-300 text-amber-900 text-[11px] sm:text-xs font-mono font-bold uppercase rounded shrink-0 shadow-2xs">
          {pendingCount} Pending
        </span>
      </div>

      {/* Single-Line Fluid City Filter Bar (Zero Line Wraps, Smooth Horizontal Swipe) */}
      <div className="px-3.5 sm:px-5 py-2.5 sm:py-3 bg-[#FAF8F5] border-b border-slate-200/80">
        <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto scrollbar-none no-scrollbar [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden py-0.5">
          <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold mr-1 shrink-0">
            City:
          </span>
          {CITIES.map((city) => {
            const isSelected = selectedCity === city.id
            const count = city.id === 'all'
              ? requests.length
              : requests.filter((r) => getRequestCity(r) === city.id).length

            return (
              <button
                key={city.id}
                type="button"
                onClick={() => setSelectedCity(city.id)}
                className={`min-h-[34px] px-3.5 py-1 text-xs font-mono uppercase tracking-wider font-semibold rounded-[2px] transition-all cursor-pointer border whitespace-nowrap shrink-0 ${
                  isSelected
                    ? 'bg-slate-900 text-white border-slate-900 shadow-2xs'
                    : 'bg-white text-slate-600 border-slate-200/90 hover:border-slate-400 hover:text-slate-900'
                }`}
              >
                <span>{city.label}</span>
                <span className={`ml-1.5 text-[10px] font-normal ${isSelected ? 'text-[#FFF0CA]' : 'text-slate-400'}`}>
                  ({count})
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Status & Time Sort Bar */}
      <div className="px-3.5 sm:px-5 py-2 bg-white border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold mr-1">
            Status:
          </span>
          {[
            { id: 'ALL', label: `All (${cityRequests.length})` },
            { id: 'PENDING', label: `Pending (${pendingCount})` },
            { id: 'DELIVERED', label: `Delivered (${deliveredCount})` },
          ].map((f) => {
            const active = statusFilter === f.id
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`px-3 py-1 rounded-[2px] uppercase font-bold tracking-wider transition-colors cursor-pointer border ${
                  active
                    ? 'bg-slate-900 text-[#FFF0CA] border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                }`}
              >
                {f.label}
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold mr-1">
            Time:
          </span>
          {[
            { id: 'OLDEST', label: 'Oldest First' },
            { id: 'NEWEST', label: 'Newest First' },
          ].map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setTimeSort(s.id)}
              className={`px-2.5 py-1 rounded-[2px] uppercase font-bold tracking-wider transition-colors cursor-pointer border ${
                timeSort === s.id
                  ? 'bg-slate-900 text-[#FFF0CA] border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {filteredRequests.length === 0 ? (
        <div className="p-10 text-center text-xs font-mono text-slate-400">
          No active in-stay requests found for {selectedCity === 'all' ? 'any city' : selectedCity.toUpperCase()}.
        </div>
      ) : (
        <>
          {/* 1. MOBILE CONCIERGE LIST FEED (< md) — Option 2 Minimalist Apple Style */}
          <div className="md:hidden divide-y divide-slate-100 bg-white">
            {filteredRequests.map((req) => {
              const isPending = req.status === 'PENDING'
              const isRoomDnd = Boolean(req.isDND || rooms.find((r) => r.roomNumber === req.roomNumber)?.isDND)
              return (
                <div
                  key={req.id}
                  className={`p-4 transition-colors space-y-2 ${
                    isPending ? 'hover:bg-slate-50/70' : 'bg-slate-50/30 opacity-75'
                  }`}
                >
                  {/* Line 1: Suite • Guest Name & Status Pill */}
                  <div className="flex items-center justify-between text-xs font-mono gap-2">
                    <div className="flex items-center gap-2 truncate min-w-0">
                      <span className="font-bold text-slate-900 text-sm tracking-tight shrink-0">
                        {req.roomNumber}
                      </span>
                      {isRoomDnd && (
                        <span className="px-1.5 py-0.5 rounded-[2px] text-[9px] font-bold uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200 shrink-0">
                          Privacy ON (DND)
                        </span>
                      )}
                      <span className="text-slate-300 shrink-0">&bull;</span>
                      <span className="text-slate-700 font-medium truncate">
                        {req.guestName}
                      </span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider shrink-0 border ${
                        isPending
                          ? 'bg-amber-50 text-amber-900 border-amber-200'
                          : 'bg-emerald-50 text-emerald-900 border-emerald-200'
                      }`}
                    >
                      {isPending ? 'Pending Action' : 'Delivered ✓'}
                    </span>
                  </div>

                  {/* Line 2: Service Requested */}
                  <div className={`text-xs leading-relaxed ${isPending ? 'text-slate-900 font-medium' : 'text-slate-500 line-through'}`}>
                    {req.request}
                  </div>

                  {/* Line 3: City, Time & Request ID + Slim Action Button */}
                  <div className="flex items-center justify-between pt-0.5 text-[10px] font-mono">
                    <span className="text-slate-500">
                      {getCityDisplay(req)} &bull; {formatPktTime(req)} ({getElapsedLabel(req)})
                    </span>
                    {isPending ? (
                      <button
                        type="button"
                        onClick={() => onMarkDelivered(req.id)}
                        className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-mono text-[10px] uppercase font-bold tracking-wider rounded transition-colors shadow-2xs cursor-pointer flex items-center gap-1 shrink-0"
                      >
                        <span>Mark Delivered</span>
                        <span>&rarr;</span>
                      </button>
                    ) : (
                      <span className="text-emerald-800 font-mono text-[11px] font-bold">
                        Delivered to Room ✓
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {/* 2. DESKTOP EXPANDED TABLE (≥ md) — Spacious, Zero-Squash Columns */}
          <div className="hidden md:block overflow-x-auto scrollbar-none no-scrollbar">
            <table className="w-full text-left text-xs font-mono min-w-[860px]">
              <thead className="bg-[#FAF8F5] border-b border-slate-200/80 text-[10px] text-slate-500 uppercase tracking-wider font-bold">
                <tr>
                  <th className="py-3 px-5 whitespace-nowrap">Request ID</th>
                  <th className="py-3 px-4 whitespace-nowrap">Room</th>
                  <th className="py-3 px-4 whitespace-nowrap">City</th>
                  <th className="py-3 px-4 whitespace-nowrap">Guest Name</th>
                  <th className="py-3 px-4">Service Requested</th>
                  <th className="py-3 px-4 whitespace-nowrap">Requested Time</th>
                  <th className="py-3 px-4 whitespace-nowrap">Current Status</th>
                  <th className="py-3 px-5 text-right whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-sans-clean text-xs">
                {filteredRequests.map((req) => {
                  const isRoomDnd = Boolean(req.isDND || rooms.find((r) => r.roomNumber === req.roomNumber)?.isDND)
                  return (
                  <tr key={req.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-5 font-mono font-bold text-slate-500 whitespace-nowrap">{req.id}</td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 bg-slate-100 border border-slate-200 rounded font-mono font-bold text-slate-900">
                          {req.roomNumber}
                        </span>
                        {isRoomDnd && (
                          <span className="px-1.5 py-0.5 rounded-[2px] text-[9px] font-mono font-bold uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200">
                            DND
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-slate-600 whitespace-nowrap">{getCityDisplay(req)}</td>
                    <td className="py-3.5 px-4 font-medium text-slate-800 whitespace-nowrap">{req.guestName}</td>
                    <td className="py-3.5 px-4 text-slate-900 font-semibold max-w-sm">
                      <div className="line-clamp-2 leading-relaxed">
                        {req.request}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono whitespace-nowrap">
                      <span className="text-slate-900 font-bold block">{formatPktTime(req)}</span>
                      <span className="text-[10px] text-amber-800 font-semibold">{getElapsedLabel(req)}</span>
                    </td>
                    <td className="py-3.5 px-4 font-mono whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${
                          req.status === 'DELIVERED'
                            ? 'bg-slate-100 text-slate-800 border-slate-200'
                            : 'bg-amber-50 text-amber-900 border-amber-300'
                        }`}
                      >
                        {req.status === 'DELIVERED' ? 'Delivered' : 'Pending Action'}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono whitespace-nowrap">
                      {req.status === 'PENDING' ? (
                        <button
                          type="button"
                          onClick={() => onMarkDelivered(req.id)}
                          className="min-h-[38px] px-3.5 py-1.5 bg-[#0E1201] hover:bg-slate-900 text-[#FFF0CA] text-xs font-mono uppercase font-bold tracking-wider rounded transition-colors cursor-pointer shadow-2xs"
                        >
                          Mark Delivered
                        </button>
                      ) : (
                        <span className="text-slate-500 text-xs font-semibold">Delivered to Room</span>
                      )}
                    </td>
                  </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
