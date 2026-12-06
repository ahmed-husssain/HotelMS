import React, { useState, useEffect, useRef } from 'react'
import { fetchAdminAuditLogs } from '../../services/api'

const CATEGORIES = [
  { id: 'ALL', label: 'All Categories', matches: null },
  { id: 'EMAIL', label: 'Emails & Receipts', matches: ['EMAIL'] },
  { id: 'SECURITY', label: 'Security & Logins', matches: ['SECURITY'] },
  { id: 'RESERVATION', label: 'Bookings & Holds', matches: ['RESERVATION'] },
  { id: 'PMS', label: 'Front Desk Operations', matches: ['PMS', 'PMS_FRONT_DESK', 'BILLING'] },
  { id: 'HOUSEKEEPING', label: 'Housekeeping', matches: ['HOUSEKEEPING', 'MAINTENANCE'] },
  { id: 'SETTINGS', label: 'Prices & Settings', matches: ['SETTINGS', 'INVENTORY'] },
  { id: 'SYSTEM', label: 'System & General', matches: ['SYSTEM'] },
]

export default function ActivityLog() {
  const [logs, setLogs] = useState([])
  const [filterCategory, setFilterCategory] = useState('ALL')
  const [isCategoryOpen, setIsCategoryOpen] = useState(false)
  const categoryRef = useRef(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)

  // Click-outside listener for custom category dropdown
  useEffect(() => {
    function handleClickOutside(e) {
      if (categoryRef.current && !categoryRef.current.contains(e.target)) {
        setIsCategoryOpen(false)
      }
    }
    if (isCategoryOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      document.addEventListener('touchstart', handleClickOutside)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('touchstart', handleClickOutside)
    }
  }, [isCategoryOpen])

  const loadLogs = () => {
    setLoading(true)
    fetchAdminAuditLogs()
      .then((res) => {
        if (res.success && Array.isArray(res.data) && res.data.length > 0) {
          setLogs(res.data)
        }
      })
      .catch((err) => console.warn('[ActivityLog] Atlas sync warning:', err.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadLogs()
    const timer = setInterval(() => {
      fetchAdminAuditLogs()
        .then((res) => {
          if (res.success && Array.isArray(res.data)) {
            setLogs(res.data)
          }
        })
        .catch(() => {})
    }, 10000)
    return () => clearInterval(timer)
  }, [])

  // Helper to ensure full date & time (e.g. 24 Nov 2026, 14:22 PKT)
  const formatTimestamp = (ts, createdAt) => {
    if (createdAt) {
      const d = new Date(createdAt)
      if (!isNaN(d.getTime())) {
        const dateStr = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
        const timeStr = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
        return `${dateStr}, ${timeStr} PKT`
      }
    }
    if (ts && ts.includes(',')) return ts
    const todayStr = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
    if (ts && ts.includes('PKT')) return `${todayStr}, ${ts}`
    return ts || `${todayStr}, 12:00 PKT`
  }

  // Helper to sanitize dirty booking references (e.g. TH-301-4575?order_id=TH-301-4575 -> TH-301-4575)
  const cleanDetails = (str) => {
    if (!str) return ''
    return str
      .replace(/\?order_id=[^ &]*/g, '')
      .replace(/\?ref=[^ &]*/g, '')
  }

  const activeCategoryObj = CATEGORIES.find((c) => c.id === filterCategory)

  const filteredLogs = logs.filter((log) => {
    if (activeCategoryObj?.matches && !activeCategoryObj.matches.includes(log.category)) {
      return false
    }
    if (!searchQuery) return true
    const q = searchQuery.toLowerCase()
    return (
      String(log.actor || '').toLowerCase().includes(q) ||
      String(log.action || '').toLowerCase().includes(q) ||
      String(log.details || '').toLowerCase().includes(q) ||
      String(log.category || '').toLowerCase().includes(q) ||
      String(log.id || '').toLowerCase().includes(q)
    )
  })

  // Export CSV
  const handleExportCSV = () => {
    const headers = 'Log ID,Timestamp,Performed By,Action,Category,Details\n'
    const rows = filteredLogs
      .map((l) => {
        const ts = formatTimestamp(l.timestamp, l.createdAt)
        const det = cleanDetails(l.details).replace(/"/g, '""')
        return `"${l.id}","${ts}","${l.actor}","${l.action}","${l.category}","${det}"`
      })
      .join('\n')

    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `stayza_activity_log_${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
  }

  const getActionBadge = (action) => {
    switch (action) {
      case 'USER_LOGIN':
        return 'bg-emerald-100 text-emerald-950 border-emerald-300'
      case 'USER_LOGOUT':
        return 'bg-slate-200 text-slate-800 border-slate-300'
      case 'ONLINE_RESERVATION_CREATED':
      case 'RESERVATION':
        return 'bg-blue-100 text-blue-950 border-blue-300'
      case 'CHECKIN_COMPLETED':
      case 'CHECKOUT_COMPLETED':
      case 'ROOM_CLEANING_CERTIFIED':
        return 'bg-emerald-100 text-emerald-900 border-emerald-300'
      case 'FOLIO_CHARGE_POSTED':
      case 'ROOM_STATUS_CHANGED':
        return 'bg-sky-100 text-sky-900 border-sky-300'
      case 'ROOM_RATE_UPDATED':
      case 'RATE_ADJUSTMENT':
      case 'SUITE_CREATED':
      case 'SUITE_UPDATED':
      case 'MAINTENANCE_TICKET_CREATED':
        return 'bg-amber-100 text-amber-900 border-amber-300'
      case 'STAFF_ACCOUNT_CREATED':
      case 'STAFF_ACCOUNT_UPDATED':
        return 'bg-purple-100 text-purple-950 border-purple-300'
      case 'EMAIL_SENT':
        return 'bg-emerald-100 text-emerald-950 border-emerald-300'
      case 'EMAIL_FAILED':
      case 'NO_SHOW_RECORDED':
      case 'SUITE_DELETED':
      case 'STAFF_ACCOUNT_DELETED':
      case 'STAFF_ACCOUNT_DEACTIVATED':
        return 'bg-red-100 text-red-900 border-red-300'
      default:
        return 'bg-slate-100 text-slate-800 border-slate-200'
    }
  }

  return (
    <div className="bg-white border border-slate-200/90 rounded-[2px] shadow-xs">
      {/* 1. Header with Controls */}
      <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-serif-grand text-xl text-slate-900">System History &amp; Audit Trail</h3>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <input
            type="text"
            placeholder="Search by user, action, or details..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-900 w-full sm:w-60 min-h-[36px] shadow-2xs"
          />

          {/* Custom Luxury Category Dropdown (Zero Native OS Blue Wheel) */}
          <div ref={categoryRef} className="relative inline-block text-left">
            <button
              type="button"
              onClick={() => setIsCategoryOpen(!isCategoryOpen)}
              className="inline-flex items-center justify-between gap-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono transition-colors shadow-2xs min-h-[36px] cursor-pointer"
            >
              <span className="font-bold text-slate-900">
                {CATEGORIES.find((c) => c.id === filterCategory)?.label || 'All Categories'}
              </span>
              <svg
                className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-150 shrink-0 ${
                  isCategoryOpen ? 'rotate-180 text-slate-900' : ''
                }`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {isCategoryOpen && (
              <div className="absolute left-0 mt-1.5 w-56 bg-white border border-slate-200/90 rounded-xl shadow-xl py-1 z-50 overflow-hidden text-xs font-mono">
                {CATEGORIES.map((cat) => {
                  const isSelected = filterCategory === cat.id
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setFilterCategory(cat.id)
                        setIsCategoryOpen(false)
                      }}
                      className={`w-full text-left px-3.5 py-2 flex items-center justify-between transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-slate-900 text-[#FFF0CA] font-bold'
                          : 'text-slate-800 hover:bg-slate-100 font-medium'
                      }`}
                    >
                      <span>{cat.label}</span>
                      {isSelected && (
                        <span className="text-[10px] text-amber-300 font-bold">✓</span>
                      )}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={loadLogs}
            disabled={loading}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-mono uppercase font-bold tracking-wider rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50 min-h-[36px]"
          >
            <span>{loading ? '...' : '↻ Refresh'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-950 text-[#FFF0CA] text-xs font-mono uppercase font-bold tracking-wider rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 min-h-[36px] shadow-2xs"
          >
            <span>Export CSV ↓</span>
          </button>
        </div>
      </div>

      {/* 2. Mobile Audit Feed Cards (< md) — Distinctly separated luxury card blocks */}
      <div className="md:hidden p-3.5 sm:p-4 space-y-3 bg-[#FAF8F5]/80">
        {filteredLogs.map((log) => {
          const formattedTime = formatTimestamp(log.timestamp, log.createdAt)
          const cleanedDetail = cleanDetails(log.details)

          return (
            <div
              key={log.id}
              className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-2.5 shadow-2xs hover:border-slate-300 transition-all"
            >
              {/* Top Row: Action badge, Log ID & Timestamp */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`px-2 py-0.5 border text-[9px] font-bold uppercase rounded-md shrink-0 ${getActionBadge(
                      log.action
                    )}`}
                  >
                    {log.action}
                  </span>
                  <span className="font-mono text-[10px] font-bold text-slate-400 shrink-0">
                    {log.id}
                  </span>
                </div>
                <span className="font-mono text-[10px] text-slate-500 whitespace-nowrap shrink-0">
                  {formattedTime}
                </span>
              </div>

              {/* Middle Row: Operational Details in natural screen width */}
              <p className="text-xs text-slate-800 font-sans leading-relaxed">
                {cleanedDetail}
              </p>

              {/* Bottom Row: Performed By & Category with internal hairline divider */}
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 pt-2 border-t border-slate-100">
                <span className="font-semibold text-slate-700 truncate max-w-[65%]">
                  By: {log.actor}
                </span>
                <span className="px-2 py-0.5 bg-slate-100 rounded-md text-slate-600 uppercase font-bold text-[9px] shrink-0">
                  {log.category}
                </span>
              </div>
            </div>
          )
        })}
        {filteredLogs.length === 0 && (
          <div className="py-12 text-center text-slate-400 font-mono text-xs bg-white rounded-2xl border border-slate-200/80">
            No activity log entries found matching criteria.
          </div>
        )}
      </div>

      {/* 3. Desktop Operational Table (>= md) with proper min-widths */}
      <div className="hidden md:block overflow-x-auto scrollbar-none no-scrollbar [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <table className="w-full min-w-[920px] text-left text-xs font-mono">
          <thead className="bg-slate-50 border-b border-slate-200/80 text-[10px] text-slate-500 uppercase tracking-wider">
            <tr>
              <th className="py-3 px-5 whitespace-nowrap">Log ID</th>
              <th className="py-3 px-4 whitespace-nowrap">Date &amp; Time (PKT)</th>
              <th className="py-3 px-4 whitespace-nowrap">Performed By</th>
              <th className="py-3 px-4 whitespace-nowrap">Action Event</th>
              <th className="py-3 px-4 whitespace-nowrap">Category</th>
              <th className="py-3 px-5 min-w-[280px]">Action Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredLogs.map((log) => {
              const formattedTime = formatTimestamp(log.timestamp, log.createdAt)
              const cleanedDetail = cleanDetails(log.details)

              return (
                <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-5 font-bold text-slate-400 whitespace-nowrap">{log.id}</td>
                  <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap font-medium">
                    {formattedTime}
                  </td>
                  <td className="py-3.5 px-4 font-bold text-slate-900 whitespace-nowrap">{log.actor}</td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span
                      className={`px-2 py-0.5 border text-[10px] font-bold rounded inline-block ${getActionBadge(
                        log.action
                      )}`}
                    >
                      {log.action}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 font-semibold whitespace-nowrap">{log.category}</td>
                  <td className="py-3.5 px-5 text-slate-800 min-w-[280px] max-w-lg leading-relaxed">
                    {cleanedDetail}
                  </td>
                </tr>
              )
            })}
            {filteredLogs.length === 0 && (
              <tr>
                <td colSpan="6" className="py-8 text-center text-slate-400 font-mono text-xs">
                  No activity log entries found matching criteria.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
