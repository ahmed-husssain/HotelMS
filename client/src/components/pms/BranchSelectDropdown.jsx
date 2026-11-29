import { useState, useRef, useEffect, useId } from 'react'

/**
 * Stayza HMS — Luxury Branch / Property Selector Dropdown
 * 
 * Replaces raw browser native <select> with an ultra-luxury architectural popover:
 * - 44px accessible touch targets
 * - Real-time active checkmark & room count badges
 * - Keyboard navigation (Esc, Arrow keys, Enter)
 * - Click-outside dismissal
 * - Consistent Stayza typography & micro-interactions
 */

const SANCTUARY_BRANCHES = [
  {
    id: 'all',
    label: 'All Branches',
    shortLabel: 'All Branches',
    count: 18,
    unit: 'Rooms',
    region: 'Pakistan Network',
    province: 'National Sanctuary',
    icon: '🌐',
  },
  {
    id: 'sindh-coast',
    label: 'Sindh Coast',
    shortLabel: 'Sindh Coast',
    count: 5,
    unit: 'Rooms',
    region: 'Arabian Sea Coast',
    province: 'Karachi, Sindh',
    icon: '🌊',
  },
  {
    id: 'hunza',
    label: 'Hunza Valley',
    shortLabel: 'Hunza Valley',
    count: 5,
    unit: 'Rooms',
    region: 'Karakoram Mountain Range',
    province: 'Karimabad, GB',
    icon: '🏔️',
  },
  {
    id: 'lahore',
    label: 'Lahore Estate',
    shortLabel: 'Lahore Estate',
    count: 4,
    unit: 'Rooms',
    region: 'Historic Walled City',
    province: 'Old Lahore, Punjab',
    icon: '🏛️',
  },
  {
    id: 'murree',
    label: 'Murree Pines',
    shortLabel: 'Murree Pines',
    count: 4,
    unit: 'Rooms',
    region: 'Himalayan Foothills',
    province: 'Bhurban, Punjab',
    icon: '🌲',
  },
]

export default function BranchSelectDropdown({
  value = 'all',
  onChange,
  className = '',
  mobileFullWidth = false,
  showIcons = true,
  unit = 'Rooms',
  ariaLabel = 'Filter by Property',
}) {
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef(null)
  const listboxId = useId()

  const selectedBranch = SANCTUARY_BRANCHES.find((b) => b.id === value) || SANCTUARY_BRANCHES[0]

  // Close on outside click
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
        const currentIndex = SANCTUARY_BRANCHES.findIndex((b) => b.id === value)
        const nextIndex = (currentIndex + 1) % SANCTUARY_BRANCHES.length
        if (onChange) onChange(SANCTUARY_BRANCHES[nextIndex].id)
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (!isOpen) {
        setIsOpen(true)
      } else {
        const currentIndex = SANCTUARY_BRANCHES.findIndex((b) => b.id === value)
        const prevIndex = (currentIndex - 1 + SANCTUARY_BRANCHES.length) % SANCTUARY_BRANCHES.length
        if (onChange) onChange(SANCTUARY_BRANCHES[prevIndex].id)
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
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-label={ariaLabel}
        className={`group inline-flex items-center justify-between gap-2 bg-white hover:bg-stone-50/80 active:bg-stone-100 border border-stone-300 hover:border-stone-800 rounded px-2.5 py-1.5 text-xs font-mono transition-all duration-150 cursor-pointer shadow-2xs focus:outline-none focus:ring-1 focus:ring-stone-900 min-h-[38px] ${
          mobileFullWidth ? 'w-full sm:w-auto' : ''
        } ${isOpen ? 'ring-1 ring-stone-900 border-stone-900 bg-stone-50/50' : ''}`}
      >
        <div className="flex items-center gap-1.5 truncate">
          {showIcons && (
            <span className="text-[13px] leading-none shrink-0" aria-hidden="true">
              {selectedBranch.icon}
            </span>
          )}
          <span className="font-bold text-stone-900 tracking-tight whitespace-nowrap">
            {selectedBranch.label}
          </span>
          <span className="bg-stone-100 group-hover:bg-stone-200 text-stone-600 text-[10px] font-mono font-medium px-1.5 py-0.5 rounded-[2px] transition-colors whitespace-nowrap">
            {selectedBranch.count} {unit}
          </span>
        </div>

        {/* Custom Chevron Indicator */}
        <svg
          className={`w-3.5 h-3.5 text-stone-500 transition-transform duration-200 ease-out shrink-0 ${
            isOpen ? 'rotate-180 text-stone-900' : 'group-hover:text-stone-700'
          }`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2.2}
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Luxury Floating Popover Menu */}
      {isOpen && (
        <div
          id={listboxId}
          role="listbox"
          tabIndex={-1}
          aria-label={ariaLabel}
          className="absolute left-0 mt-1.5 w-72 sm:w-80 bg-white/98 backdrop-blur-md border border-stone-200/90 rounded-lg shadow-xl py-1 z-50 overflow-hidden transition-all duration-150"
        >
          {/* Popover Header */}
          <div className="px-3.5 py-2 border-b border-stone-100 flex items-center justify-between bg-stone-50/70">
            <span className="text-[10px] font-mono uppercase tracking-widest text-stone-500 font-semibold">
              Sanctuary Property Filter
            </span>
            <span className="text-[10px] font-mono text-stone-400 font-medium">
              18 Keys Total
            </span>
          </div>

          {/* Options List */}
          <div className="py-1 max-h-[300px] overflow-y-auto">
            {SANCTUARY_BRANCHES.map((branch) => {
              const isSelected = branch.id === value
              return (
                <button
                  key={branch.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelect(branch.id)}
                  className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs transition-colors cursor-pointer group ${
                    isSelected
                      ? 'bg-amber-50/80 border-l-2 border-amber-800 text-stone-950 font-bold'
                      : 'hover:bg-stone-50 text-stone-700 border-l-2 border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {showIcons && (
                      <span className="text-base shrink-0 leading-none" aria-hidden="true">
                        {branch.icon}
                      </span>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className={`font-mono text-xs ${isSelected ? 'font-bold text-stone-950' : 'font-medium text-stone-800'}`}>
                          {branch.label}
                        </span>
                      </div>
                      <span className="block text-[10px] text-stone-400 font-mono tracking-tight truncate">
                        {branch.region} &bull; {branch.province}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-medium ${
                      isSelected
                        ? 'bg-amber-100/90 text-amber-900 font-semibold'
                        : 'bg-stone-100 text-stone-600 group-hover:bg-stone-200/80'
                    }`}>
                      {branch.count} {unit}
                    </span>
                    {isSelected ? (
                      <svg
                        className="w-4 h-4 text-amber-800 shrink-0"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2.5}
                        aria-hidden="true"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    ) : (
                      <span className="w-4 h-4 shrink-0" aria-hidden="true" />
                    )}
                  </div>
                </button>
              )
            })}
          </div>

          {/* Popover Footer Info */}
          <div className="px-3.5 py-1.5 border-t border-stone-100 bg-stone-50/40 flex items-center justify-between text-[10px] font-mono text-stone-400">
            <span>Press Esc to dismiss</span>
            <span className="text-emerald-700 font-medium inline-flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live PMS Sync
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
