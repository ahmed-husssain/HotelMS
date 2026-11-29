import React, { useEffect, useState } from 'react'

export const INCIDENTAL_CATALOG = [
  { title: 'Room Service Dinner', price: 15000 },
  { title: 'Airport Chauffeur Transfer', price: 12000 },
  { title: 'Laundry & Dry Cleaning', price: 5500 },
  { title: 'Minibar Snacks & Drinks', price: 4500 },
  { title: 'Spa & Wellness Treatment', price: 22000 },
]

export default function AddChargeModal({ isOpen, onClose, selectedRoom, onAddIncidental }) {
  const [customItem, setCustomItem] = useState('')
  const [customAmount, setCustomAmount] = useState('')
  const [isRendered, setIsRendered] = useState(false)
  const [isVisible, setIsVisible] = useState(false)

  // Fast, lightweight Mount/Unmount lifecycle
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
      }, 150)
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

  if (!isRendered || !selectedRoom) return null

  const handlePostCatalog = (item) => {
    onAddIncidental(selectedRoom.roomNumber, item.title, item.price)
    onClose()
  }

  const handlePostCustom = (e) => {
    e.preventDefault()
    const amt = Number(customAmount)
    if (!customItem?.trim() || isNaN(amt) || amt <= 0) return
    onAddIncidental(selectedRoom.roomNumber, customItem.trim(), amt)
    setCustomItem('')
    setCustomAmount('')
    onClose()
  }

  return (
    <div 
      data-lenis-prevent="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      className={`fixed inset-0 z-50 bg-slate-950/75 flex items-end sm:items-center justify-center p-0 sm:p-4 transition-opacity duration-150 ease-out cursor-pointer ${
        isVisible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div 
        data-lenis-prevent="true"
        onClick={(e) => e.stopPropagation()}
        className={`bg-[#FAF8F5] border-t sm:border border-slate-300 rounded-t-2xl sm:rounded-[4px] shadow-2xl max-w-lg w-full p-5 sm:p-6 space-y-4 scrollbar-none transition-[opacity,transform] duration-150 ease-out cursor-default ${
          isVisible ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
        }`}
      >
        {/* Mobile Sheet Grab Handle */}
        <div className="sm:hidden flex justify-center -mt-1 mb-1">
          <div className="w-10 h-1 bg-slate-300 rounded-full" />
        </div>
        <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
          <div>
            <span className="text-[10px] font-mono tracking-widest text-emerald-900 font-extrabold uppercase">
              FRONT DESK &bull; EXTRA ROOM CHARGE
            </span>
            <h3 className="font-serif-grand text-xl sm:text-2xl text-slate-900 mt-0.5">
              Post to Bill &bull; {selectedRoom.roomNumber}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close charge modal"
            className="w-8 h-8 rounded-full hover:bg-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-900 text-lg cursor-pointer font-bold transition-colors"
          >
            &times;
          </button>
        </div>

        <div className="text-xs font-mono text-slate-600 flex items-center justify-between bg-white px-3 py-2 rounded-[2px] border border-slate-200/80">
          <span>Guest: <strong className="text-slate-900">{selectedRoom.guest || 'In-House Guest'}</strong></span>
          <span className="text-slate-500">Bill #: <strong className="text-slate-900">{selectedRoom.folioNumber || selectedRoom.bookingRef || `INV-${selectedRoom.roomNumber?.replace(/\D/g, '') || '101'}-9041`}</strong></span>
        </div>

        {/* Quick Catalog: 2-Column Responsive Compact Grid (Zero Scroll) */}
        <div className="space-y-1.5">
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-semibold">
            Everyday Hotel Services:
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {INCIDENTAL_CATALOG.map((item) => (
              <button
                key={item.title}
                type="button"
                onClick={() => handlePostCatalog(item)}
                className="p-2 bg-white border border-slate-200 hover:border-slate-900 rounded-[2px] text-[11px] font-mono flex justify-between items-center transition-all cursor-pointer text-left hover:bg-slate-50 shadow-2xs group"
              >
                <span className="text-slate-900 pr-1 group-hover:text-black leading-tight">{item.title}</span>
                <span className="font-bold text-slate-700 whitespace-nowrap text-[10px] shrink-0">+PKR {item.price.toLocaleString()}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Custom Item Form */}
        <form onSubmit={handlePostCustom} className="space-y-2.5 pt-2.5 border-t border-slate-200">
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-semibold">
            Or Post Custom Charge:
          </span>
          <div className="grid grid-cols-3 gap-2">
            <input
              type="text"
              required
              maxLength={100}
              placeholder="Item description"
              value={customItem}
              onChange={(e) => setCustomItem(e.target.value)}
              className="col-span-2 px-3 py-2 bg-white border border-slate-300 rounded-[2px] text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-900 transition-colors"
            />
            <input
              type="number"
              required
              min="1"
              max="1000000"
              placeholder="PKR Amount"
              value={customAmount}
              onChange={(e) => setCustomAmount(e.target.value)}
              className="px-3 py-2 bg-white border border-slate-300 rounded-[2px] text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-900 transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 bg-slate-900 hover:bg-black text-[#FFF0CA] text-xs font-mono uppercase font-bold tracking-wider rounded-[2px] transition-all cursor-pointer shadow-xs active:scale-[0.99]"
          >
            Add Charge to Room Bill &rarr;
          </button>
        </form>
      </div>
    </div>
  )
}
