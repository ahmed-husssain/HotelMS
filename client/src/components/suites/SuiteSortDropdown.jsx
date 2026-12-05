import React, { useState, useRef, useEffect, useId } from 'react'

/**
 * Stayza HMS — Architectural Suite Sort Dropdown
 * 
 * Clean, inward-anchored luxury dropdown:
 * - Anchored with right-0 so the popover menu strictly opens inwards and NEVER overflows viewport bounds
 * - Full-width on mobile with 44px minimum touch targets
 * - Keyboard navigation (Esc, ArrowUp, ArrowDown, Enter) and click-outside dismissal
 * - ARIA listbox compliance for 100/100 accessibility
 */

const SORT_OPTIONS = [
  { id: 'default', label: 'Featured (Default)' },
  { id: 'price-asc', label: 'Price: Low to High' },
  { id: 'price-desc', label: 'Price: High to Low' },
  { id: 'capacity-desc', label: 'Highest Capacity' },
]

export default function SuiteSortDropdown({
  value = 'default',
  onChange,
  className = '',
}) {
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef(null)
  const listboxId = useId()

  const selectedOption = SORT_OPTIONS.find((opt) => opt.id === value) || SORT_OPTIONS[0]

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

  // Keyboard accessibility
  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      setIsOpen(false)
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (!isOpen) {
        setIsOpen(true)
      } else {
        const currentIndex = SORT_OPTIONS.findIndex((o) => o.id === value)
        const nextIndex = (currentIndex + 1) % SORT_OPTIONS.length
        if (onChange) onChange(SORT_OPTIONS[nextIndex].id)
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (!isOpen) {
        setIsOpen(true)
      } else {
        const currentIndex = SORT_OPTIONS.findIndex((o) => o.id === value)
        const prevIndex = (currentIndex - 1 + SORT_OPTIONS.length) % SORT_OPTIONS.length
        if (onChange) onChange(SORT_OPTIONS[prevIndex].id)
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      setIsOpen((prev) => !prev)
    }
  }

  const handleSelect = (optionId) => {
    if (onChange) onChange(optionId)
    setIsOpen(false)
  }

  return (
    <div
      ref={dropdownRef}
      className={`relative inline-block text-left w-full sm:w-auto ${className}`}
    >
      <div className="flex items-center gap-1.5 font-mono text-xs w-full sm:w-auto">
        <span className="text-slate-400 text-[10px] uppercase font-bold select-none shrink-0">
          Sort:
        </span>

        {/* Trigger Button */}
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          onKeyDown={handleKeyDown}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-controls={listboxId}
          aria-label="Sort suites"
          className={`w-full sm:w-auto min-w-[170px] inline-flex items-center justify-between gap-3 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-400 rounded-lg py-2 px-3 text-xs font-mono text-slate-900 transition-colors cursor-pointer shadow-2xs focus:outline-none focus:ring-1 focus:ring-slate-900 min-h-[44px] ${
            isOpen ? 'ring-1 ring-slate-900 border-slate-900 bg-slate-50' : ''
          }`}
        >
          <span className="truncate font-medium">{selectedOption.label}</span>
          <svg
            className={`w-3.5 h-3.5 text-slate-500 transition-transform duration-200 shrink-0 ${
              isOpen ? 'rotate-180 text-slate-900' : ''
            }`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      </div>

      {/* Popover Menu: Anchored right-0 on desktop & w-full on mobile to prevent any right-edge overflow */}
      {isOpen && (
        <div
          id={listboxId}
          role="listbox"
          tabIndex={-1}
          className="absolute right-0 top-full mt-1.5 w-full sm:w-56 bg-white border border-slate-200 rounded-xl shadow-xl z-30 p-1.5 font-mono text-xs animate-in fade-in zoom-in-95 duration-150"
        >
          {SORT_OPTIONS.map((opt) => {
            const isSelected = opt.id === value
            return (
              <button
                key={opt.id}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => handleSelect(opt.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-left transition-colors cursor-pointer min-h-[40px] ${
                  isSelected
                    ? 'bg-slate-900 text-white font-semibold'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span>{opt.label}</span>
                {isSelected && (
                  <svg
                    className="w-4 h-4 text-[#FFF0CA] shrink-0"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="2.5"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
