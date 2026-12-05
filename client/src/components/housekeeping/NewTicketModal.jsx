import React, { useEffect, useState, useRef } from 'react'

const CATEGORY_OPTIONS = [
  { value: 'HVAC / Climate', label: 'HVAC / Climate' },
  { value: 'Plumbing', label: 'Plumbing' },
  { value: 'Electrical', label: 'Electrical' },
  { value: 'Audio / Visual', label: 'Audio / Visual' },
  { value: 'Carpentry / Stone', label: 'Carpentry / Stone' },
]

function TicketSelectDropdown({ label, value, onChange, options }) {
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef(null)

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      document.addEventListener('touchstart', handleClickOutside)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('touchstart', handleClickOutside)
    }
  }, [isOpen])

  const activeOption = options.find((o) => o.value === value) || options[0]

  return (
    <div ref={dropdownRef} className="relative w-full">
      {label && (
        <label className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold block mb-1">
          {label}
        </label>
      )}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-[2px] text-slate-900 focus:outline-none focus:border-slate-900 transition-colors shadow-2xs cursor-pointer flex items-center justify-between gap-2 min-h-[38px] text-left"
      >
        <span className="truncate text-xs font-mono">{activeOption?.label || value}</span>
        <svg
          className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-slate-900' : ''}`}
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute z-50 left-0 right-0 mt-1 max-h-52 overflow-y-auto bg-white border border-slate-200 rounded-[3px] shadow-xl w-full divide-y divide-slate-100">
          {options.map((opt) => {
            const isSelected = opt.value === value
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value)
                  setIsOpen(false)
                }}
                className={`w-full px-3 py-2 text-left text-xs font-mono flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  isSelected ? 'bg-slate-100 text-slate-950 font-bold' : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && (
                  <span className="text-emerald-700 font-bold text-xs shrink-0">✓</span>
                )}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default function NewTicketModal({ isOpen, onClose, rooms = [], onSubmitTicket, initialRoomNumber = '' }) {
  const [roomNumber, setRoomNumber] = useState(initialRoomNumber || (rooms[0]?.roomNumber || 'Suite 301'))
  const [category, setCategory] = useState('HVAC / Climate')
  const [issue, setIssue] = useState('')
  const [urgency, setUrgency] = useState('HIGH')
  const [assignedTo, setAssignedTo] = useState('Chief Engineer Rashid')
  const [isRendered, setIsRendered] = useState(false)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    if (isOpen && initialRoomNumber) {
      setRoomNumber(initialRoomNumber)
    }
  }, [isOpen, initialRoomNumber])

  // Fluid Hardware-Accelerated Mount/Unmount lifecycle (<180ms)
  useEffect(() => {
    if (isOpen) {
      setIsRendered(true)
      const raf = requestAnimationFrame(() => {
        setIsVisible(true)
      })
      return () => cancelAnimationFrame(raf)
    } else {
      setIsVisible(false)
      const timer = setTimeout(() => {
        setIsRendered(false)
      }, 180)
      return () => clearTimeout(timer)
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return
    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = originalOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, onClose])

  if (!isRendered) return null

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!issue.trim()) return

    onSubmitTicket({
      roomNumber,
      category,
      issue: issue.trim(),
      urgency,
      assignedTo,
    })

    setIssue('')
    onClose()
  }

  return (
    <div 
      data-lenis-prevent="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      className={`fixed inset-0 z-50 bg-slate-950/65 flex items-end sm:items-center justify-center p-0 sm:p-4 transition-opacity duration-180 ease-out cursor-pointer ${
        isVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
      }`}
    >
      <div 
        data-lenis-prevent="true"
        onClick={(e) => e.stopPropagation()}
        className={`bg-[#FAF8F5] border-t sm:border border-slate-300 rounded-t-3xl sm:rounded-lg shadow-2xl max-w-lg w-full max-h-[92vh] sm:max-h-[90vh] overflow-y-auto overscroll-contain p-4 sm:p-7 space-y-4 sm:space-y-5 will-change-transform transition-all duration-180 ease-out cursor-default ${
          isVisible ? 'translate-y-0 opacity-100 sm:scale-100' : 'translate-y-8 opacity-0 sm:translate-y-2 sm:scale-95'
        }`}
      >
        {/* Mobile Sheet Grab Handle */}
        <div className="sm:hidden flex justify-center pt-0.5 pb-1">
          <div className="w-10 h-1 bg-slate-300 rounded-full" />
        </div>
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div>
            <span className="text-[10px] font-mono tracking-widest text-emerald-900 font-extrabold uppercase">
              ENGINEERING &bull; MAINTENANCE WORK ORDER
            </span>
            <h3 className="font-serif-grand text-xl sm:text-2xl text-slate-900 mt-0.5">
              New Engineering Ticket
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close maintenance ticket modal"
            className="w-8 h-8 rounded-full hover:bg-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-900 text-lg cursor-pointer font-bold transition-colors shrink-0"
          >
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs font-mono">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div className="min-w-0">
              <TicketSelectDropdown
                label="Suite Affected:"
                value={roomNumber}
                onChange={setRoomNumber}
                options={rooms.map((r) => ({
                  value: r.roomNumber,
                  label: `${r.roomNumber} (${r.name})`,
                }))}
              />
            </div>

            <div className="min-w-0">
              <TicketSelectDropdown
                label="Category:"
                value={category}
                onChange={setCategory}
                options={CATEGORY_OPTIONS}
              />
            </div>
          </div>

          <div>
            <label className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold block mb-1">
              Urgency Level:
            </label>
            <div className="grid grid-cols-4 gap-1.5 w-full">
              {['LOW', 'MEDIUM', 'HIGH', 'URGENT'].map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUrgency(u)}
                  className={`w-full py-2 px-1 rounded font-mono font-bold text-[10px] uppercase tracking-wider text-center transition-colors cursor-pointer border truncate ${
                    urgency === u
                      ? u === 'URGENT'
                        ? 'bg-red-900 text-white border-red-900 shadow-2xs'
                        : 'bg-slate-900 text-white border-slate-900 shadow-2xs'
                      : 'bg-white border-slate-200 text-slate-600 hover:border-slate-400'
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
            {urgency === 'URGENT' && (
              <span className="text-[10px] text-red-700 block mt-1">
                Warning: URGENT tickets automatically lock the suite to MAINTENANCE on PMS.
              </span>
            )}
          </div>

          <div>
            <label className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold block mb-1">
              Detailed Description of Issue:
            </label>
            <textarea
              required
              rows="3"
              maxLength={1000}
              value={issue}
              onChange={(e) => setIssue(e.target.value)}
              placeholder="Describe malfunction, leaking fixture, or calibration error..."
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-[2px] text-slate-900 focus:outline-none focus:border-slate-900"
            />
          </div>

          <div>
            <label className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold block mb-1">
              Assign to Engineer:
            </label>
            <input
              type="text"
              maxLength={100}
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
              placeholder="e.g. Chief Engineer Bilal"
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-[2px] text-slate-900 focus:outline-none focus:border-slate-900"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-xs font-mono uppercase font-bold text-slate-600 hover:text-slate-900 cursor-pointer transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 sm:flex-initial px-5 py-2.5 bg-[#0E1201] hover:bg-slate-900 text-[#FFF0CA] text-xs font-mono uppercase font-bold tracking-wider rounded-[2px] transition-colors cursor-pointer text-center shadow-2xs"
            >
              Submit Repair Ticket →
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
