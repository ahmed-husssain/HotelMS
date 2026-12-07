import React, { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useHotelData } from '../context/HotelDataContext'
import CleaningQueue from '../components/housekeeping/CleaningQueue'
import GuestRequests from '../components/housekeeping/GuestRequests'
import MaintenanceList from '../components/housekeeping/MaintenanceList'
import NewTicketModal from '../components/housekeeping/NewTicketModal'
import SuppliesInventory from '../components/housekeeping/SuppliesInventory'
import BranchSelectDropdown from '../components/pms/BranchSelectDropdown'
import BrandLogo from '../components/BrandLogo'

/**
 * HousekeepingPage — LuxuryStay Architectural Housekeeping Terminal
 * 
 * Strict Compliance:
 * - AGENTS.md Architectural Constitution
 * - Option A: Architectural Floor Matrix with high-craft typography
 * - Plain, simple English (no jargon, immediately understandable on first glance)
 * - Strict Zero-Icon Protocol (no SVGs, no emojis, no icon fonts)
 * - Touch-first mobile compliance (minimum 44x44px touch targets)
 */
export default function HousekeepingPage() {
  const { currentUser, logout } = useAuth()
  const {
    rooms: allRooms,
    guestRequests,
    maintenanceTickets,
    inventory,
    selectedLocation,
    setSelectedLocation,
    updateCleaningTask,
    certifyRoomReady,
    markServiceDelivered,
    createMaintenanceTicket,
    restockInventory,
  } = useHotelData()

  // Filter rooms based on active branch selection
  const rooms = useMemo(() => {
    if (!selectedLocation || selectedLocation === 'all') return allRooms
    return allRooms.filter((r) => (r.locationId || 'sindh-coast') === selectedLocation)
  }, [allRooms, selectedLocation])

  // Navigation Tabs: 'CLEANING' | 'REQUESTS' | 'MAINTENANCE' | 'SUPPLIES'
  const [activeTab, setActiveTab] = useState('CLEANING')
  const [isNewTicketModalOpen, setIsNewTicketModalOpen] = useState(false)
  const [prefilledRoomNumber, setPrefilledRoomNumber] = useState('')

  // Operational Counts (strict non-overlapping status buckets)
  const dirtyCount = rooms.filter((r) => r.status === 'DIRTY').length
  const cleaningCount = rooms.filter((r) => r.status === 'CLEANING').length
  const readyCount = rooms.filter((r) => r.status === 'AVAILABLE' || r.status === 'INSPECTED').length
  const pendingRequestsCount = guestRequests.filter((r) => r.status === 'PENDING').length

  const handleLogTicket = (ticketData) => {
    createMaintenanceTicket(ticketData, currentUser?.name || 'Housekeeping Staff')
  }

  const handleOpenRoomTicket = (roomNumber) => {
    setPrefilledRoomNumber(roomNumber)
    setActiveTab('MAINTENANCE')
    setIsNewTicketModalOpen(true)
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-slate-900 font-sans-clean antialiased selection:bg-emerald-100 selection:text-emerald-950 overflow-x-hidden">
      {/* 1. TOP OPERATIONAL HEADER (Admin Panel Style — Zero Forward Slashes) */}
      {/* Desktop & Laptop View (md:flex) — Responsive with zero text collision */}
      <header className="sticky top-0 z-40 bg-[#FAF8F5]/90 backdrop-blur-md border-b border-slate-200/60 px-4 sm:px-6 lg:px-12 py-3 hidden md:flex items-center justify-between gap-4">
        {/* Left: Return to Overview & Station Identity */}
        <div className="flex items-center gap-3 min-w-0 shrink">
          <Link
            to="/"
            className="group inline-flex items-center gap-1.5 text-xs font-mono tracking-wider text-slate-600 hover:text-slate-950 uppercase transition-colors shrink-0"
          >
            <span>&larr;</span>
            <span className="hidden lg:inline">Hotel Overview</span>
          </Link>
          <span className="text-slate-300">|</span>
          <div className="flex items-center gap-2 text-xs font-mono text-slate-800 font-bold uppercase tracking-wider truncate">
            <span>Housekeeping</span>
            <span className="hidden xl:inline text-slate-400 font-normal">&bull; Turns &amp; Maintenance</span>
          </div>
        </div>

        {/* Center: Brand Wordmark (Identical to Admin Panel) */}
        <div className="shrink-0">
          <BrandLogo variant="wordmark" theme="dark" size="sm" />
        </div>

        {/* Right: Reception Shortcut, Staff Name & Exit */}
        <div className="flex items-center gap-3 shrink-0">
          {currentUser?.role === 'admin' && (
            <Link
              to="/reception"
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-[10px] font-mono uppercase font-bold tracking-wider rounded-lg transition-colors whitespace-nowrap shrink-0 shadow-2xs"
            >
              Reception &rarr;
            </Link>
          )}

          <div className="flex items-center gap-2 pl-3 border-l border-slate-300 text-xs font-mono shrink-0">
            <span className="text-slate-500 hidden lg:inline">{currentUser?.name || 'Housekeeping Lead'}</span>
            <span className="text-slate-500 lg:hidden font-bold">HK</span>
            <button
              type="button"
              onClick={logout}
              className="text-[10px] text-red-700 hover:underline uppercase font-bold cursor-pointer"
            >
              Exit
            </button>
          </div>
        </div>
      </header>

      {/* Mobile-Only Header (< md) — Zero collision, clean alignment, zero overflow */}
      <header className="sticky top-0 z-40 bg-[#FAF8F5]/90 backdrop-blur-md border-b border-slate-200/60 px-3.5 py-2.5 flex md:hidden items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Link
            to="/"
            className="text-xs font-mono text-slate-600 hover:text-slate-950 p-1 shrink-0"
            title="Hotel Overview"
          >
            <span>&larr;</span>
          </Link>
          <BrandLogo variant="wordmark" theme="dark" size="sm" />
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-mono font-bold tracking-wider uppercase bg-slate-100 text-slate-800 border border-slate-200 shrink-0">
            <span>Housekeeping</span>
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {currentUser?.role === 'admin' && (
            <Link
              to="/reception"
              className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 text-[10px] font-mono uppercase font-bold tracking-wider rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Reception &rarr;
            </Link>
          )}
          <button
            type="button"
            onClick={logout}
            className="text-[10px] font-mono text-red-700 hover:underline uppercase font-bold cursor-pointer px-1 py-1"
          >
            Exit
          </button>
        </div>
      </header>

      {/* 2. MAIN WORKSPACE */}
      <main className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 py-8 space-y-8">
        
        {/* Page Title & Operational KPI Ribbon */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between border-b border-slate-200/90 pb-6 gap-6">
          <div>
            <div className="inline-block text-[11px] font-mono uppercase tracking-[0.2em] font-bold text-emerald-950 bg-emerald-50 border border-emerald-200/80 px-2.5 py-1 mb-2">
              Daily Room Cleaning
            </div>
            <h1 className="font-serif-grand text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
              Housekeeping Floor Plan
            </h1>
          </div>

          {/* 4 Clean Metric Cards (Space Grotesk, Zero Icons, Plain English) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white p-3 border border-slate-200 shadow-xs">
            <div className="px-3 sm:px-4 py-1.5 border-r border-slate-200">
              <div className="text-[10px] font-mono uppercase tracking-widest text-rose-700 font-semibold">Needs Cleaning</div>
              <div className="font-mono text-xl sm:text-2xl font-bold text-rose-900">{dirtyCount}</div>
              <div className="text-[10px] font-mono text-slate-500">Rooms Due</div>
            </div>
            <div className="px-3 sm:px-4 py-1.5 border-r border-slate-200">
              <div className="text-[10px] font-mono uppercase tracking-widest text-amber-700 font-semibold">Being Cleaned</div>
              <div className="font-mono text-xl sm:text-2xl font-bold text-amber-900">{cleaningCount}</div>
              <div className="text-[10px] font-mono text-slate-500">Staff in Room</div>
            </div>
            <div className="px-3 sm:px-4 py-1.5 border-r border-slate-200">
              <div className="text-[10px] font-mono uppercase tracking-widest text-emerald-700 font-semibold">Clean &amp; Ready</div>
              <div className="font-mono text-xl sm:text-2xl font-bold text-emerald-950">{readyCount}</div>
              <div className="text-[10px] font-mono text-slate-500">Ready for Guests</div>
            </div>
            <div className="px-3 sm:px-4 py-1.5">
              <div className="text-[10px] font-mono uppercase tracking-widest text-slate-600 font-semibold">Guest Requests</div>
              <div className="font-mono text-xl sm:text-2xl font-bold text-slate-900">{pendingRequestsCount}</div>
              <div className="text-[10px] font-mono text-slate-500">Awaiting Delivery</div>
            </div>
          </div>
        </div>

        {/* 4 Core Housekeeping Tabs + Branch Selector Filter (Matches Front Desk Pattern) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 gap-3 pb-2 sm:pb-0">
          <div className="flex overflow-x-auto scrollbar-none no-scrollbar [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden gap-1 text-xs font-mono">
            <button
              type="button"
              onClick={() => setActiveTab('CLEANING')}
              className={`min-h-[44px] px-5 py-3 uppercase font-bold tracking-wider cursor-pointer border-b-2 transition-all shrink-0 ${
                activeTab === 'CLEANING'
                  ? 'border-slate-900 text-slate-900 bg-white'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Rooms to Clean ({rooms.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('REQUESTS')}
              className={`min-h-[44px] px-5 py-3 uppercase font-bold tracking-wider cursor-pointer border-b-2 transition-all shrink-0 ${
                activeTab === 'REQUESTS'
                  ? 'border-slate-900 text-slate-900 bg-white'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Guest Requests ({pendingRequestsCount} Pending)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('MAINTENANCE')}
              className={`min-h-[44px] px-5 py-3 uppercase font-bold tracking-wider cursor-pointer border-b-2 transition-all shrink-0 ${
                activeTab === 'MAINTENANCE'
                  ? 'border-slate-900 text-slate-900 bg-white'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Broken &amp; Maintenance ({maintenanceTickets.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('SUPPLIES')}
              className={`min-h-[44px] px-5 py-3 uppercase font-bold tracking-wider cursor-pointer border-b-2 transition-all shrink-0 ${
                activeTab === 'SUPPLIES'
                  ? 'border-slate-900 text-slate-900 bg-white'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Linen &amp; Supplies ({inventory.length || 7})
            </button>
          </div>

          {/* Minimalist Branch Select Filter Dropdown (Zero green dots, clean typography) */}
          <div className="shrink-0 flex items-center self-start sm:self-center">
            <BranchSelectDropdown
              value={selectedLocation}
              onChange={setSelectedLocation}
              unit="Keys"
              align="right"
              ariaLabel="Filter Housekeeping by Property"
            />
          </div>
        </div>

        {/* Active Tab Views */}
        {activeTab === 'CLEANING' && (
          <CleaningQueue
            rooms={rooms}
            allRooms={allRooms}
            selectedLocation={selectedLocation}
            onSelectLocation={setSelectedLocation}
            onToggleTask={updateCleaningTask}
            onCertifyReady={certifyRoomReady}
            onOpenReportTicket={handleOpenRoomTicket}
          />
        )}

        {activeTab === 'REQUESTS' && (
          <GuestRequests
            requests={guestRequests}
            rooms={rooms}
            onMarkDelivered={markServiceDelivered}
            defaultCity={selectedLocation}
          />
        )}

        {activeTab === 'MAINTENANCE' && (
          <MaintenanceList
            tickets={maintenanceTickets}
            onOpenModal={() => setIsNewTicketModalOpen(true)}
          />
        )}

        {activeTab === 'SUPPLIES' && (
          <SuppliesInventory
            inventory={inventory}
            onRestockItem={restockInventory}
          />
        )}
      </main>

      {/* Maintenance Ticket Modal */}
      <NewTicketModal
        isOpen={isNewTicketModalOpen}
        onClose={() => {
          setIsNewTicketModalOpen(false)
          setPrefilledRoomNumber('')
        }}
        rooms={rooms}
        initialRoomNumber={prefilledRoomNumber}
        onSubmitTicket={handleLogTicket}
      />
    </div>
  )
}
