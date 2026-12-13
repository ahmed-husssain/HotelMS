import React, { useState, useMemo, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useHotelData } from '../context/HotelDataContext'
import RoomRack from '../components/pms/RoomRack'
import ArrivalsList from '../components/pms/ArrivalsList'
import CheckInModal from '../components/pms/CheckInModal'
import AddChargeModal from '../components/pms/AddChargeModal'
import CheckoutInvoiceModal from '../components/pms/CheckoutInvoiceModal'
import ShiftClosingModal from '../components/pms/ShiftClosingModal'
import BranchSelectDropdown from '../components/pms/BranchSelectDropdown'
import StaffAvailabilityView from '../components/pms/StaffAvailabilityView'

export default function FrontDeskPage() {
  const { currentUser, logout } = useAuth()
  const {
    rooms: allRooms,
    arrivals: allArrivals,
    selectedLocation,
    setSelectedLocation,
    checkInGuest,
    checkOutGuest,
    markNoShow,
    addIncidental,
    systemSettings,
    guestRequests = [],
    markServiceDelivered,
    shiftSession,
    openCashierShift,
  } = useHotelData()

  // Filter rooms & arrivals based on active branch selection
  const rooms = useMemo(() => {
    if (!selectedLocation || selectedLocation === 'all') return allRooms
    return allRooms.filter((r) => (r.locationId || 'sindh-coast') === selectedLocation)
  }, [allRooms, selectedLocation])

  const arrivals = useMemo(() => {
    if (!selectedLocation || selectedLocation === 'all') return allArrivals
    return allArrivals.filter((a) => (a.locationId || 'sindh-coast') === selectedLocation)
  }, [allArrivals, selectedLocation])

  // Terminal Navigation Tab: 'QUEUE' | 'RACK' | 'ORDERS'
  const [activeTab, setActiveTab] = useState('QUEUE')
  const [roomFilter, setRoomFilter] = useState('ALL')
  const [orderStatusFilter, setOrderStatusFilter] = useState('ALL') // 'ALL' | 'PENDING' | 'DELIVERED'
  const [orderTimeSort, setOrderTimeSort] = useState('OLDEST') // 'OLDEST' | 'NEWEST'
  const [searchQuery, setSearchQuery] = useState('')

  const locationFilteredRequests = useMemo(() => {
    const list = guestRequests || []
    if (!selectedLocation || selectedLocation === 'all') return list
    return list.filter((r) => (r.locationId || 'sindh-coast') === selectedLocation)
  }, [guestRequests, selectedLocation])

  const filteredOrders = useMemo(() => {
    let list = locationFilteredRequests
    if (orderStatusFilter !== 'ALL') {
      list = list.filter((r) => (r.status || 'PENDING').toUpperCase() === orderStatusFilter)
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase()
      list = list.filter(
        (r) =>
          String(r.roomNumber || '').toLowerCase().includes(q) ||
          String(r.guestName || '').toLowerCase().includes(q) ||
          String(r.request || r.title || '').toLowerCase().includes(q)
      )
    }
    return [...list].sort((a, b) => {
      const aPending = (a.status || 'PENDING').toUpperCase() === 'PENDING' ? 0 : 1
      const bPending = (b.status || 'PENDING').toUpperCase() === 'PENDING' ? 0 : 1
      if (aPending !== bPending) return aPending - bPending
      const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0
      const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0
      return orderTimeSort === 'OLDEST' ? aTime - bTime : bTime - aTime
    })
  }, [locationFilteredRequests, orderStatusFilter, orderTimeSort, searchQuery])

  const pendingOrdersCount = useMemo(() => {
    return locationFilteredRequests.filter((r) => (r.status || 'PENDING').toUpperCase() === 'PENDING').length
  }, [locationFilteredRequests])

  // Modals State
  const [selectedRoom, setSelectedRoom] = useState(null)
  const [selectedArrival, setSelectedArrival] = useState(null)
  const [noShowArrival, setNoShowArrival] = useState(null)
  const [isCheckInOpen, setIsCheckInOpen] = useState(false)
  const [isFolioOpen, setIsFolioOpen] = useState(false)
  const [isInvoiceOpen, setIsInvoiceOpen] = useState(false)
  const [isZReportOpen, setIsZReportOpen] = useState(false)
  const [isNoShowModalOpen, setIsNoShowModalOpen] = useState(false)

  // Lock body scroll when No-Show confirmation modal is active
  useEffect(() => {
    if (!isNoShowModalOpen) return
    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsNoShowModalOpen(false)
        setNoShowArrival(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = originalOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isNoShowModalOpen])

  // Calculations for KPI Ribbons
  const occupiedCount = rooms.filter((r) => r.status === 'OCCUPIED').length
  const availableCount = rooms.filter((r) => r.status === 'AVAILABLE' || r.status === 'INSPECTED').length
  const dirtyCount = rooms.filter((r) => r.status === 'DIRTY' || r.status === 'CLEANING').length
  const occupancyRate = rooms.length > 0 ? Math.round((occupiedCount / rooms.length) * 100) : 0

  // Modal Handlers
  const handleOpenCheckIn = (room) => {
    const match = arrivals.find((a) => a.roomNumber === room.roomNumber) || {
      id: `WALKIN-${Date.now().toString().slice(-4)}`,
      isWalkIn: true,
      guest: '',
      phone: '',
      guestEmail: '',
      identificationNumber: '',
      roomNumber: room.roomNumber,
      advancePaid: 0,
      totalValuation: room.nightlyRate || 0,
      nightlyRate: room.nightlyRate || 0,
      nights: 1,
    }
    setSelectedArrival(match)
    setIsCheckInOpen(true)
  }

  const handleCheckInArrival = (arrival) => {
    setSelectedArrival(arrival)
    setIsCheckInOpen(true)
  }

  const handleMarkNoShow = (arrival) => {
    setNoShowArrival(arrival)
    setIsNoShowModalOpen(true)
  }

  const handleConfirmNoShow = () => {
    if (!noShowArrival) return
    markNoShow(
      noShowArrival.id,
      noShowArrival.roomNumber,
      currentUser?.name ? `${currentUser.name} (Front Desk)` : 'Front Desk Officer'
    )
    setIsNoShowModalOpen(false)
    setNoShowArrival(null)
  }

  const handleOpenFolio = (room) => {
    setSelectedRoom(room)
    setIsFolioOpen(true)
  }

  const handleOpenInvoice = (room) => {
    setSelectedRoom(room)
    setIsInvoiceOpen(true)
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-slate-900 font-sans-clean antialiased selection:bg-emerald-100 selection:text-emerald-950">
      {/* 1. TOP OPERATIONAL HEADER (Ultra-Clean Quiet Luxury Header) */}
      <header className="sticky top-0 z-40 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-slate-200/80">
        {/* Mobile Header (<640px) */}
        <div className="sm:hidden px-4 py-3 flex items-center justify-between gap-2">
          {/* Left: Navigation & Brand */}
          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="w-8 h-8 flex items-center justify-center text-xs font-mono text-slate-600 hover:text-slate-950 font-bold"
              title="Return to Hotel Overview"
            >
              &larr;
            </Link>
            <span className="font-serif-grand text-base font-bold tracking-tight text-slate-900">STAYZA</span>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200/80 font-mono text-[9px] text-slate-800 font-bold uppercase tracking-wider">
              Front Desk
            </span>
          </div>

          {/* Right: Shift Action & Exit */}
          <div className="flex items-center gap-2 text-xs font-mono">
            <button
              type="button"
              onClick={() => setIsZReportOpen(true)}
              className={`px-3 py-1.5 text-[11px] font-mono uppercase font-bold tracking-wider rounded-xl transition-all cursor-pointer shadow-xs min-h-[36px] flex items-center shrink-0 active:scale-95 ${
                shiftSession?.status === 'CLOSED'
                  ? 'bg-amber-800 hover:bg-amber-900 text-white'
                  : 'bg-slate-900 hover:bg-slate-800 text-[#FFF0CA]'
              }`}
            >
              {shiftSession?.status === 'CLOSED' ? 'Handover' : 'Shift'}
            </button>
            <button
              type="button"
              onClick={logout}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 hover:border-slate-300 text-[10px] text-slate-600 hover:text-red-700 font-mono uppercase font-bold cursor-pointer transition-colors active:scale-95 min-h-[36px]"
            >
              Exit
            </button>
          </div>
        </div>

        {/* Desktop Header (>=640px) — Clean Balanced Brand & Identity Header */}
        <div className="hidden sm:flex max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 py-3.5 items-center justify-between gap-4">
          
          {/* Left Column: Return to Overview & Station Brand Badge */}
          <div className="flex items-center gap-4 shrink-0">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-mono tracking-wider text-slate-500 hover:text-slate-900 uppercase font-semibold transition-colors"
              title="Return to Hotel Overview"
            >
              <span>&larr;</span>
              <span className="hidden md:inline">Overview</span>
            </Link>
            <span className="text-slate-300">|</span>
            <div className="flex items-center gap-2.5">
              <span className="font-serif-grand text-lg font-bold tracking-tight text-slate-900">STAYZA</span>
              <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200/80 font-mono text-[10px] text-slate-800 font-bold uppercase tracking-wider">
                Front Desk
              </span>
            </div>
          </div>

          {/* Right Column: Staff Profile, Shift Closing & Exit Pill */}
          <div className="flex items-center gap-3 shrink-0">
            {/* Operator Staff Identity */}
            <div className="hidden lg:flex items-center gap-2 text-xs font-mono">
              <div className="w-6 h-6 rounded-full bg-slate-900 text-[#FFF0CA] flex items-center justify-center font-bold text-[10px] select-none shadow-2xs">
                {(currentUser?.name || shiftSession?.staffName || 'Front Desk').charAt(0).toUpperCase()}
              </div>
              <span className="text-slate-700 font-medium">
                {currentUser?.name || shiftSession?.staffName || 'Front Desk'}
              </span>
              {shiftSession?.status === 'CLOSED' && (
                <span className="text-[10px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                  Closed
                </span>
              )}
            </div>

            <span className="hidden lg:inline text-slate-300">|</span>

            {/* Shift Closing CTA Button (Tactile 40px rounded luxury) */}
            <button
              type="button"
              onClick={() => setIsZReportOpen(true)}
              className={`min-h-[40px] px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-xs flex items-center gap-1.5 cursor-pointer active:scale-95 ${
                shiftSession?.status === 'CLOSED'
                  ? 'bg-amber-800 hover:bg-amber-900 text-white'
                  : 'bg-slate-900 hover:bg-slate-800 text-[#FFF0CA]'
              }`}
            >
              <span>{shiftSession?.status === 'CLOSED' ? 'Handover Shift' : 'Shift Closing'}</span>
              <span>&rarr;</span>
            </button>

            {/* Exit Pill Button */}
            <button
              type="button"
              onClick={logout}
              className="min-h-[40px] px-3.5 py-2 border border-slate-200 hover:border-slate-300 text-slate-600 hover:text-red-700 font-mono text-xs font-semibold uppercase tracking-wider rounded-xl transition-colors cursor-pointer active:scale-95 shadow-2xs"
            >
              Exit
            </button>
          </div>
        </div>
      </header>

      {/* 2. MAIN WORKSPACE */}
      <main className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 py-5 sm:py-8 space-y-6 sm:space-y-8">
        {/* Operational Summary & Search Bar (Structured, Non-Empty, Strictly Zero Icons) */}
        <div className="bg-white border border-slate-200/90 rounded-[2px] p-4 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-5 sm:gap-6">
          <div className="space-y-2.5 sm:space-y-1 w-full md:w-auto">
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-slate-400 font-bold block">
              Today's Front Desk Summary
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs font-mono">
              <div className="p-2 sm:p-0 bg-slate-50 sm:bg-transparent rounded-[2px] sm:rounded-none">
                <span className="text-slate-400 block text-[10px] uppercase">Arrivals</span>
                <strong className="text-sm sm:text-base text-slate-900 font-bold">{arrivals.length} Incoming</strong>
              </div>
              <div className="p-2 sm:p-0 bg-slate-50 sm:bg-transparent rounded-[2px] sm:rounded-none sm:border-l sm:border-slate-200 sm:pl-5">
                <span className="text-slate-400 block text-[10px] uppercase">Departures</span>
                <strong className="text-sm sm:text-base text-slate-900 font-bold">{occupiedCount} Due Today</strong>
              </div>
              <div className="p-2 sm:p-0 bg-slate-50 sm:bg-transparent rounded-[2px] sm:rounded-none sm:border-l sm:border-slate-200 sm:pl-5">
                <span className="text-slate-400 block text-[10px] uppercase">House Occupancy</span>
                <strong className="text-sm sm:text-base text-slate-900 font-bold">{occupancyRate}% ({occupiedCount}/{rooms.length})</strong>
              </div>
              <div className="p-2 sm:p-0 bg-slate-50 sm:bg-transparent rounded-[2px] sm:rounded-none sm:border-l sm:border-slate-200 sm:pl-5">
                <span className="text-slate-400 block text-[10px] uppercase">Ready to Check-In</span>
                <strong className="text-sm sm:text-base text-emerald-950 font-bold">{availableCount} Suites</strong>
              </div>
              <div className="col-span-2 sm:col-span-1 p-2 sm:p-0 bg-slate-50 sm:bg-transparent rounded-[2px] sm:rounded-none sm:border-l sm:border-slate-200 sm:pl-5">
                <span className="text-slate-400 block text-[10px] uppercase">Needs Cleaning</span>
                <strong className="text-sm sm:text-base text-amber-900 font-bold">{dirtyCount} Suites</strong>
              </div>
            </div>
          </div>

          <div className="w-full md:w-80 space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-semibold">
              Instant Search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Type guest name, suite #, phone..."
              className="w-full px-3.5 py-2.5 bg-[#FAF8F5] border border-slate-200/90 rounded-[2px] text-xs font-mono text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-900 transition-colors"
            />
          </div>
        </div>

        {/* Tab Controls & Property Filter Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 pb-3">
          {/* Tab Buttons with zero scrollbars */}
          <div className="flex items-center gap-2 sm:gap-2.5 overflow-x-auto scrollbar-none no-scrollbar [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pb-1 sm:pb-0">
            <button
              type="button"
              onClick={() => setActiveTab('QUEUE')}
              className={`px-3.5 sm:px-4 py-2 sm:py-2.5 text-xs font-mono uppercase font-bold tracking-wider rounded-xl cursor-pointer transition-all whitespace-nowrap min-h-[38px] sm:min-h-[44px] flex items-center shadow-xs active:scale-98 ${
                activeTab === 'QUEUE'
                  ? 'bg-slate-900 text-[#FFF0CA]'
                  : 'bg-white hover:bg-slate-50 border border-slate-200 text-slate-700'
              }`}
            >
              Today's Guest Desk ({arrivals.length + occupiedCount})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('RACK')}
              className={`px-3.5 sm:px-4 py-2 sm:py-2.5 text-xs font-mono uppercase font-bold tracking-wider rounded-xl cursor-pointer transition-all whitespace-nowrap min-h-[38px] sm:min-h-[44px] flex items-center shadow-xs active:scale-98 ${
                activeTab === 'RACK'
                  ? 'bg-slate-900 text-[#FFF0CA]'
                  : 'bg-white hover:bg-slate-50 border border-slate-200 text-slate-700'
              }`}
            >
              All {rooms.length} Suites Status
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('ORDERS')}
              className={`px-3.5 sm:px-4 py-2 sm:py-2.5 text-xs font-mono uppercase font-bold tracking-wider rounded-xl cursor-pointer transition-all whitespace-nowrap min-h-[38px] sm:min-h-[44px] flex items-center gap-2 shadow-xs active:scale-98 ${
                activeTab === 'ORDERS'
                  ? 'bg-slate-900 text-[#FFF0CA]'
                  : 'bg-white hover:bg-slate-50 border border-slate-200 text-slate-700'
              }`}
            >
              <span>Guest Orders &amp; Room Service</span>
              {pendingOrdersCount > 0 ? (
                <span className={`w-5 h-5 rounded-full text-[10px] flex items-center justify-center font-bold ${
                  activeTab === 'ORDERS' ? 'bg-[#FFF0CA] text-slate-950' : 'bg-slate-900 text-[#FFF0CA]'
                }`}>
                  {pendingOrdersCount}
                </span>
              ) : (
                <span className="text-[10px] text-slate-400 font-mono">({locationFilteredRequests.length})</span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('AVAILABILITY')}
              className={`px-3.5 sm:px-4 py-2 sm:py-2.5 text-xs font-mono uppercase font-bold tracking-wider rounded-xl cursor-pointer transition-all whitespace-nowrap min-h-[38px] sm:min-h-[44px] flex items-center gap-2 shadow-xs active:scale-98 ${
                activeTab === 'AVAILABILITY'
                  ? 'bg-slate-900 text-[#FFF0CA]'
                  : 'bg-white hover:bg-slate-50 border border-slate-200 text-slate-700'
              }`}
            >
              Room Availability &amp; Early Check-In
            </button>
          </div>

          {/* Branch Select Filter Dropdown (Right-aligned, zero overflow) */}
          <div className="shrink-0 flex items-center self-start sm:self-center">
            <BranchSelectDropdown
              value={selectedLocation}
              onChange={setSelectedLocation}
              align="right"
              ariaLabel="Filter Front Desk by Property"
            />
          </div>
        </div>

        {/* Views */}
        {activeTab === 'QUEUE' && (
          <ArrivalsList
            arrivals={arrivals}
            rooms={rooms}
            onCheckInArrival={handleCheckInArrival}
            onOpenFolio={handleOpenFolio}
            onOpenInvoice={handleOpenInvoice}
            onMarkNoShow={handleMarkNoShow}
            searchQuery={searchQuery}
          />
        )}
        {activeTab === 'RACK' && (
          <RoomRack
            rooms={rooms}
            activeFilter={roomFilter}
            setActiveFilter={setRoomFilter}
            onOpenCheckIn={handleOpenCheckIn}
            onOpenFolio={handleOpenFolio}
            onOpenInvoice={handleOpenInvoice}
            searchQuery={searchQuery}
          />
        )}
        {activeTab === 'ORDERS' && (
          <div className="bg-white border border-slate-200/90 rounded-[2px] p-4 sm:p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-slate-400 block">
                  GUEST SERVICE &amp; DINING ORDERS
                </span>
                <h3 className="font-serif-grand text-xl sm:text-2xl text-slate-900 mt-0.5">
                  Guest Room Service &amp; Orders Queue
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                {[
                  { id: 'ALL', label: `All (${locationFilteredRequests.length})` },
                  { id: 'PENDING', label: `Pending (${pendingOrdersCount})` },
                  { id: 'DELIVERED', label: `Delivered (${Math.max(0, locationFilteredRequests.length - pendingOrdersCount)})` },
                ].map((f) => {
                  const active = orderStatusFilter === f.id
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setOrderStatusFilter(f.id)}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-mono uppercase font-bold tracking-wider cursor-pointer transition-colors border min-h-[34px] ${
                        active
                          ? 'bg-slate-900 text-[#FFF0CA] border-slate-900'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      {f.label}
                    </button>
                  )
                })}
                <button
                  type="button"
                  onClick={() => setOrderTimeSort((prev) => (prev === 'OLDEST' ? 'NEWEST' : 'OLDEST'))}
                  className="px-3 py-1.5 rounded-lg text-[11px] font-mono uppercase font-bold tracking-wider cursor-pointer transition-colors border min-h-[34px] bg-slate-100 text-slate-800 border-slate-200 hover:border-slate-400"
                >
                  {orderTimeSort === 'OLDEST' ? 'Time: Oldest First' : 'Time: Newest First'}
                </button>
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="py-12 text-center text-slate-500 font-mono text-xs">
                <p className="font-bold text-slate-700">No room service orders matching selected filter</p>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Mobile View: Vertical Cards */}
                <div className="sm:hidden space-y-3">
                  {filteredOrders.map((req) => {
                    const isRoomDnd = Boolean(req.isDND || rooms.find((r) => r.roomNumber === req.roomNumber)?.isDND)
                    return (
                    <div
                      key={req.id}
                      className="p-4 bg-[#FAF8F5] border border-slate-200 rounded-[2px] space-y-2.5 text-xs font-mono"
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <strong className="text-slate-900 font-bold block text-sm">
                              {req.roomNumber}
                            </strong>
                            {isRoomDnd && (
                              <span className="px-1.5 py-0.5 rounded-[2px] text-[9px] font-bold uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200">
                                Privacy ON (DND)
                              </span>
                            )}
                          </div>
                          <span className="text-slate-500 text-[11px]">{req.guestName}</span>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                            req.status === 'DELIVERED'
                              ? 'bg-emerald-100 text-emerald-900 border border-emerald-200'
                              : 'bg-amber-100 text-amber-900 border border-amber-200 animate-pulse'
                          }`}
                        >
                          {req.status}
                        </span>
                      </div>

                      <div className="border-t border-slate-200/60 pt-2 flex justify-between items-center text-slate-700">
                        <span>{req.request || req.title}</span>
                        <strong className="text-slate-900">PKR {(req.price || 0).toLocaleString()}</strong>
                      </div>

                      <div className="flex justify-between items-center text-[10px] text-slate-400 pt-1">
                        <span>Time: {req.requestedAt || 'Just Now'}</span>
                        {req.status !== 'DELIVERED' ? (
                          <button
                            type="button"
                            onClick={() => markServiceDelivered(req.id, currentUser?.name || 'Front Desk')}
                            className="px-3 py-1.5 bg-[#0E1201] text-[#FFF0CA] font-bold uppercase tracking-wider rounded-[2px] cursor-pointer min-h-[36px]"
                          >
                            Mark Delivered &rarr;
                          </button>
                        ) : (
                          <span className="text-emerald-700 font-bold">✓ Delivered to Room</span>
                        )}
                      </div>
                    </div>
                    )
                  })}
                </div>

                {/* Desktop View: Full Clean Ledger */}
                <div className="hidden sm:block overflow-x-auto">
                  <table className="w-full text-xs font-mono border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-y border-slate-200">
                        <th className="py-2.5 px-4 text-left">Room / Suite</th>
                        <th className="py-2.5 px-4 text-left">Guest</th>
                        <th className="py-2.5 px-4 text-left">Requested Service / Order</th>
                        <th className="py-2.5 px-4 text-right">Amount (PKR)</th>
                        <th className="py-2.5 px-4 text-center">Time</th>
                        <th className="py-2.5 px-4 text-center">Status</th>
                        <th className="py-2.5 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredOrders.map((req) => {
                        const isRoomDnd = Boolean(req.isDND || rooms.find((r) => r.roomNumber === req.roomNumber)?.isDND)
                        return (
                        <tr key={req.id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="py-3 px-4 font-bold text-slate-900">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span>{req.roomNumber}</span>
                              {isRoomDnd && (
                                <span className="px-1.5 py-0.5 rounded-[2px] text-[9px] font-bold uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200">
                                  DND
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-slate-700">{req.guestName}</td>
                          <td className="py-3 px-4 text-slate-900 font-medium">
                            <span className="block">{req.request || req.title}</span>
                            <span className="text-[10px] text-slate-400 uppercase">{req.category || 'Dining'}</span>
                          </td>
                          <td className="py-3 px-4 text-right font-bold text-slate-900">
                            {(req.price || 0).toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-center text-slate-500 text-[11px] whitespace-nowrap">
                            {req.createdAt ? (
                              <>
                                <span className="text-slate-700 font-semibold">
                                  {new Date(req.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', timeZone: 'Asia/Karachi' })}
                                </span>
                                {' · '}
                                <span>
                                  {new Date(req.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Karachi' })}
                                </span>
                              </>
                            ) : (req.time || req.requestedAt || 'Just Now')}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span
                              className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                                req.status === 'DELIVERED'
                                  ? 'bg-emerald-100 text-emerald-900 border border-emerald-200'
                                  : 'bg-amber-100 text-amber-900 border border-amber-200'
                              }`}
                            >
                              {req.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            {req.status !== 'DELIVERED' ? (
                              <button
                                type="button"
                                onClick={() => markServiceDelivered(req.id, currentUser?.name || 'Front Desk')}
                                className="px-3 py-1.5 bg-[#0E1201] hover:bg-slate-900 text-[#FFF0CA] text-[10px] font-bold uppercase tracking-wider rounded-[2px] transition-colors cursor-pointer"
                              >
                                Mark Delivered
                              </button>
                            ) : (
                              <span className="text-[11px] text-emerald-700 font-bold">✓ Delivered</span>
                            )}
                          </td>
                        </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: ROOM AVAILABILITY & EARLY CHECK-IN MATRIX */}
        {activeTab === 'AVAILABILITY' && (
          <StaffAvailabilityView
            arrivals={arrivals}
            onEarlyCheckIn={checkInGuest}
            actorName={currentUser?.name ? `${currentUser.name} (Front Desk)` : 'Front Desk Officer'}
          />
        )}
      </main>

      {/* Modals */}
      <CheckInModal
        isOpen={isCheckInOpen}
        onClose={() => setIsCheckInOpen(false)}
        selectedArrival={selectedArrival}
        rooms={rooms}
        onRequestRushCleaning={(roomNum, guestName) => {
          if (requestGuestService) {
            requestGuestService(roomNum, guestName, 'URGENT: Rush Cleaning Requested by Front Desk', 0, 'Housekeeping')
          }
          showToast({
            type: 'info',
            title: 'Rush Cleaning Requested',
            message: `Priority cleaning alert sent to Housekeeping for ${roomNum}.`,
          })
        }}
        onConfirmCheckIn={(arrivalId, targetRoom, options) =>
          checkInGuest(arrivalId, targetRoom, {
            ...options,
            guest: selectedArrival?.guest,
            guestName: selectedArrival?.guest,
            guestPhone: selectedArrival?.phone,
            nights: selectedArrival?.nights,
            totalValuation: selectedArrival?.totalValuation,
            advancePaid: selectedArrival?.advancePaid,
            actorName: currentUser?.name ? `${currentUser.name} (Front Desk)` : 'Front Desk Officer',
          })
        }
      />

      <AddChargeModal
        isOpen={isFolioOpen}
        onClose={() => setIsFolioOpen(false)}
        selectedRoom={selectedRoom}
        onAddIncidental={addIncidental}
      />

      <CheckoutInvoiceModal
        isOpen={isInvoiceOpen}
        onClose={() => setIsInvoiceOpen(false)}
        selectedRoom={selectedRoom}
        onConfirmCheckout={(roomNumber, options) =>
          checkOutGuest(roomNumber, {
            ...options,
            actorName: currentUser?.name ? `${currentUser.name} (Front Desk)` : 'Front Desk Officer',
          })
        }
      />

      <ShiftClosingModal
        isOpen={isZReportOpen}
        onClose={() => setIsZReportOpen(false)}
        currentUser={currentUser}
        shiftSession={shiftSession}
        openCashierShift={openCashierShift}
      />

      {/* In-App Confirmation Modal for No-Show & Room Release (Fix 5: Clean redesign & trap-free) */}
      {isNoShowModalOpen && noShowArrival && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="no-show-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsNoShowModalOpen(false)
              setNoShowArrival(null)
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overscroll-contain cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FAF8F5] border border-stone-200/90 rounded-xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto overscroll-contain cursor-default"
          >
            {/* Header with Title & Dedicated Close (X) Button */}
            <div className="flex items-start justify-between gap-4 border-b border-stone-200/80 pb-4">
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-amber-900 font-bold block">
                  FRONT DESK &bull; UNCLAIMED RESERVATION
                </span>
                <h3 id="no-show-modal-title" className="font-serif-grand text-xl sm:text-2xl font-bold text-slate-900 mt-1 leading-tight">
                  Guest No-Show &amp; Room Release
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsNoShowModalOpen(false)
                  setNoShowArrival(null)
                }}
                aria-label="Close modal"
                className="shrink-0 w-11 h-11 -mt-1.5 -mr-2 rounded-lg hover:bg-stone-200/70 flex items-center justify-center text-slate-400 hover:text-slate-900 text-xl cursor-pointer transition-colors font-bold"
              >
                &times;
              </button>
            </div>

            <p className="text-[13px] text-slate-600 leading-relaxed">
              The guest has not checked in for their scheduled arrival for{' '}
              <strong className="text-slate-900 font-mono whitespace-nowrap">Suite {noShowArrival.roomNumber}</strong>. Releasing this reservation will return the suite to{' '}
              <strong className="text-emerald-700 font-semibold">AVAILABLE</strong> on the room rack for walk-in arrivals.
            </p>

            {/* Summary Details */}
            <div className="bg-white border border-stone-200/80 rounded-lg p-4 space-y-2.5 text-xs font-mono">
              <div className="flex justify-between items-center gap-4">
                <span className="text-slate-500 uppercase shrink-0">Guest</span>
                <span className="font-bold text-slate-900 font-sans-clean text-right truncate">{noShowArrival.guest}</span>
              </div>
              <div className="flex justify-between items-center gap-4 border-t border-slate-100 pt-2.5">
                <span className="text-slate-500 uppercase shrink-0">Reserved Suite</span>
                <span className="font-bold text-slate-900 whitespace-nowrap">{noShowArrival.roomNumber}</span>
              </div>
              {noShowArrival.bookingRef && (
                <div className="flex justify-between items-center gap-4 border-t border-slate-100 pt-2.5">
                  <span className="text-slate-500 uppercase shrink-0">Booking Reference</span>
                  <span className="font-bold text-slate-900 font-mono whitespace-nowrap">{noShowArrival.bookingRef}</span>
                </div>
              )}
              <div className="flex justify-between items-center gap-4 border-t border-slate-100 pt-2.5">
                <span className="text-slate-500 uppercase shrink-0">
                  {noShowArrival.advancePercent || systemSettings?.depositRate || 30}% Advance Deposit
                </span>
                <span className="font-bold text-slate-900 font-mono whitespace-nowrap">
                  PKR {Number(noShowArrival.advancePaid || 0).toLocaleString()}
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-3 border-t border-stone-200/70">
              <button
                type="button"
                onClick={() => {
                  setIsNoShowModalOpen(false)
                  setNoShowArrival(null)
                }}
                className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 bg-white border border-stone-200 hover:bg-stone-100 text-[11px] font-mono font-semibold uppercase tracking-wider text-slate-700 hover:text-slate-950 rounded-lg whitespace-nowrap transition-colors cursor-pointer"
              >
                Keep Reservation
              </button>
              <button
                type="button"
                onClick={handleConfirmNoShow}
                className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-[#0E1201] hover:bg-slate-900 text-[#FFF0CA] text-[11px] font-mono uppercase tracking-wider font-bold rounded-lg whitespace-nowrap inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm"
              >
                <span>Release to Available</span>
                <span aria-hidden="true">&rarr;</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
