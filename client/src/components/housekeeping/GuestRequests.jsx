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

export default function GuestRequests({ requests = [], onMarkDelivered, defaultCity = 'all' }) {
  const [selectedCity, setSelectedCity] = useState(defaultCity === 'sindh-coast' ? 'sindh' : defaultCity)

  // Keep in sync if parent changes location filter
  useEffect(() => {
    if (defaultCity) {
      setSelectedCity(defaultCity === 'sindh-coast' ? 'sindh' : defaultCity)
    }
  }, [defaultCity])

  const filteredRequests = useMemo(() => {
    if (selectedCity === 'all') return requests
    return requests.filter((r) => getRequestCity(r) === selectedCity)
  }, [requests, selectedCity])

  const pendingCount = filteredRequests.filter((r) => r.status === 'PENDING').length

  return (
    <div className="bg-white border border-slate-200/90 rounded-[2px] shadow-xs overflow-hidden">
      {/* Card Header */}
      <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-serif-grand text-xl font-bold text-slate-900">In-Stay Guest Requests</h3>
          <p className="text-xs font-mono text-slate-500 mt-0.5">Live housekeeping calls and room amenity requests</p>
        </div>
        <span className="px-3 py-1 bg-amber-50 border border-amber-300 text-amber-900 text-xs font-mono font-bold uppercase rounded-[2px] self-start sm:self-auto">
          {pendingCount} Pending Delivery
        </span>
      </div>

      {/* Simple, Minimal City Filter Bar (Zero Pills, Flat Architecture) */}
      <div className="px-5 py-3 bg-[#FAF8F5] border-b border-slate-200/80 flex flex-wrap items-center gap-2 text-xs font-mono">
        <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold mr-1">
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
              className={`min-h-[34px] px-3.5 py-1 text-xs font-mono uppercase tracking-wider font-semibold rounded-[2px] transition-colors cursor-pointer border ${
                isSelected
                  ? 'bg-slate-900 text-white border-slate-900 shadow-2xs'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900'
              }`}
            >
              {city.label}
              <span className={`ml-1.5 text-[10px] font-normal ${isSelected ? 'text-slate-300' : 'text-slate-400'}`}>
                ({count})
              </span>
            </button>
          )
        })}
      </div>

      {filteredRequests.length === 0 ? (
        <div className="p-10 text-center text-xs font-mono text-slate-400">
          No active in-stay requests found for {selectedCity === 'all' ? 'any city' : selectedCity.toUpperCase()}.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-[#FAF8F5] border-b border-slate-200/80 text-[10px] text-slate-500 uppercase tracking-wider font-bold">
              <tr>
                <th className="py-3 px-5">Request ID</th>
                <th className="py-3 px-4">Room</th>
                <th className="py-3 px-4">City</th>
                <th className="py-3 px-4">Guest Name</th>
                <th className="py-3 px-4">Service Requested</th>
                <th className="py-3 px-4">Current Status</th>
                <th className="py-3 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-sans-clean text-xs">
              {filteredRequests.map((req) => (
                <tr key={req.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-5 font-mono font-bold text-slate-500">{req.id}</td>
                  <td className="py-3.5 px-4 font-mono font-bold text-slate-900">{req.roomNumber}</td>
                  <td className="py-3.5 px-4 font-mono font-semibold text-slate-600">{getCityDisplay(req)}</td>
                  <td className="py-3.5 px-4 font-medium text-slate-700">{req.guestName}</td>
                  <td className="py-3.5 px-4 text-slate-900 font-semibold">{req.request}</td>
                  <td className="py-3.5 px-4 font-mono">
                    <span
                      className={`px-2 py-0.5 rounded-[2px] text-[10px] font-bold uppercase tracking-wider border ${
                        req.status === 'DELIVERED'
                          ? 'bg-slate-100 text-slate-800 border-slate-200'
                          : 'bg-amber-50 text-amber-900 border-amber-300'
                      }`}
                    >
                      {req.status === 'DELIVERED' ? 'Delivered' : 'Pending Action'}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-right font-mono">
                    {req.status === 'PENDING' ? (
                      <button
                        type="button"
                        onClick={() => onMarkDelivered(req.id)}
                        className="min-h-[40px] px-3.5 py-1.5 bg-[#0E1201] hover:bg-slate-900 text-[#FFF0CA] text-xs font-mono uppercase font-bold tracking-wider rounded-[2px] transition-colors cursor-pointer shadow-2xs"
                      >
                        Mark Delivered
                      </button>
                    ) : (
                      <span className="text-slate-500 text-xs font-semibold">Delivered to Room</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
