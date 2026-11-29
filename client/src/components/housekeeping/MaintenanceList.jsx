import React from 'react'

/**
 * MaintenanceList — Room Defects & Maintenance Work Orders
 * 
 * Option A Architectural Design:
 * - Desktop: Spacious, un-cramped table with line-clamp & strict non-wrapping badges
 * - Mobile: Modern luxury Work Order Cards (zero horizontal scrollbar, compact ~85px height)
 * - Strict Zero-Icon Protocol: Pure typography, Space Grotesk numerals, soft luxury badges
 */
export default function MaintenanceList({ tickets = [], onOpenModal }) {
  const getUrgencyBadge = (urgency) => {
    switch (urgency) {
      case 'URGENT':
        return 'bg-red-50 text-red-900 border-red-200'
      case 'HIGH':
        return 'bg-amber-50 text-amber-900 border-amber-200'
      case 'MEDIUM':
        return 'bg-slate-100 text-slate-800 border-slate-200'
      default:
        return 'bg-slate-50 text-slate-600 border-slate-200'
    }
  }

  const formatTicketId = (id) => {
    if (!id) return '#TCK-001'
    if (id.length > 8) {
      return `#TCK-${id.slice(-4).toUpperCase()}`
    }
    return `#${id.toUpperCase()}`
  }

  const formatCategory = (cat) => {
    if (!cat) return 'General'
    return cat.replace(/_/g, ' ')
  }

  return (
    <div className="bg-white border border-slate-200/90 rounded-[2px] shadow-xs overflow-hidden">
      {/* Header Bar */}
      <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div>
          <h3 className="font-serif-grand text-xl font-bold text-slate-900">Maintenance &amp; Broken Items</h3>
          <p className="text-xs font-mono text-slate-500 mt-0.5">
            {tickets.length} Active {tickets.length === 1 ? 'Work Order' : 'Work Orders'} in PMS Queue
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenModal}
          className="min-h-[42px] px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-mono uppercase font-bold tracking-wider rounded-[2px] transition-colors cursor-pointer shadow-2xs self-start sm:self-auto"
        >
          + Report Broken Item
        </button>
      </div>

      {tickets.length === 0 ? (
        <div className="p-10 text-center text-xs font-mono text-slate-400">
          No open maintenance tickets. All room fixtures operating normally.
        </div>
      ) : (
        <>
          {/* 1. MOBILE CARD FEED (< md) — Zero Horizontal Scroll, Clean Height */}
          <div className="md:hidden p-3.5 space-y-3 bg-[#FAF8F5]">
            {tickets.map((t) => (
              <div
                key={t.id}
                className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-2xs space-y-2.5 transition-all"
              >
                {/* Top Row: Suite Badge + Urgency + Short Ticket ID */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 bg-slate-900 text-white rounded font-mono font-bold text-xs tracking-wider">
                      {t.roomNumber}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider border ${getUrgencyBadge(
                        t.urgency
                      )}`}
                    >
                      {t.urgency}
                    </span>
                  </div>
                  <span
                    className="text-[10px] font-mono text-slate-400 font-bold tracking-wider"
                    title={t.id}
                  >
                    {formatTicketId(t.id)}
                  </span>
                </div>

                {/* Category + Issue Description */}
                <div className="space-y-1">
                  <div className="text-[10px] font-mono uppercase tracking-widest text-emerald-900 font-extrabold">
                    {formatCategory(t.category)}
                  </div>
                  <p className="text-xs text-slate-800 font-sans-clean leading-relaxed font-normal">
                    {t.issue}
                  </p>
                </div>

                {/* Footer: Assigned Engineer & Reported Date */}
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] font-mono text-slate-500">
                  <div className="flex items-center gap-1.5 truncate">
                    <span className="text-slate-400">Engineer:</span>
                    <span className="text-slate-900 font-bold truncate">
                      {t.assignedTo || 'Unassigned'}
                    </span>
                  </div>
                  <span className="text-slate-400 text-[10px] shrink-0 ml-2 font-mono">
                    {t.reportedAt}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* 2. DESKTOP EXPANDED TABLE (≥ md) — Spacious, Zero-Squash Columns */}
          <div className="hidden md:block overflow-x-auto scrollbar-none no-scrollbar">
            <table className="w-full text-left text-xs font-mono min-w-[840px]">
              <thead className="bg-[#FAF8F5] border-b border-slate-200/80 text-[10px] text-slate-500 uppercase tracking-wider font-bold">
                <tr>
                  <th className="py-3 px-5 whitespace-nowrap">Ticket ID</th>
                  <th className="py-3 px-4 whitespace-nowrap">Room</th>
                  <th className="py-3 px-4 whitespace-nowrap">Category</th>
                  <th className="py-3 px-4">Issue Description</th>
                  <th className="py-3 px-4 whitespace-nowrap">Urgency</th>
                  <th className="py-3 px-4 whitespace-nowrap">Reported</th>
                  <th className="py-3 px-5 whitespace-nowrap">Assigned Engineer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-sans-clean text-xs">
                {tickets.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/80 transition-colors">
                    <td
                      className="py-3.5 px-5 font-mono font-bold text-slate-500 whitespace-nowrap"
                      title={t.id}
                    >
                      {formatTicketId(t.id)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="px-2 py-0.5 bg-slate-100 border border-slate-200 rounded font-mono font-bold text-slate-900">
                        {t.roomNumber}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 font-medium whitespace-nowrap">
                      {formatCategory(t.category)}
                    </td>
                    <td className="py-3.5 px-4 text-slate-900 font-normal max-w-sm">
                      <div className="line-clamp-2 leading-relaxed">
                        {t.issue}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${getUrgencyBadge(
                          t.urgency
                        )}`}
                      >
                        {t.urgency}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-500 whitespace-nowrap">
                      {t.reportedAt}
                    </td>
                    <td className="py-3.5 px-5 font-mono text-slate-800 font-medium whitespace-nowrap">
                      {t.assignedTo || 'Unassigned'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
