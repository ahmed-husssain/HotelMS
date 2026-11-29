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
    updateRoomRate,
    toggleRoomMaintenance,
    updateSettings,
  } = useHotelData()

  // Navigation Tabs: 'ANALYTICS' | 'STAFF' | 'GUESTS' | 'RESIDENCES' | 'SETTINGS' | 'AUDIT'
  const [activeTab, setActiveTab] = useState('ANALYTICS')

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-slate-900 font-sans-clean antialiased selection:bg-emerald-100 selection:text-emerald-950 overflow-x-hidden w-full max-w-full">
      {/* 1. TOP EXECUTIVE HEADER */}
      {/* Desktop & Laptop View (md:flex) — Kept exactly as current */}
      <header className="sticky top-0 z-40 bg-[#FAF8F5]/90 backdrop-blur-md border-b border-slate-200/60 px-4 sm:px-8 lg:px-12 py-3.5 hidden md:flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link
            to="/"
            className="group inline-flex items-center gap-1.5 text-xs font-mono tracking-wider text-slate-600 hover:text-slate-950 uppercase transition-colors"
          >
            <span>&larr;</span>
            <span className="hidden sm:inline">Hotel Overview</span>
          </Link>
          <span className="text-slate-300">|</span>
          <div className="flex items-center gap-2 text-xs font-mono text-slate-800 font-bold uppercase tracking-wider">
            <span className="w-2 h-2 rounded-full bg-emerald-600" />
            <span>General Manager &bull; Executive Operations</span>
          </div>
        </div>

        <BrandLogo variant="wordmark" theme="dark" size="sm" />

        <div className="flex items-center gap-3">
          <Link
            to="/reception"
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-[10px] font-mono uppercase font-bold tracking-wider rounded-[2px] transition-colors"
          >
            Reception &rarr;
          </Link>

          <div className="flex items-center gap-2 pl-3 border-l border-slate-300 text-xs font-mono">
            <span className="text-slate-500">{currentUser?.name || 'Karim Mansoor'} (GM)</span>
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
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold tracking-wider uppercase bg-emerald-50 text-emerald-950 border border-emerald-200 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
            <span>GM</span>
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/reception"
            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 text-[10px] font-mono uppercase font-bold tracking-wider rounded-[2px] transition-colors"
          >
            Reception &rarr;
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
        {/* Navigation Tabs (Option B: Luxury Pill Tabs with Zero Scrollbar) */}
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] text-xs font-mono pb-2 border-b border-slate-200/80">
          {[
            { id: 'ANALYTICS', label: 'Revenue & Performance' },
            { id: 'STAFF', label: `Hotel Staff Team (${staffAccounts?.length || 0})` },
            { id: 'GUESTS', label: 'Guest Profiles & Stays' },
            { id: 'RESIDENCES', label: 'Room Rates & Availability' },
            { id: 'SETTINGS', label: 'Hotel Policies & Settings' },
            { id: 'AUDIT', label: 'System History & Logs' },
          ].map((tab) => {
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2.5 uppercase font-bold tracking-wider whitespace-nowrap cursor-pointer rounded-xl transition-all shadow-xs min-h-[40px] flex items-center active:scale-95 ${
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
