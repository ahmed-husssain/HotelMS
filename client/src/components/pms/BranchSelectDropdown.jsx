import { useState, useRef, useEffect, useId } from 'react'

/**
 * Stayza HMS — Minimalist Architectural Branch Selector
 * 
 * Clean, lightweight, zero-bloat dropdown:
 * - Zero emojis
 * - Branch name + room count on every row
 * - Minimalist stone/monochrome styling
 * - Click-outside dismissal & keyboard navigation (Esc, Arrow keys, Enter)
 */

const BRANCHES = [
  { id: 'all', label: 'All Branches', rooms: 18 },
  { id: 'sindh-coast', label: 'Sindh Coast', rooms: 5 },
  { id: 'hunza', label: 'Hunza Valley', rooms: 5 },
  { id: 'lahore', label: 'Lahore', rooms: 4 },
  { id: 'murree', label: 'Murree', rooms: 4 },
]

export default function BranchSelectDropdown({
  value = 'all',
  onChange,
  className = '',
  mobileFullWidth = false,
  unit = 'Rooms',
  ariaLabel = 'Filter by Property',
}) {
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef(null)
  const listboxId = useId()

  const selectedBranch = BRANCHES.find((b) => b.id === value) || BRANCHES[0]

  // Close when clicked outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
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

  // Keyboard navigation
  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      setIsOpen(false)
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (!isOpen) {
        setIsOpen(true)
      } else {
        const currentIndex = BRANCHES.findIndex((b) => b.id === value)
        const nextIndex = (currentIndex + 1) % BRANCHES.length
        if (onChange) onChange(BRANCHES[nextIndex].id)
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (!isOpen) {
        setIsOpen(true)
      } else {
        const currentIndex = BRANCHES.findIndex((b) => b.id === value)
        const prevIndex = (currentIndex - 1 + BRANCHES.length) % BRANCHES.length
        if (onChange) onChange(BRANCHES[prevIndex].id)
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      setIsOpen((prev) => !prev)
    }
  }

  const handleSelect = (branchId) => {
    if (onChange) onChange(branchId)
    setIsOpen(false)
  }

  return (
    <div
      ref={dropdownRef}
      className={`relative inline-block text-left ${mobileFullWidth ? 'w-full sm:w-auto' : ''} ${className}`}
    >
      {/* Minimalist Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-label={ariaLabel}
        className={`group inline-flex items-center justify-between gap-1.5 sm:gap-2.5 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-400 rounded-xl px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs font-mono transition-colors cursor-pointer shadow-xs focus:outline-none focus:ring-1 focus:ring-slate-900 min-h-[36px] sm:min-h-[40px] max-w-full min-w-0 ${
          mobileFullWidth ? 'w-full sm:w-auto' : ''
        } ${isOpen ? 'ring-1 ring-slate-900 border-slate-900' : ''}`}
      >
        <span className="font-bold text-slate-900 truncate min-w-0 flex-1 text-left">
          {selectedBranch.label}{' '}
          <span className="font-normal text-slate-500 hidden xs:inline">
            ({selectedBranch.rooms} {unit})
          </span>
        </span>

        {/* Minimal Chevron */}
        <svg
          className={`w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700 transition-transform duration-150 shrink-0 ${
            isOpen ? 'rotate-180 text-slate-900' : ''
          }`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Minimalist Popover Menu */}
      {isOpen && (
        <div
          id={listboxId}
          role="listbox"
          tabIndex={-1}
          aria-label={ariaLabel}
          className="absolute left-0 mt-1.5 w-64 max-w-[calc(100vw-32px)] bg-white border border-slate-200 rounded-xl shadow-xl py-1 z-50 overflow-hidden"
        >
          {BRANCHES.map((branch) => {
            const isSelected = branch.id === value
            return (
              <button
                key={branch.id}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => handleSelect(branch.id)}
                className={`w-full text-left px-3 py-2 text-xs font-mono flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-slate-900 text-white font-bold'
                    : 'text-slate-800 hover:bg-slate-100 font-medium'
                }`}
              >
                <span>{branch.label}</span>
                <span
                  className={`text-[11px] font-mono ${
                    isSelected ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  ({branch.rooms} {unit})
                </span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
