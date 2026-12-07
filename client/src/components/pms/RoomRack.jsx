import React, { useState } from 'react'

export default function RoomRack({
  rooms = [],
  activeFilter = 'ALL',
  setActiveFilter,
  onOpenCheckIn,
  onOpenFolio,
  onOpenInvoice,
  searchQuery = '',
}) {
  const [detailRoom, setDetailRoom] = useState(null)
  const q = searchQuery.toLowerCase().trim()

  const isReadyStatus = (status) => status === 'AVAILABLE' || status === 'INSPECTED'

  const availableCount = rooms.filter((r) => isReadyStatus(r.status)).length
  const occupiedCount = rooms.filter((r) => r.status === 'OCCUPIED').length
  const turnoverCount = rooms.filter((r) => r.status === 'DIRTY' || r.status === 'CLEANING').length
  const maintCount = rooms.filter((r) => r.status === 'MAINTENANCE').length

  const filteredRooms = rooms.filter((r) => {
    // 1. Status Filter
    if (activeFilter === 'AVAILABLE' && !isReadyStatus(r.status)) return false
    if (activeFilter === 'OCCUPIED' && r.status !== 'OCCUPIED') return false
    if (activeFilter === 'TURNOVER' && r.status !== 'DIRTY' && r.status !== 'CLEANING') return false
    if (activeFilter === 'MAINTENANCE' && r.status !== 'MAINTENANCE') return false

    // 2. Search Query
    if (q) {
      const matchRoom = r.roomNumber && r.roomNumber.toLowerCase().includes(q)
      const matchName = r.name && r.name.toLowerCase().includes(q)
      const matchGuest = r.guest && r.guest.toLowerCase().includes(q)
      const matchStatus = r.status && r.status.toLowerCase().includes(q)
      const matchTier = r.tier && r.tier.toLowerCase().includes(q)
      if (!matchRoom && !matchName && !matchGuest && !matchStatus && !matchTier) return false
    }

    return true
  })

  const getFloorLabel = (roomNumber = '', room = {}) => {
    if (room.locationId === 'hunza' || roomNumber.startsWith('HZ')) return 'Karakoram Alpine Ridge'
    if (room.locationId === 'lahore' || roomNumber.startsWith('LH')) return 'Mughal Courtyard Veranda'
    if (room.locationId === 'murree' || roomNumber.startsWith('MR')) return 'Bhurban Cedar Ridge'
    if (roomNumber.includes('301') || roomNumber.includes('501')) return 'Level 04 (Penthouse)'
    if (roomNumber.includes('401') || roomNumber.includes('201') || roomNumber.includes('302')) {
      return 'Level 02 (Ocean & Courtyard)'
    }
    return 'Level 01 (Beachfront / Overwater)'
  }

  const getStatusBadge = (status) => {
    switch (status) {
      case 'INSPECTED':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-[2px] text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-900 border border-emerald-200/80 whitespace-nowrap">
            Inspected Ready
          </span>
        )
      case 'AVAILABLE':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-[2px] text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-900 border border-emerald-200/80 whitespace-nowrap">
            Available Ready
          </span>
        )
      case 'OCCUPIED':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-[2px] text-[10px] font-bold uppercase tracking-wider bg-slate-900 text-[#FAF8F5] whitespace-nowrap shadow-2xs">
            Occupied
          </span>
        )
      case 'CLEANING':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-[2px] text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-blue-900 border border-blue-200 whitespace-nowrap">
            Cleaning Active
          </span>
        )
      case 'DIRTY':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-[2px] text-[10px] font-bold uppercase tracking-wider bg-rose-50 text-rose-900 border border-rose-200 whitespace-nowrap">
            Needs Cleaning
          </span>
        )
      case 'MAINTENANCE':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-[2px] text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600 border border-slate-200 whitespace-nowrap">
            Maintenance Hold
          </span>
        )
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-[2px] text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700 whitespace-nowrap">
            {status}
          </span>
        )
    }
  }

  return (
    <div className="space-y-6">
      {/* Hairline Status Filter Bar (Strictly Zero Icons, Pure Text Buttons, Zero Scrollbars) */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 pb-3">
        <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto scrollbar-none no-scrollbar [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden text-xs font-mono py-0.5">
          <button
            type="button"
            onClick={() => setActiveFilter('ALL')}
            className={`px-3.5 py-1.5 rounded-[2px] transition-all cursor-pointer font-bold uppercase tracking-wider text-[11px] whitespace-nowrap shrink-0 ${
              activeFilter === 'ALL'
                ? 'bg-slate-900 text-white shadow-2xs'
                : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-400'
            }`}
          >
            All Suites ({rooms.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter('AVAILABLE')}
            className={`px-3.5 py-1.5 rounded-[2px] transition-all cursor-pointer font-bold uppercase tracking-wider text-[11px] whitespace-nowrap shrink-0 ${
              activeFilter === 'AVAILABLE'
                ? 'bg-slate-900 text-white shadow-2xs'
                : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-400'
            }`}
          >
            Available ({availableCount})
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter('OCCUPIED')}
            className={`px-3.5 py-1.5 rounded-[2px] transition-all cursor-pointer font-bold uppercase tracking-wider text-[11px] whitespace-nowrap shrink-0 ${
              activeFilter === 'OCCUPIED'
                ? 'bg-slate-900 text-white shadow-2xs'
                : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-400'
            }`}
          >
            Occupied ({occupiedCount})
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter('TURNOVER')}
            className={`px-3.5 py-1.5 rounded-[2px] transition-all cursor-pointer font-bold uppercase tracking-wider text-[11px] whitespace-nowrap shrink-0 ${
              activeFilter === 'TURNOVER'
                ? 'bg-slate-900 text-white shadow-2xs'
                : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-400'
            }`}
          >
            Needs Cleaning ({turnoverCount})
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter('MAINTENANCE')}
            className={`px-3.5 py-1.5 rounded-[2px] transition-all cursor-pointer font-bold uppercase tracking-wider text-[11px] whitespace-nowrap shrink-0 ${
              activeFilter === 'MAINTENANCE'
                ? 'bg-slate-900 text-white shadow-2xs'
                : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-400'
            }`}
          >
            Maintenance ({maintCount})
          </button>
        </div>

        <span className="text-[11px] font-mono text-slate-400 whitespace-nowrap shrink-0">
          Showing {filteredRooms.length} of {rooms.length} Suites
        </span>
      </div>

      {/* Comprehensive Suite Inventory Table */}
      <div className="bg-white border border-slate-200/90 rounded-[2px] shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200/80 bg-[#FAF8F5]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                Comprehensive Suite Inventory
              </h3>
              <span className="px-2 py-0.5 bg-white border border-slate-200 rounded-[2px] text-[11px] font-mono font-bold text-slate-800 shrink-0 shadow-2xs">
                {rooms.length} Residences
              </span>
            </div>
          </div>
          <span className="px-2.5 py-1 bg-white border border-slate-200/90 rounded-[2px] text-xs font-mono font-medium text-slate-600 whitespace-nowrap shrink-0 shadow-2xs self-start sm:self-auto">
            Floor-by-Floor Hierarchy
          </span>
        </div>

        {filteredRooms.length === 0 ? (
          <div className="p-10 text-center text-xs font-mono text-slate-400">
            No suites match the selected filter or search query.
          </div>
        ) : (
          <>
            {/* Desktop View (>=768px): Full 7-Column Comprehensive Inventory Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-[#FAF8F5] border-b border-slate-200/80 text-[10px] text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-3.5 whitespace-nowrap">Suite #</th>
                    <th className="py-3 px-3">Residence Title &amp; Tier</th>
                    <th className="py-3 px-3 whitespace-nowrap">Location / Floor</th>
                    <th className="py-3 px-3 whitespace-nowrap">Nightly Rate</th>
                    <th className="py-3 px-3 whitespace-nowrap">Status</th>
                    <th className="py-3 px-3">Assigned Guest</th>
                    <th className="py-3 px-3.5 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRooms.map((room) => {
                    const isOccupied = room.status === 'OCCUPIED'
                    const isAvailable = isReadyStatus(room.status)

                    return (
                      <tr key={room.roomNumber} className="hover:bg-[#FAF8F5]/60 transition-colors group">
                        {/* 1. Suite # Monolithic Badge (Zero Line Breaking) */}
                        <td className="py-3.5 px-3.5 whitespace-nowrap">
                          <div className="inline-flex items-center justify-center px-2.5 py-1 bg-[#FAF8F5] border border-slate-200/90 rounded-[2px] text-slate-950 font-bold text-xs tracking-wider shadow-2xs group-hover:border-slate-400 group-hover:bg-white transition-all">
                            {room.roomNumber}
                          </div>
                        </td>

                        {/* 2. Residence Title & Subtext */}
                        <td className="py-3.5 px-3 min-w-[170px]">
                          <strong className="font-extrabold text-sm text-slate-950 block tracking-tight leading-tight">
                            {room.name}
                          </strong>
                          <span className="text-[10px] text-slate-400 uppercase tracking-wider block mt-0.5">
                            {room.tier || 'Luxury Suite'} &bull; {room.city || (room.locationId === 'hunza' ? 'Hunza' : room.locationId === 'lahore' ? 'Lahore' : room.locationId === 'murree' ? 'Murree' : 'Sindh')}
                          </span>
                        </td>

                        {/* 3. Location / Floor */}
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <span className="text-xs text-slate-700 font-medium block whitespace-nowrap">
                            {getFloorLabel(room.roomNumber, room)}
                          </span>
                        </td>

                        {/* 4. Nightly Rate (Single Line Tabular) */}
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <div className="text-sm font-extrabold text-slate-950 leading-none whitespace-nowrap">
                            PKR {room.nightlyRate?.toLocaleString()}
                          </div>
                          <span className="text-[10px] text-slate-400 uppercase tracking-wider block mt-0.5 whitespace-nowrap">
                            / Night
                          </span>
                        </td>

                        {/* 5. Static Architectural Status (Zero Blinking) */}
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <div className="space-y-1">
                            {getStatusBadge(room.status)}
                            {(isOccupied || room.isDND) && (
                              <div className="flex flex-wrap gap-1">
                                {room.checkoutRequested && (
                                  <span className="inline-block px-1.5 py-0.5 rounded-[2px] bg-amber-100 border border-amber-400 text-amber-950 text-[9px] font-bold uppercase">
                                    Checkout Req
                                  </span>
                                )}
                                <span className={`inline-block px-1.5 py-0.5 rounded-[2px] border text-[9px] font-bold uppercase ${
                                  room.isDND
                                    ? 'bg-rose-50 border-rose-300 text-rose-900'
                                    : 'bg-slate-100 border-slate-200 text-slate-600'
                                }`}>
                                  {room.isDND ? 'Privacy ON' : 'Privacy OFF'}
                                </span>
                              </div>
                            )}
                          </div>
                        </td>

                        {/* 6. Assigned Guest & Folio */}
                        <td className="py-3.5 px-3 min-w-[160px]">
                          {isOccupied && (
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-[9px] font-extrabold text-slate-800 shrink-0">
                                {room.guest?.substring(0, 2).toUpperCase() || 'GT'}
                              </div>
                              <div className="leading-tight">
                                <strong className="text-xs text-slate-900 font-bold block truncate max-w-[110px]">
                                  {room.guest}
                                </strong>
                                <span className="text-[10px] font-bold text-amber-950 block mt-0.5 whitespace-nowrap">
                                  Due: PKR {room.balanceDue?.toLocaleString()}
                                </span>
                              </div>
                            </div>
                          )}
                          {isAvailable && (
                            <div className="leading-tight">
                              <span className="text-xs text-emerald-950 font-medium block whitespace-nowrap">
                                Inspected &amp; Sanitized
                              </span>
                              <span className="text-[10px] text-slate-400 block mt-0.5 whitespace-nowrap">
                                Ready for Check-In
                              </span>
                            </div>
                          )}
                          {room.status === 'CLEANING' && (
                            <div className="leading-tight">
                              <span className="text-xs text-blue-950 font-medium block whitespace-nowrap">
                                Turnaround Active
                              </span>
                              <span className="text-[10px] text-slate-400 block mt-0.5 whitespace-nowrap truncate max-w-[130px]">
                                {room.assignedCleaner || 'Attendant Assigned'}
                              </span>
                            </div>
                          )}
                          {room.status === 'DIRTY' && (
                            <div className="leading-tight">
                              <span className="text-xs text-rose-950 font-medium block whitespace-nowrap">
                                Needs Turnover
                              </span>
                              <span className="text-[10px] text-slate-400 block mt-0.5 whitespace-nowrap">
                                Awaiting Housekeeping
                              </span>
                            </div>
                          )}
                          {room.status === 'MAINTENANCE' && (
                            <div className="leading-tight">
                              <span className="text-xs text-slate-700 font-medium block whitespace-nowrap">
                                Engineering Hold
                              </span>
                              <span className="text-[10px] text-slate-400 block mt-0.5 whitespace-nowrap">
                                WO-891 Active
                              </span>
                            </div>
                          )}
                        </td>

                        {/* 7. Quick Actions */}
                        <td className="py-3.5 px-3.5 text-right whitespace-nowrap">
                          {isOccupied && (
                            <div className="inline-flex items-center gap-1.5 justify-end">
                              <button
                                type="button"
                                onClick={() => onOpenFolio(room)}
                                className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 hover:border-slate-300 text-[10px] font-mono uppercase font-bold rounded-[2px] transition-all cursor-pointer min-h-[34px] flex items-center gap-1 shadow-2xs hover:shadow-xs active:scale-[0.98]"
                              >
                                <span className="text-xs text-slate-400 leading-none">+</span>
                                <span>Charge</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenInvoice(room)}
                                className="px-3.5 py-1 bg-[#0E1201] hover:bg-slate-900 text-[#FFF0CA] text-[10px] font-mono uppercase font-bold tracking-wider rounded-[2px] transition-all cursor-pointer shadow-xs hover:shadow-md active:scale-[0.98] min-h-[34px] flex items-center gap-1.5"
                              >
                                <span>Settle Bill</span>
                                <span className="text-xs leading-none text-[#D4AF37]">&rarr;</span>
                              </button>
                            </div>
                          )}
                          {isAvailable && (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setDetailRoom(room)}
                                className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-[10px] font-mono uppercase font-bold tracking-wider rounded-[2px] transition-colors cursor-pointer min-h-[34px]"
                              >
                                View Details
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenCheckIn(room)}
                                className="px-3.5 py-1 bg-emerald-900 hover:bg-emerald-950 text-white text-[10px] font-mono uppercase font-bold tracking-wider rounded-[2px] transition-all cursor-pointer shadow-xs hover:shadow-md active:scale-[0.98] min-h-[34px] inline-flex items-center gap-1.5"
                              >
                                <span>Check-In Guest</span>
                                <span className="text-xs leading-none">&rarr;</span>
                              </button>
                            </div>
                          )}
                          {!isOccupied && !isAvailable && (
                            <span
                              className={`inline-block px-2.5 py-1 text-[10px] font-mono uppercase font-bold tracking-wider rounded-[2px] ${
                                room.status === 'CLEANING'
                                  ? 'bg-blue-50 text-blue-900 border border-blue-200'
                                  : room.status === 'DIRTY'
                                  ? 'bg-rose-50 text-rose-900 border border-rose-200'
                                  : 'bg-slate-100 text-slate-500 border border-slate-200'
                              }`}
                            >
                              {room.status === 'CLEANING'
                                ? 'In Cleaning'
                                : room.status === 'DIRTY'
                                ? 'Needs Cleaning'
                                : 'Maintenance'}
                            </span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile View (<768px): Touch-Friendly Room Inventory Cards */}
            <div className="md:hidden divide-y divide-slate-100 p-3.5 space-y-4">
              {filteredRooms.map((room) => {
                const isOccupied = room.status === 'OCCUPIED'
                const isAvailable = isReadyStatus(room.status)

                return (
                  <div key={room.roomNumber} className="pt-4 first:pt-0 space-y-3">
                    {/* Suite Header & Status */}
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-bold text-slate-900 text-base font-mono">
                          Suite {room.roomNumber}
                        </span>
                        <span className="text-[11px] text-slate-500 font-mono block">
                          {room.name}
                        </span>
                      </div>
                      <div className="text-right text-[11px] font-mono">
                        {getStatusBadge(room.status)}
                      </div>
                    </div>

                    {/* Suite Specs & Floor */}
                    <div className="p-3 bg-slate-50 rounded-[2px] border border-slate-100 font-mono text-xs space-y-1.5">
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500 text-[11px]">{getFloorLabel(room.roomNumber)}</span>
                        <strong className="text-slate-900 text-sm font-bold">
                          PKR {room.nightlyRate?.toLocaleString()} / Night
                        </strong>
                      </div>

                      {/* Guest Details if Occupied */}
                      {isOccupied && (
                        <div className="pt-1.5 border-t border-slate-200/60 flex justify-between items-center text-[11px]">
                          <div>
                            <span className="text-slate-400 block text-[9px] uppercase">GUEST</span>
                            <strong className="text-slate-900">{room.guest}</strong>
                          </div>
                          <div className="text-right">
                            <span className="text-slate-400 block text-[9px] uppercase">BALANCE DUE</span>
                            <strong className="text-amber-950 font-bold">PKR {room.balanceDue?.toLocaleString()}</strong>
                          </div>
                        </div>
                      )}

                      {/* Cleaner Details if Cleaning */}
                      {room.status === 'CLEANING' && (
                        <div className="text-[11px] text-amber-900 pt-1">
                          Attendant: {room.assignedCleaner || 'Housekeeping Lead'}
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="pt-1">
                      {isOccupied && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenFolio(room)}
                            className="flex-1 py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-mono uppercase font-bold rounded-[2px] transition-colors cursor-pointer text-center min-h-[44px] flex items-center justify-center"
                          >
                            + Charge
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenInvoice(room)}
                            className="flex-[2] py-2.5 px-4 bg-[#0E1201] hover:bg-slate-900 text-[#FFF0CA] text-xs font-mono uppercase font-bold tracking-wider rounded-[2px] transition-colors cursor-pointer shadow-2xs text-center min-h-[44px] flex items-center justify-center gap-1.5"
                          >
                            <span>Settle Bill</span>
                            <span>&rarr;</span>
                          </button>
                        </div>
                      )}

                      {isAvailable && (
                        <button
                          type="button"
                          onClick={() => onOpenCheckIn(room)}
                          className="w-full py-2.5 px-4 bg-emerald-900 hover:bg-emerald-950 text-white text-xs font-mono uppercase font-bold tracking-wider rounded-[2px] transition-colors cursor-pointer shadow-2xs text-center min-h-[44px] flex items-center justify-center gap-1.5"
                        >
                          <span>Check-In Guest</span>
                          <span>&rarr;</span>
                        </button>
                      )}

                      {!isOccupied && !isAvailable && (
                        <div className="p-2.5 bg-slate-100 text-center text-xs font-mono text-slate-500 uppercase tracking-wider rounded-[2px]">
                          {room.status === 'CLEANING' ? 'Turnaround Active &bull; Awaiting Clean Inspection' : room.status === 'DIRTY' ? 'Dirty &bull; Awaiting Housekeeping Turn' : 'Maintenance Lock &bull; Engineering WO-891'}
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </div>

      {/* Quick Suite Details Modal for Receptionist */}
      {detailRoom && (
        <div
          onClick={() => setDetailRoom(null)}
          className="fixed inset-0 z-50 bg-slate-950/65 flex items-center justify-center p-4 cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FAF8F5] border border-slate-300 rounded-[3px] shadow-2xl max-w-md w-full p-6 space-y-4 cursor-default font-mono text-xs"
          >
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <span className="text-[10px] uppercase tracking-widest text-emerald-900 font-bold block">
                  {detailRoom.tier || 'LUXURY SUITE'}
                </span>
                <h3 className="font-serif-grand text-xl font-bold text-slate-900 mt-0.5">
                  {detailRoom.roomNumber} &bull; {detailRoom.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDetailRoom(null)}
                className="w-8 h-8 rounded-full hover:bg-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-900 text-lg cursor-pointer"
              >
                &times;
              </button>
            </div>

            <div className="bg-white border border-slate-200 divide-y divide-slate-200">
              <div className="grid grid-cols-2 divide-x divide-slate-200">
                <div className="p-3">
                  <span className="text-[10px] text-slate-400 uppercase block">Nightly Rate</span>
                  <strong className="text-slate-900 text-sm">PKR {(detailRoom.nightlyRate || 0).toLocaleString()}</strong>
                </div>
                <div className="p-3">
                  <span className="text-[10px] text-slate-400 uppercase block">Location &amp; Floor</span>
                  <strong className="text-slate-900">{detailRoom.city || 'Sindh'} &bull; Floor {detailRoom.floor || 1}</strong>
                </div>
              </div>
              <div className="grid grid-cols-2 divide-x divide-slate-200">
                <div className="p-3">
                  <span className="text-[10px] text-slate-400 uppercase block">Dimensions</span>
                  <strong className="text-slate-800">{detailRoom.dimensions || '150 m²'}</strong>
                </div>
                <div className="p-3">
                  <span className="text-[10px] text-slate-400 uppercase block">Max Capacity</span>
                  <strong className="text-slate-800">{detailRoom.capacity?.adults || 2} Adults, {detailRoom.capacity?.children || 0} Children</strong>
                </div>
              </div>
              {detailRoom.description && (
                <div className="p-3 text-[11px] text-slate-600 leading-relaxed">
                  {detailRoom.description}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDetailRoom(null)}
                className="px-4 py-2 text-xs uppercase font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const r = detailRoom
                  setDetailRoom(null)
                  onOpenCheckIn(r)
                }}
                className="px-4 py-2 bg-emerald-900 hover:bg-emerald-950 text-white text-xs font-bold uppercase tracking-wider rounded-[2px] cursor-pointer"
              >
                Check-In Guest &rarr;
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
