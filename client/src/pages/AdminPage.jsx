import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import BrandLogo from '../components/BrandLogo'
import { useAuth } from '../context/AuthContext'
import { useHotelData } from '../context/HotelDataContext'
import AnalyticsReport from '../components/admin/AnalyticsReport'
import StaffList from '../components/admin/StaffList'
import GuestList from '../components/admin/GuestList'
import RoomPricing from '../components/admin/RoomPricing'
import HotelSettings from '../components/admin/HotelSettings'
import ActivityLog from '../components/admin/ActivityLog'

export default function AdminPage() {
  const {
    currentUser,
    staffAccounts,
    createStaffAccount,
    toggleStaffStatus,
    updateStaffAccount,
    deleteStaffAccount,
    logout,
  } = useAuth()
  const {
    rooms,
    systemSettings,
    auditLogs,
    createSuite,
    updateSuite,
    deleteSuite,
    updateRoomRate,
    toggleRoomMaintenance,
    updateSettings,
  } = useHotelData()

  // Navigation Tabs: 'ANALYTICS' | 'STAFF' | 'GUESTS' | 'RESIDENCES' | 'SETTINGS' | 'AUDIT'
  const [activeTab, setActiveTab] = useState('ANALYTICS')

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-slate-900 font-sans-clean antialiased selection:bg-emerald-100 selection:text-emerald-950 overflow-x-hidden w-full max-w-full">
      {/* 1. TOP EXECUTIVE HEADER */}
      {/* Desktop & Laptop View (md:flex) — Responsive with zero text collision */}
      <header className="sticky top-0 z-40 bg-[#FAF8F5]/90 backdrop-blur-md border-b border-slate-200/60 px-4 sm:px-6 lg:px-12 py-3 hidden md:flex items-center justify-between gap-4">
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
            <span>General Manager</span>
            <span className="hidden xl:inline text-slate-400 font-normal">&bull; Executive Operations</span>
          </div>
        </div>

        <div className="shrink-0">
          <BrandLogo variant="wordmark" theme="dark" size="sm" />
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/reception"
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-[10px] font-mono uppercase font-bold tracking-wider rounded-lg transition-colors whitespace-nowrap shrink-0 shadow-2xs"
          >
            Reception &rarr;
          </Link>
          <Link
            to="/housekeeping"
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-[10px] font-mono uppercase font-bold tracking-wider rounded-lg transition-colors whitespace-nowrap shrink-0 shadow-2xs"
          >
            Housekeeping &rarr;
          </Link>

          <div className="flex items-center gap-2 pl-3 border-l border-slate-300 text-xs font-mono shrink-0">
            <span className="text-slate-500 hidden lg:inline">{currentUser?.name || 'Karim Mansoor'} (GM)</span>
            <span className="text-slate-500 lg:hidden font-bold">GM</span>
            <button
              type="button"
              onClick={logout}
              className="text-[10px] text-red-700 hover:underline uppercase cursor-pointer"
            >
              Exit
            </button>
          </div>
        </div>
      </header>

      {/* Mobile-Only Header (< md) — Zero collision, clean alignment, static non-blinking dot */}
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
            <span>GM</span>
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/reception"
            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 text-[10px] font-mono uppercase font-bold tracking-wider rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Reception &rarr;
          </Link>
          <Link
            to="/housekeeping"
            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 text-[10px] font-mono uppercase font-bold tracking-wider rounded-lg transition-colors whitespace-nowrap shrink-0"
            title="Housekeeping Panel"
          >
            <span className="sm:hidden">HK &rarr;</span>
            <span className="hidden sm:inline">Housekeeping &rarr;</span>
          </Link>
          <button
            type="button"
            onClick={logout}
            className="text-[10px] font-mono text-red-700 hover:underline uppercase cursor-pointer px-1 py-1"
          >
            Exit
          </button>
        </div>
      </header>

      {/* 2. MAIN EXECUTIVE WORKSPACE */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-8 lg:px-12 py-8 space-y-8 overflow-x-hidden">
        {/* Navigation Tabs (Option B: Compact Luxury Pill Tabs with Zero Cut-Off) */}
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none no-scrollbar [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] text-[11px] font-mono pb-2 border-b border-slate-200/80">
          {[
            { id: 'ANALYTICS', label: 'Revenue & Performance' },
            { id: 'STAFF', label: `Staff Team (${staffAccounts?.length || 0})` },
            { id: 'GUESTS', label: 'Guest Profiles & Stays' },
            { id: 'RESIDENCES', label: 'Room Rates & Suites' },
            { id: 'SETTINGS', label: 'Policies & Settings' },
            { id: 'AUDIT', label: 'System History & Logs' },
          ].map((tab) => {
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-2 uppercase font-bold tracking-wide whitespace-nowrap cursor-pointer rounded-xl transition-all shadow-xs min-h-[38px] flex items-center active:scale-95 shrink-0 ${
                  isActive
                    ? 'bg-slate-200 hover:bg-slate-300 text-slate-900 border border-slate-300/80 shadow-inner'
                    : 'bg-slate-900 hover:bg-slate-800 text-white'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* Modular Views */}
        {activeTab === 'ANALYTICS' && <AnalyticsReport rooms={rooms} />}

        {activeTab === 'STAFF' && (
          <StaffList
            staffAccounts={staffAccounts}
            onCreateStaff={createStaffAccount}
            onToggleStatus={toggleStaffStatus}
            onUpdateStaff={updateStaffAccount}
            onDeleteStaff={deleteStaffAccount}
          />
        )}

        {activeTab === 'GUESTS' && <GuestList />}

        {activeTab === 'RESIDENCES' && (
          <RoomPricing
            rooms={rooms}
            onCreateSuite={createSuite}
            onUpdateSuite={updateSuite}
            onDeleteSuite={deleteSuite}
            onUpdateRate={updateRoomRate}
            onToggleMaintenance={toggleRoomMaintenance}
          />
        )}

        {activeTab === 'SETTINGS' && (
          <HotelSettings
            systemSettings={systemSettings}
            onSaveSettings={updateSettings}
          />
        )}

        {activeTab === 'AUDIT' && <ActivityLog auditLogs={auditLogs} />}
      </main>
    </div>
  )
}
