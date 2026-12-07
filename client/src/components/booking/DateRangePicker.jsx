import React, { useState, useMemo, useRef, useEffect } from 'react'

const DAYS_OF_WEEK = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']

function toYMD(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function formatDisplay(ymd) {
  if (!ymd) return 'Select date'
  const [y, m, d] = ymd.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

/**
 * Minimal, mobile-responsive DateRangePicker merging Check-In & Check-Out.
 * Highlights booked dates for the selected suite with a subtle strikethrough.
 */
export default function DateRangePicker({
  checkInDate,
  setCheckInDate,
  checkOutDate,
  setCheckOutDate,
  minDate,
  maxDate,
  bookedRanges = [],
  nights = 0,
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [selectingPhase, setSelectingPhase] = useState('start') // 'start' | 'end'
  const [modalError, setModalError] = useState('')
  const containerRef = useRef(null)

  const initialMonth = useMemo(() => {
    if (checkInDate) {
      const [y, m] = checkInDate.split('-').map(Number)
      return new Date(y, m - 1, 1)
    }
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  }, [checkInDate])

  const [viewMonth, setViewMonth] = useState(initialMonth)

  // Close on outside click
  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    if (isOpen) document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [isOpen])

  const isDateBooked = (ymd) => {
    return bookedRanges.some((range) => {
      const start = (range.checkInDate || range.checkIn || range.start || '').slice(0, 10)
      const end = (range.checkOutDate || range.checkOut || range.end || '').slice(0, 10)
      return start && end && ymd >= start && ymd <= end
    })
  }

  const hasBookedInRange = (startYmd, endYmd) => {
    return bookedRanges.some((range) => {
      const bStart = (range.checkInDate || range.checkIn || range.start || '').slice(0, 10)
      const bEnd = (range.checkOutDate || range.checkOut || range.end || '').slice(0, 10)
      return bStart && bEnd && startYmd <= bEnd && endYmd >= bStart
    })
  }

  const calendarDays = useMemo(() => {
    const year = viewMonth.getFullYear()
    const month = viewMonth.getMonth()
    const firstDayIdx = new Date(year, month, 1).getDay()
    const daysInMonth = new Date(year, month + 1, 0).getDate()

    const cells = []
    for (let i = 0; i < firstDayIdx; i++) cells.push(null)
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(toYMD(new Date(year, month, d)))
    }
    return cells
  }, [viewMonth])

  const handleDayClick = (ymd) => {
    if (!ymd) return
    if (minDate && ymd < minDate) return
    if (maxDate && ymd > maxDate) return
    if (isDateBooked(ymd)) return

    if (selectingPhase === 'start' || !checkInDate || ymd <= checkInDate) {
      setModalError('')
      setCheckInDate(ymd)
      setCheckOutDate('')
      setSelectingPhase('end')
    } else {
      const diffNights = Math.round((new Date(ymd) - new Date(checkInDate)) / (1000 * 60 * 60 * 24))
      if (diffNights > 7) {
        setModalError(
          `You selected ${diffNights} nights. Maximum stay is 7 nights per online reservation.`
        )
        return
      }
      if (hasBookedInRange(checkInDate, ymd)) {
        // Restart from clicked date if range crosses a booked block
        setModalError('Selected range includes booked dates. Please pick another check-in date.')
        setCheckInDate(ymd)
        setCheckOutDate('')
        setSelectingPhase('end')
        return
      }
      setModalError('')
      setCheckOutDate(ymd)
      setSelectingPhase('start')
      setIsOpen(false)
    }
  }

  const monthLabel = viewMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

  return (
    <div ref={containerRef} className="relative w-full">
      <label className="text-[11px] font-mono text-slate-500 uppercase tracking-wider font-semibold block mb-1.5">
        Check-In &mdash; Check-Out Dates
      </label>

      {/* Unified Minimal Trigger Box */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full px-3.5 py-2.5 bg-slate-50 hover:bg-white border border-slate-200 focus:border-slate-900 rounded-lg text-left transition-all cursor-pointer min-h-[44px] flex items-center justify-between gap-2"
      >
        <div className="flex items-center gap-2 sm:gap-3 text-xs font-mono text-slate-900 min-w-0 truncate">
          <span className="font-medium">{formatDisplay(checkInDate)}</span>
          <span className="text-slate-400">&rarr;</span>
          <span className="font-medium">{formatDisplay(checkOutDate)}</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {nights > 0 && (
            <span className="px-2 py-0.5 bg-slate-900 text-white text-[10px] font-mono rounded">
              {nights}N
            </span>
          )}
          <svg className="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </div>
      </button>

      {/* Clean Centered Modal (Desktop) / Bottom Sheet (Mobile) — Zero Layout Shift */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Select Stay Dates"
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-[380px] bg-white border border-slate-200 rounded-t-2xl sm:rounded-xl shadow-2xl p-5 space-y-4"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400 block">
                  Stayza Reservations
                </span>
                <h3 className="text-sm font-mono font-bold text-slate-900">
                  Select Stay Dates
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 hover:text-slate-900 text-lg cursor-pointer"
                aria-label="Close calendar"
              >
                &times;
              </button>
            </div>
          {/* Month Navigation */}
          <div className="flex items-center justify-between mb-3">
            <button
              type="button"
              onClick={() =>
                setViewMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1))
              }
              className="w-9 h-9 flex items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer text-xs font-mono"
              aria-label="Previous Month"
            >
              &larr;
            </button>
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-900">
              {monthLabel}
            </span>
            <button
              type="button"
              onClick={() =>
                setViewMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1))
              }
              className="w-9 h-9 flex items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer text-xs font-mono"
              aria-label="Next Month"
            >
              &rarr;
            </button>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1 text-center mb-1">
            {DAYS_OF_WEEK.map((d) => (
              <span key={d} className="text-[10px] font-mono text-slate-400 uppercase py-1">
                {d}
              </span>
            ))}
          </div>

          {/* Calendar Grid — connected range strip */}
          <div className="grid grid-cols-7 gap-y-1 gap-x-0">
            {calendarDays.map((ymd, idx) => {
              if (!ymd) return <div key={`empty-${idx}`} />

              const dayNum = Number(ymd.split('-')[2])
              const isPast = (minDate && ymd < minDate) || (maxDate && ymd > maxDate)
              const booked = isDateBooked(ymd)
              const disabled = isPast || booked
              const isStart = checkInDate === ymd
              const isEnd = checkOutDate === ymd
              const isInRange = checkInDate && checkOutDate && ymd > checkInDate && ymd < checkOutDate

              let cellStyle = 'rounded-lg text-slate-800 hover:bg-slate-100'
              if (booked) {
                cellStyle = 'rounded-lg text-rose-600 line-through decoration-rose-600 decoration-2 bg-rose-50/90 border border-rose-200/70 font-semibold cursor-not-allowed'
              } else if (isPast) {
                cellStyle = 'rounded-lg text-slate-300 cursor-not-allowed'
              } else if (isStart && isEnd) {
                cellStyle = 'rounded-lg bg-slate-900 text-white font-bold'
              } else if (isStart) {
                cellStyle = `${checkOutDate ? 'rounded-l-lg rounded-r-none' : 'rounded-lg'} bg-slate-900 text-white font-bold`
              } else if (isEnd) {
                cellStyle = 'rounded-r-lg rounded-l-none bg-slate-900 text-white font-bold'
              } else if (isInRange) {
                cellStyle = 'rounded-none bg-slate-100 text-slate-900 font-medium'
              }

              return (
                <button
                  key={ymd}
                  type="button"
                  disabled={disabled}
                  onClick={() => handleDayClick(ymd)}
                  title={booked ? 'Booked' : ymd}
                  className={`h-10 sm:h-9 text-xs font-mono transition-colors flex items-center justify-center ${cellStyle} ${
                    !disabled ? 'cursor-pointer' : ''
                  }`}
                >
                  {dayNum}
                </button>
              )
            })}
          </div>

          {/* In-Modal Error Banner (stays open on > 7 nights) */}
          {modalError && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-[11px] font-mono text-rose-800 leading-relaxed">
              {modalError}
            </div>
          )}

          {/* Minimal Legend */}
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[10px] font-mono text-slate-500">
            <span>
              {selectingPhase === 'end' && checkInDate
                ? 'Select check-out date'
                : 'Select check-in date'}
            </span>
            <span className="flex items-center gap-1.5 text-rose-700 font-semibold">
              <span className="line-through text-rose-600 decoration-rose-600 decoration-2 bg-rose-50 px-1 rounded">12</span> Booked
            </span>
          </div>
          </div>
        </div>
      )}
    </div>
  )
}
