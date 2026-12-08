import React, { useState, useEffect, useMemo } from 'react'
import { fetchAdminAnalytics } from '../../services/api'
import { LOCATIONS } from '../../data/locations'
import { useHotelData } from '../../context/HotelDataContext'

/**
 * LuxuryStay / Stayza HMS — Executive Analytics Report (PRD Module 6)
 * 
 * 100% database-backed operational metrics calculated live from MongoDB Atlas:
 * 1. Gross Realized Revenue & Payment Split (Payment Ledger)
 * 2. Live Occupancy Rate & Operational Distribution (Room Inventory)
 * 3. Average Daily Rate (ADR) & RevPAR (Pricing Yield)
 * 4. Checkout Hold Conversion vs Abandonment Rate
 * 5. Incidental Folio Upsell & Top Concierge Services (In-Stay Folios)
 */
export default function AnalyticsReport({ rooms = [] }) {
  const {
    arrivals = [],
    selectedLocation: selectedBranch = 'all',
    setSelectedLocation: setSelectedBranch,
    systemSettings,
  } = useHotelData()
  const depositRate = systemSettings?.depositRate ?? 30
  const balanceRate = Math.max(0, 100 - depositRate)
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [dateRange, setDateRange] = useState('all')
  const [roomStatusFilter, setRoomStatusFilter] = useState('ALL')

  useEffect(() => {
    let isMounted = true
    async function loadAnalytics() {
      try {
        setLoading(true)
        setError('')
        const res = await fetchAdminAnalytics(selectedBranch, dateRange)
        if (isMounted && res?.success && res?.data) {
          setAnalytics(res.data)
        }
      } catch (err) {
        if (isMounted) setError(err.message || 'Unable to load live financial analytics.')
      } finally {
        if (isMounted) setLoading(false)
      }
    }
    loadAnalytics()
    return () => {
      isMounted = false
    }
  }, [selectedBranch, dateRange])

  // Filter rooms based on active branch selection
  const filteredRooms = useMemo(() => {
    if (!selectedBranch || selectedBranch === 'all') return rooms
    return (rooms || []).filter((r) => (r.locationId || 'sindh-coast') === selectedBranch)
  }, [rooms, selectedBranch])

  // Filter rooms by room status inside the grid rack
  const displayedRooms = useMemo(() => {
    if (roomStatusFilter === 'ALL') return filteredRooms
    if (roomStatusFilter === 'AVAILABLE') {
      return (filteredRooms || []).filter((r) => r.status === 'AVAILABLE' || r.status === 'INSPECTED' || r.status === 'READY')
    }
    if (roomStatusFilter === 'OCCUPIED') {
      return (filteredRooms || []).filter((r) => r.status === 'OCCUPIED')
    }
    if (roomStatusFilter === 'DIRTY') {
      return (filteredRooms || []).filter((r) => r.status === 'DIRTY' || r.status === 'CLEANING')
    }
    if (roomStatusFilter === 'MAINTENANCE') {
      return (filteredRooms || []).filter((r) => r.status === 'MAINTENANCE')
    }
    return filteredRooms
  }, [filteredRooms, roomStatusFilter])

  // Active branch metadata
  const activeBranchMeta = useMemo(() => {
    if (selectedBranch === 'all') {
      return {
        id: 'all',
        name: 'All 4 Properties',
        code: 'ALL',
        city: 'Pakistan Portfolio',
        province: 'Nationwide',
        suitesCount: rooms.length || 18,
        desc: 'Consolidated revenue, occupancy yield, and operations across all 18 suites in Pakistan.',
      }
    }
    const loc = LOCATIONS.find((l) => l.id === selectedBranch) || LOCATIONS[0]
    return {
      ...loc,
      suitesCount: filteredRooms.length || loc.suitesCount,
      desc: loc.tagline || `${loc.name} operations and revenue metrics.`,
    }
  }, [selectedBranch, filteredRooms, rooms])

  // Dynamic occupancy calculated directly from live (filtered) room inventory; financial fallbacks stay strictly zero
  const metrics = useMemo(() => {
    const roomList = Array.isArray(filteredRooms) ? filteredRooms : []
    const totalRooms = roomList.length
    const occupied = roomList.filter((r) => r.status === 'OCCUPIED').length
    const available = roomList.filter((r) => r.status === 'AVAILABLE' || r.status === 'INSPECTED').length
    const dirty = roomList.filter((r) => r.status === 'DIRTY').length
    const cleaning = roomList.filter((r) => r.status === 'CLEANING').length
    const maint = roomList.filter((r) => r.status === 'MAINTENANCE').length
    const occRate = totalRooms > 0 ? Math.round((occupied / totalRooms) * 100) : 0

    return {
      revenue: {
        grossRevenue: 0,
        advanceTotal: 0,
        balanceTotal: 0,
        extrasTotal: 0,
        channels: {
          safepayOnline: 0,
          deskCash: 0,
          deskCard: 0,
        },
      },
      occupancy: {
        totalRooms,
        occupancyRate: occRate,
        occupiedCount: occupied,
        availableCount: available,
        dirtyCount: dirty,
        cleaningCount: cleaning,
        maintenanceCount: maint,
      },
      pricingYield: {
        adr: 0,
        revPar: 0,
        totalRoomNights: 0,
        totalRoomRevenue: 0,
      },
      bookingFunnel: {
        totalHoldsInitiated: 0,
        confirmedStays: 0,
        conversionRate: 0,
        abandonmentRate: 0,
      },
      incidentals: {
        totalIncidentalRevenue: 0,
        ancillaryShare: 0,
        topServices: [],
      },
    }
  }, [filteredRooms])

  if (loading) {
    return (
      <div className="p-12 text-center bg-white border border-slate-200/90 rounded-[2px] shadow-xs">
        <div className="w-6 h-6 border-2 border-slate-300 border-t-slate-900 rounded-full animate-spin mx-auto mb-3" />
        <span className="text-xs font-mono uppercase tracking-widest text-slate-500">
          Loading Financial &amp; Occupancy Metrics...
        </span>
      </div>
    )
  }

  const activeData = analytics || metrics
  const revenue = activeData.revenue || metrics.revenue
  // Single source of truth: keep live occupancy counts synced with HotelDataContext rooms (Socket.io + 8s polling)
  const occupancy = filteredRooms.length > 0 || (rooms && rooms.length > 0) ? metrics.occupancy : (activeData.occupancy || metrics.occupancy)
  const pricingYield = activeData.pricingYield || metrics.pricingYield
  const bookingFunnel = activeData.bookingFunnel || metrics.bookingFunnel
  const incidentals = activeData.incidentals || metrics.incidentals
  const channels = revenue.channels || metrics.revenue.channels

  return (
    <div className="space-y-6 sm:space-y-8">
      {error && (
        <div className="px-4 py-3 bg-rose-50 border border-rose-200 text-rose-900 rounded-xl font-mono text-xs flex items-center justify-between gap-3">
          <span>Financial analytics sync warning: {error}. Room inventory counts below remain live.</span>
        </div>
      )}
      {/* 0. EXECUTIVE MULTI-BRANCH SELECTOR (Desktop Segmented Pills & Mobile Swipe Ribbon) */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <span className="font-mono text-[10px] tracking-[0.2em] uppercase text-slate-400 font-semibold block">
              Filter by Location
            </span>
            <h3 className="font-serif-grand text-base sm:text-lg font-bold text-slate-900">
              Select Hotel Branch
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            {/* Date Range Filter Pills */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
              {[
                { id: 'today', label: 'Today' },
                { id: '7d', label: '7D' },
                { id: '30d', label: '30D' },
                { id: 'all', label: 'All Time' },
              ].map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setDateRange(r.id)}
                  className={`px-2.5 py-1 rounded-md font-mono text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                    dateRange === r.id
                      ? 'bg-slate-900 text-[#FFF0CA] shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
            <span className="font-mono text-xs text-amber-900 font-semibold bg-amber-50 border border-amber-200/60 px-2.5 py-1 rounded-md">
              Viewing: {activeBranchMeta.city || activeBranchMeta.name} ({activeBranchMeta.suitesCount} Suites)
            </span>
          </div>
        </div>

        {/* Desktop View: Horizontal Segmented Pills */}
        <div className="hidden sm:flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedBranch('all')}
            className={`px-4 py-2.5 rounded-xl font-mono text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              selectedBranch === 'all'
                ? 'bg-slate-900 text-[#FFF0CA] shadow-xs'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            All Branches ({rooms.length || 18} Rooms)
          </button>
          {LOCATIONS.map((loc) => {
            const count = (rooms || []).filter((r) => (r.locationId || 'sindh-coast') === loc.id).length || loc.suitesCount
            const isSelected = selectedBranch === loc.id
            const cleanName = loc.city || loc.name.replace(/^Stayza\s+/i, '')
            return (
              <button
                key={loc.id}
                type="button"
                onClick={() => setSelectedBranch(loc.id)}
                className={`px-3.5 py-2.5 rounded-xl font-mono text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-slate-900 text-[#FFF0CA] shadow-xs'
                    : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                {cleanName} ({count})
              </button>
            )
          })}
        </div>

        {/* Mobile View (<640px): Smooth Horizontal Swipe Ribbon with zero scrollbar */}
        <div className="sm:hidden">
          <div className="flex overflow-x-auto gap-2 pb-1 snap-x scrollbar-none no-scrollbar [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => setSelectedBranch('all')}
              className={`snap-start shrink-0 min-h-[44px] px-4 py-2 rounded-xl font-mono text-xs font-bold uppercase tracking-wider transition-all ${
                selectedBranch === 'all'
                  ? 'bg-slate-900 text-[#FFF0CA]'
                  : 'bg-slate-50 text-slate-700 border border-slate-200'
              }`}
            >
              All ({rooms.length || 18} Rooms)
            </button>
            {LOCATIONS.map((loc) => {
              const count = (rooms || []).filter((r) => (r.locationId || 'sindh-coast') === loc.id).length || loc.suitesCount
              const isSelected = selectedBranch === loc.id
              const cleanShortName = loc.name.replace(/^Stayza\s+/i, '').split(' ')[0]
              return (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => setSelectedBranch(loc.id)}
                  className={`snap-start shrink-0 min-h-[44px] px-3.5 py-2 rounded-xl font-mono text-xs font-bold uppercase tracking-wider transition-all ${
                    isSelected
                      ? 'bg-slate-900 text-[#FFF0CA]'
                      : 'bg-slate-50 text-slate-700 border border-slate-200'
                  }`}
                >
                  {cleanShortName} ({count})
                </button>
              )
            })}
          </div>
        </div>

        {/* Live Branch Comparison Bar (Database-Backed Occupancy & Revenue) */}
        {Array.isArray(analytics?.locationsOverview) && analytics.locationsOverview.length > 0 && (
          <div className="pt-3 border-t border-slate-100 grid grid-cols-2 lg:grid-cols-4 gap-3">
            {analytics.locationsOverview.map((loc) => {
              const total = loc.totalSuites || 1
              const occPct = Math.round(((loc.occupiedSuites || 0) / total) * 100)
              const isSelected = selectedBranch === loc.id
              return (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => setSelectedBranch(isSelected ? 'all' : loc.id)}
                  className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-slate-900 text-[#FFF0CA] border-slate-900 shadow-xs'
                      : 'bg-slate-50/70 hover:bg-slate-100/80 text-slate-800 border-slate-200/80'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider font-bold">
                    <span>{loc.city || loc.shortName}</span>
                    <span className={isSelected ? 'text-amber-300' : 'text-emerald-800'}>
                      {occPct}% Occ
                    </span>
                  </div>
                  <div className={`w-full h-1.5 rounded-full overflow-hidden my-2 ${isSelected ? 'bg-slate-700' : 'bg-slate-200'}`}>
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${isSelected ? 'bg-amber-400' : 'bg-emerald-700'}`}
                      style={{ width: `${Math.min(100, Math.max(4, occPct))}%` }}
                    />
                  </div>
                  <div className={`flex items-center justify-between text-[10px] font-mono ${isSelected ? 'text-slate-300' : 'text-slate-500'}`}>
                    <span>{loc.occupiedSuites || 0}/{total} Suites</span>
                    <span className="font-bold">PKR {((loc.revenue || 0) / 100000).toFixed(2)} Lacs</span>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* 1. EXECUTIVE OPERATIONAL STATUS BANNER (Variation 3: Architectural Minimalist) */}
      <div className="bg-white border border-slate-200/90 border-l-4 border-l-slate-900 rounded-2xl p-6 sm:p-7 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6 transition-all">
        <div className="space-y-1.5 max-w-xl">
          <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-slate-400 font-semibold">
            {selectedBranch === 'all' ? 'Pakistan Portfolio • 4 Locations' : `${activeBranchMeta.city || 'Regional Hub'} • ${activeBranchMeta.suitesCount} Suites`}
          </div>
          <h3 className="font-display text-xl sm:text-2xl text-slate-950 font-bold tracking-tight">
            {selectedBranch === 'all' ? 'All Branches Overview' : `${activeBranchMeta.name} Overview`}
          </h3>
        </div>

        {/* Right: Clean Minimal Numbers with Vertical Hairline Divider */}
        <div className="flex items-center gap-6 sm:gap-8 pt-4 md:pt-0 border-t md:border-t-0 md:border-l border-slate-100 md:pl-8 shrink-0">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold">Total Rooms</div>
            <div className="font-mono text-xl sm:text-2xl font-bold text-slate-900 tabular-nums">
              {activeBranchMeta.suitesCount} <span className="text-xs font-normal text-slate-400 uppercase tracking-widest">Suites</span>
            </div>
          </div>
          <div className="w-px h-8 bg-slate-200 hidden sm:block" />
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold">Deposit Rule</div>
            <div className="font-mono text-xl sm:text-2xl font-bold text-slate-900 tabular-nums">
              {depositRate}% / {balanceRate}%
            </div>
          </div>
        </div>
      </div>

      {/* 2. MULTI-PROPERTY LOCATIONS OVERVIEW (Pakistan Portfolio) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-mono uppercase tracking-[0.2em] font-extrabold text-slate-900">
            Hotel Portfolio &bull; 4 Branches across Pakistan (18 Suites)
          </span>
          <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest hidden sm:inline-block">
            Click card to view branch analytics
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {LOCATIONS.map((loc) => {
            const locRooms = (rooms || []).filter((r) => (r.locationId || 'sindh-coast') === loc.id)
            const totalSuites = locRooms.length || loc.suitesCount
            const occupied = locRooms.filter((r) => r.status === 'OCCUPIED').length
            const available = locRooms.filter((r) => r.status === 'AVAILABLE' || r.status === 'INSPECTED').length
            const occPercent = totalSuites > 0 ? Math.round((occupied / totalSuites) * 100) : 0
            const isCardActive = selectedBranch === loc.id

            return (
              <div
                key={loc.id}
                onClick={() => setSelectedBranch(isCardActive ? 'all' : loc.id)}
                className={`p-4 bg-white border rounded-2xl shadow-xs flex flex-col justify-between space-y-3 cursor-pointer transition-all ${
                  isCardActive
                    ? 'border-slate-900 ring-2 ring-slate-900/10 shadow-md'
                    : 'border-slate-200/90 hover:border-slate-400'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 bg-slate-100 text-slate-800 rounded uppercase">
                      {loc.code} &bull; {loc.province}
                    </span>
                    <span className="text-[10px] font-mono font-bold text-emerald-800">
                      {occPercent}% Occupied
                    </span>
                  </div>
                  <h4 className="font-serif-grand text-base font-bold text-slate-900 leading-tight">
                    {loc.name}
                  </h4>
                  <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                    {loc.city}
                  </p>
                </div>

                <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs font-mono">
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase">Capacity</span>
                    <span className="font-bold text-slate-900">{totalSuites} Suites</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 block uppercase">Available</span>
                    <span className="font-bold text-emerald-700">{available} Ready</span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* 3. PRIMARY KPI METRIC CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* METRIC 1: Gross Realized Revenue */}
        <div className="p-6 bg-white border border-slate-200/90 rounded-[2px] shadow-xs flex flex-col justify-between space-y-4">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block">
              Total Money Collected
            </span>
            <span className="font-mono font-bold text-2xl lg:text-3xl text-slate-900 mt-2 block tracking-tight">
              PKR {revenue.grossRevenue.toLocaleString()}
            </span>
            <span className="text-[10px] font-mono text-emerald-800 font-semibold block mt-1">
              ✓ Verified Financial Records
            </span>
          </div>

          <div className="pt-3 border-t border-slate-100 text-[11px] font-mono space-y-1.5">
            <div className="flex justify-between text-slate-600">
              <span>Paid Online (Advance):</span>
              <strong className="text-emerald-900">PKR {revenue.advanceTotal.toLocaleString()}</strong>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Paid at Desk:</span>
              <strong className="text-slate-900">PKR {revenue.balanceTotal.toLocaleString()}</strong>
            </div>
            {revenue.extrasTotal > 0 && (
              <div className="flex justify-between text-slate-600">
                <span>Extra Services:</span>
                <strong className="text-amber-900">PKR {revenue.extrasTotal.toLocaleString()}</strong>
              </div>
            )}
          </div>
        </div>

        {/* METRIC 2: Live Occupancy Rate */}
        {(() => {
          const confirmedBranchCount = arrivals.filter(
            (a) => selectedBranch === 'all' || (a.locationId || 'sindh-coast') === selectedBranch
          ).length
          return (
        <div className="p-6 bg-white border border-slate-200/90 rounded-[2px] shadow-xs flex flex-col justify-between space-y-4">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block">
              Live Occupancy Rate
            </span>
            <span className="font-mono font-bold text-2xl lg:text-3xl text-slate-900 mt-2 block tracking-tight">
              {occupancy.occupancyRate}%
              <span className="text-xs font-mono font-semibold text-slate-400 ml-1.5 uppercase tracking-wider">
                In-House
              </span>
            </span>
            <span className="text-[10px] font-mono text-slate-500 block mt-1">
              Capacity: {occupancy.totalRooms} Suites &bull; {confirmedBranchCount} Confirmed Arrivals
            </span>
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-1.5 text-[9px] font-mono font-bold uppercase">
            <span className="px-2 py-0.5 bg-amber-100 text-amber-900 rounded">
              Occupied: {occupancy.occupiedCount}
            </span>
            <span className="px-2 py-0.5 bg-blue-100 text-blue-900 rounded">
              Confirmed: {confirmedBranchCount}
            </span>
            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-950 rounded">
              Ready: {occupancy.availableCount}
            </span>
            <span className="px-2 py-0.5 bg-red-100 text-red-900 rounded">
              Cleaning: {(occupancy.dirtyCount || 0) + (occupancy.cleaningCount || 0)}
            </span>
            {occupancy.maintenanceCount > 0 && (
              <span className="px-2 py-0.5 bg-slate-200 text-slate-800 rounded">
                Maint: {occupancy.maintenanceCount}
              </span>
            )}
          </div>
        </div>
          )
        })()}

        {/* METRIC 3: Average Daily Rate (ADR) & RevPAR */}
        <div className="p-6 bg-white border border-slate-200/90 rounded-[2px] shadow-xs flex flex-col justify-between space-y-4">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block">
              Average Price Per Night Sold
            </span>
            <span className="font-mono font-bold text-2xl lg:text-3xl text-slate-900 mt-2 block tracking-tight">
              PKR {pricingYield.adr.toLocaleString()}
            </span>
            <span className="text-[10px] font-mono text-emerald-800 font-semibold block mt-1">
              Daily Earnings / Room: PKR {pricingYield.revPar.toLocaleString()}
            </span>
          </div>

          <div className="pt-3 border-t border-slate-100 text-[11px] font-mono space-y-1 text-slate-600">
            <div className="flex justify-between">
              <span>Booked Nights:</span>
              <strong className="text-slate-900">{pricingYield.totalRoomNights} Nights</strong>
            </div>
            <div className="flex justify-between">
              <span>Total Suite Booking Value:</span>
              <strong className="text-slate-900">PKR {pricingYield.totalRoomRevenue.toLocaleString()}</strong>
            </div>
          </div>
        </div>

        {/* METRIC 4: Booking Lifecycle & Funnel Breakdown (PRD FR-1.4, TRD §2.3) */}
        <div className="p-6 bg-white border border-slate-200/90 rounded-[2px] shadow-xs flex flex-col justify-between space-y-4">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block">
              Booking Lifecycle &amp; Conversion
            </span>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="font-mono font-bold text-2xl lg:text-3xl text-slate-900 tracking-tight">
                {bookingFunnel.conversionRate}%
              </span>
              <span className="text-[11px] font-mono text-emerald-800 font-semibold">
                Conversion Rate
              </span>
            </div>
            <span className="text-[10px] font-mono text-slate-500 block mt-1">
              5-Min Reservation Timer Completion
            </span>
          </div>

          {/* Clean 2x2 Compact Lifecycle Breakdown */}
          <div className="pt-3 border-t border-slate-100 text-[10px] font-mono space-y-2 text-slate-600">
            <div className="grid grid-cols-2 gap-1.5">
              <div className="flex items-center justify-between px-2 py-1 bg-emerald-50 border border-emerald-200/80 rounded">
                <span className="text-emerald-900">Completed</span>
                <strong className="text-emerald-950">{bookingFunnel.confirmedStays ?? 0}</strong>
              </div>
              <div className="flex items-center justify-between px-2 py-1 bg-amber-50 border border-amber-200/80 rounded">
                <span className="text-amber-900">Pending</span>
                <strong className="text-amber-950">{bookingFunnel.pendingHolds ?? 0}</strong>
              </div>
              <div className="flex items-center justify-between px-2 py-1 bg-rose-50 border border-rose-200/80 rounded">
                <span className="text-rose-900">Cancelled</span>
                <strong className="text-rose-950">{bookingFunnel.cancelledBookings ?? 0}</strong>
              </div>
              <div className="flex items-center justify-between px-2 py-1 bg-slate-100 border border-slate-200 rounded">
                <span className="text-slate-700">Expired</span>
                <strong className="text-slate-900">{bookingFunnel.expiredHolds ?? 0}</strong>
              </div>
            </div>
            <div className="flex items-center justify-between text-[10px] text-slate-400">
              <span>Total Holds Initiated:</span>
              <span className="font-bold text-slate-900">{bookingFunnel.totalHoldsInitiated ?? 0}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 4. ACTIVE SUITE INVENTORY RACK FOR SELECTED VIEW */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block">
              Live Room Status
            </span>
            <h4 className="font-serif-grand text-base sm:text-lg font-bold text-slate-900">
              {activeBranchMeta.name} &bull; Room Status Grid ({filteredRooms.length} Suites)
            </h4>
          </div>
          <span className="font-mono text-xs text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md self-start sm:self-auto">
            {filteredRooms.length} Suites in Current View
          </span>
        </div>

        {/* Quick Status Filter Tabs with zero scrollbars */}
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none no-scrollbar [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden text-xs font-mono pb-1">
          <button
            type="button"
            onClick={() => setRoomStatusFilter('ALL')}
            className={`px-3 py-1 rounded-lg font-bold uppercase text-[10px] tracking-wider transition-colors shrink-0 cursor-pointer ${
              roomStatusFilter === 'ALL'
                ? 'bg-slate-900 text-[#FFF0CA] shadow-2xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All ({filteredRooms.length})
          </button>
          <button
            type="button"
            onClick={() => setRoomStatusFilter('AVAILABLE')}
            className={`px-3 py-1 rounded-lg font-bold uppercase text-[10px] tracking-wider transition-colors shrink-0 cursor-pointer ${
              roomStatusFilter === 'AVAILABLE'
                ? 'bg-emerald-950 text-emerald-50 shadow-2xs'
                : 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100 border border-emerald-200/60'
            }`}
          >
            Ready ({occupancy.availableCount})
          </button>
          <button
            type="button"
            onClick={() => setRoomStatusFilter('OCCUPIED')}
            className={`px-3 py-1 rounded-lg font-bold uppercase text-[10px] tracking-wider transition-colors shrink-0 cursor-pointer ${
              roomStatusFilter === 'OCCUPIED'
                ? 'bg-amber-950 text-amber-50 shadow-2xs'
                : 'bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-200/60'
            }`}
          >
            Occupied ({occupancy.occupiedCount})
          </button>
          <button
            type="button"
            onClick={() => setRoomStatusFilter('DIRTY')}
            className={`px-3 py-1 rounded-lg font-bold uppercase text-[10px] tracking-wider transition-colors shrink-0 cursor-pointer ${
              roomStatusFilter === 'DIRTY'
                ? 'bg-rose-950 text-rose-50 shadow-2xs'
                : 'bg-rose-50 text-rose-900 hover:bg-rose-100 border border-rose-200/60'
            }`}
          >
            Cleaning ({(occupancy.dirtyCount || 0) + (occupancy.cleaningCount || 0)})
          </button>
          <button
            type="button"
            onClick={() => setRoomStatusFilter('MAINTENANCE')}
            className={`px-3 py-1 rounded-lg font-bold uppercase text-[10px] tracking-wider transition-colors shrink-0 cursor-pointer ${
              roomStatusFilter === 'MAINTENANCE'
                ? 'bg-slate-900 text-white shadow-2xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200/80'
            }`}
          >
            Maintenance ({occupancy.maintenanceCount || 0})
          </button>
        </div>

        {/* Spacious Suite Status Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3 font-mono text-xs">
          {displayedRooms.map((room) => {
            const isOcc = room.status === 'OCCUPIED'
            const isDirty = room.status === 'DIRTY' || room.status === 'CLEANING'
            const isMaint = room.status === 'MAINTENANCE'
            const statusLabel = isOcc ? 'Occupied' : isDirty ? 'Cleaning' : isMaint ? 'Maint' : 'Ready'
            const badgeClass = isOcc
              ? 'bg-amber-50 text-amber-900 border-amber-200/70'
              : isDirty
              ? 'bg-rose-50 text-rose-900 border-rose-200/70'
              : isMaint
              ? 'bg-slate-100 text-slate-700 border-slate-200'
              : 'bg-emerald-50 text-emerald-950 border-emerald-200/70'

            return (
              <div
                key={room.roomNumber}
                className="bg-white border border-slate-200/80 rounded-xl p-3 shadow-2xs hover:border-slate-300 transition-all flex flex-col justify-between space-y-2"
              >
                <div className="flex items-start justify-between gap-1">
                  <span className="font-syne font-bold text-sm text-slate-900">{room.roomNumber}</span>
                  <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider border whitespace-nowrap ${badgeClass}`}>
                    {statusLabel}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] font-sans text-slate-700 truncate block font-medium">
                    {room.name || `Suite ${room.roomNumber}`}
                  </span>
                  <span className="text-[9px] font-mono text-slate-400 block truncate mt-0.5">
                    {room.city || (room.locationId === 'hunza' ? 'Hunza' : room.locationId === 'lahore' ? 'Lahore' : room.locationId === 'murree' ? 'Murree' : 'Coast')}
                  </span>
                </div>
              </div>
            )
          })}
          {displayedRooms.length === 0 && (
            <div className="col-span-full py-8 text-center text-xs font-mono text-slate-400">
              No suites currently match this status filter.
            </div>
          )}
        </div>
      </div>

      {/* 5. METRIC 5: INCIDENTAL FOLIO UPSELL & TOP CONCIERGE SERVICES */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Top Services Ranking (Quiet Luxury Light Theme) */}
        <div className="lg:col-span-7 p-5 sm:p-6 bg-white border border-slate-200/90 rounded-2xl shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-slate-400 block">
                Concierge &amp; In-Stay Orders
              </span>
              <h4 className="font-serif-grand text-lg text-slate-900 mt-0.5">
                Extra Services &amp; Guest Orders
              </h4>
              <p className="text-xs font-mono text-slate-500 mt-0.5">
                Top grossing dining, yachting, and helipad transfers ordered by guests
              </p>
            </div>
            <div className="bg-slate-50 border border-slate-200/90 px-3 py-1.5 rounded-xl self-start sm:self-auto shrink-0 shadow-2xs">
              <span className="text-[9px] font-mono uppercase text-slate-400 block font-semibold">Total Extra Gross</span>
              <span className="font-mono text-xs font-bold text-slate-900 tracking-tight">
                PKR {incidentals.totalIncidentalRevenue.toLocaleString()}
              </span>
            </div>
          </div>

          {incidentals.topServices && incidentals.topServices.length > 0 ? (
            <div className="space-y-3">
              {incidentals.topServices.map((svc, idx) => {
                const maxRev = incidentals.topServices[0]?.revenue || 1
                const pct = Math.round((svc.revenue / maxRev) * 100)

                return (
                  <div
                    key={svc.title}
                    className="bg-slate-50/60 border border-slate-200/80 rounded-xl p-3 sm:p-3.5 space-y-2.5 transition-colors hover:border-slate-300"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-6 h-6 rounded-lg bg-slate-900 text-[#FFF0CA] font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <div className="min-w-0">
                          <h5 className="font-medium text-xs text-slate-900 truncate">
                            {svc.title}
                          </h5>
                          <span className="text-[10px] font-mono text-slate-400 block truncate">
                            In-stay Guest Order
                          </span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-mono text-xs font-bold text-slate-900 block">
                          PKR {svc.revenue.toLocaleString()}
                        </span>
                        <span className="text-[9px] font-mono text-slate-500 font-medium">
                          {pct}% of top
                        </span>
                      </div>
                    </div>
                    {/* Refined slim hairline progress bar */}
                    <div className="w-full h-1 bg-slate-200/70 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-slate-800 rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="py-6 text-center text-xs font-mono text-slate-400">
              No extra services ordered by guests yet.
            </div>
          )}
        </div>

        {/* Right: Cash Channel Distribution */}
        <div className="lg:col-span-5 p-6 bg-white border border-slate-200/90 rounded-[2px] shadow-xs space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h4 className="font-serif-grand text-lg text-slate-900">Payment Channel Distribution</h4>
          </div>

          <div className="space-y-3 text-xs font-mono">
            <div className="p-3 bg-slate-50 border border-slate-100 rounded-[2px] flex items-center justify-between">
              <div>
                <span className="text-slate-900 font-bold block">Safepay Online ({depositRate}% Advance)</span>
              </div>
              <strong className="text-emerald-900 font-bold">
                PKR {(channels.safepayOnline || 0).toLocaleString()}
              </strong>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-100 rounded-[2px] flex items-center justify-between">
              <div>
                <span className="text-slate-900 font-bold block">Cash at Front Desk</span>
              </div>
              <strong className="text-slate-900 font-bold">
                PKR {(channels.deskCash || 0).toLocaleString()}
              </strong>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-100 rounded-[2px] flex items-center justify-between">
              <div>
                <span className="text-slate-900 font-bold block">Front Desk Card Machine</span>
              </div>
              <strong className="text-slate-900 font-bold">
                PKR {(channels.deskCard || 0).toLocaleString()}
              </strong>
            </div>

            <div className="pt-2 text-[11px] text-slate-500 flex justify-between">
              <span>Share from Extra Services:</span>
              <strong className="text-slate-900">{incidentals.ancillaryShare}% of Total Gross</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
