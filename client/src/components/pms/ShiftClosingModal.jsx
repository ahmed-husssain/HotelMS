import React, { useEffect, useState } from 'react'
import { useHotelData } from '../../context/HotelDataContext'

export default function ShiftClosingModal({
  isOpen,
  onClose,
  currentUser,
  shiftSession,
  openCashierShift,
}) {
  const {
    openingFloat,
    cashCollected,
    cardPOS,
    expectedCashTotal,
    deskPayments = [],
    expectedCheckouts = [],
    selectedLocation = 'all',
    closeCashierShift,
  } = useHotelData()

  const branchExpectedCheckouts =
    !selectedLocation || selectedLocation === 'all'
      ? expectedCheckouts
      : expectedCheckouts.filter((item) => (item.locationId || 'sindh-coast') === selectedLocation)
  const expectedCheckoutsTotal = branchExpectedCheckouts.reduce(
    (sum, item) => sum + (Number(item.balanceDue) || 0),
    0
  )

  const [countedCash, setCountedCash] = useState('')
  const [shiftNotes, setShiftNotes] = useState('All front desk check-outs verified. Drawer balanced.')
  const [nextStaffName, setNextStaffName] = useState(currentUser?.name || '')
  const [isClosed, setIsClosed] = useState(false)
  const [isRendered, setIsRendered] = useState(false)
  const [isVisible, setIsVisible] = useState(false)

  const isShiftCurrentlyClosed = shiftSession?.status === 'CLOSED'

  // Initialize counted cash to expected drawer total when opened
  useEffect(() => {
    if (isOpen) {
      setCountedCash(String(expectedCashTotal))
      if (currentUser?.name) setNextStaffName(currentUser.name)
    }
  }, [isOpen, expectedCashTotal, currentUser])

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

  if (!isRendered) return null

  const discrepancy = Number(countedCash || 0) - expectedCashTotal
  const hasDiscrepancy = discrepancy !== 0
  const isNotesMissing = hasDiscrepancy && (!shiftNotes || shiftNotes.trim().length < 5)

  const handleCloseShift = (e) => {
    e.preventDefault()
    if (isNotesMissing) return

    setIsClosed(true)
    closeCashierShift({
      countedCash,
      shiftNotes,
      actorName: currentUser?.name ? `${currentUser.name} (Front Desk)` : 'Front Desk Officer',
    })

    setTimeout(() => {
      setIsClosed(false)
      onClose()
    }, 900)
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
        className={`bg-[#FAF8F5] border-t sm:border border-slate-300 rounded-t-2xl sm:rounded-[3px] shadow-xl max-w-lg w-full max-h-[92vh] overflow-y-auto overscroll-contain p-5 sm:p-8 space-y-5 sm:space-y-6 transition-[opacity,transform] duration-150 ease-out cursor-default ${
          isVisible ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
        }`}
      >
        {/* Mobile Sheet Grab Handle */}
        <div className="sm:hidden flex justify-center -mt-1 mb-2">
          <div className="w-10 h-1 bg-slate-300 rounded-full" />
        </div>
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div>
            <span className="text-[10px] font-mono tracking-widest text-emerald-900 font-extrabold uppercase">
              FRONT DESK &bull; SHIFT CLOSING &amp; HANDOVER
            </span>
            <h3 className="font-serif-grand text-2xl text-slate-900 mt-0.5">
              Shift Closing &amp; Drawer Balancing
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shift closing modal"
            className="w-8 h-8 rounded-full hover:bg-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-900 text-lg cursor-pointer font-bold transition-colors"
          >
            &times;
          </button>
        </div>

        {/* Cashier Shift Summary */}
        <div className="p-4 bg-white border border-slate-200/80 rounded-[2px] text-xs font-mono space-y-2">
          <div className="flex justify-between">
            <span className="text-slate-500">Cashier on Duty:</span>
            <strong className="text-slate-900">{currentUser?.name || 'Front Desk Officer'}</strong>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Opening Cash Float:</span>
            <span>PKR {openingFloat.toLocaleString()}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Desk Cash Collected Today:</span>
            <span className="text-emerald-900 font-bold">+ PKR {cashCollected.toLocaleString()}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Card POS Slips Verified:</span>
            <span className="text-slate-800">PKR {cardPOS.toLocaleString()}</span>
          </div>
          <div className="flex justify-between pt-2 border-t border-slate-200 text-sm font-bold text-slate-900">
            <span>Expected Cash Drawer:</span>
            <span className="text-emerald-950 font-bold">PKR {expectedCashTotal.toLocaleString()}</span>
          </div>
        </div>

        {/* Today's Expected Check-Outs & Remaining Balance Due (Room + Delivered Extras - Paid/Safepay) */}
        <div className="p-4 bg-amber-50/50 border border-amber-200/80 rounded-[2px] text-xs font-mono space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wider font-bold text-amber-950">
              Expected Check-Outs Today ({branchExpectedCheckouts.length})
            </span>
            <strong className="text-amber-950 font-bold">
              + PKR {expectedCheckoutsTotal.toLocaleString()} Due
            </strong>
          </div>

          {branchExpectedCheckouts.length > 0 ? (
            <div className="max-h-28 overflow-y-auto overscroll-contain space-y-1.5 pr-1 text-[11px]">
              {branchExpectedCheckouts.map((item) => (
                <div
                  key={item.bookingReference || item.roomNumber}
                  className="p-2 bg-white border border-amber-200/60 rounded-[2px] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="font-bold text-slate-900">{item.roomNumber}</span>
                    <span className="text-slate-600 ml-1.5 truncate">({item.guestName})</span>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      {item.deliveredExtrasTotal > 0
                        ? `Includes PKR ${item.deliveredExtrasTotal.toLocaleString()} delivered services`
                        : 'Room balance due'}
                      {item.alreadyPaid > 0 ? ` • Paid/Safepay -PKR ${item.alreadyPaid.toLocaleString()}` : ''}
                    </div>
                  </div>
                  <strong className="text-amber-950 font-bold whitespace-nowrap">
                    PKR {Number(item.balanceDue || 0).toLocaleString()}
                  </strong>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-slate-500">
              No pending check-out balances due for today.
            </p>
          )}

          <div className="flex justify-between pt-2 border-t border-amber-200/70 text-[11px] text-slate-700">
            <span>Projected End-of-Day Cash (If Paid Cash):</span>
            <strong className="text-slate-950 font-bold">
              PKR {(expectedCashTotal + expectedCheckoutsTotal).toLocaleString()}
            </strong>
          </div>
        </div>

        {/* Itemized Desk Transactions (Recent) */}
        {deskPayments.length > 0 && (
          <div className="space-y-1.5">
            <span className="text-[10px] font-mono uppercase tracking-wider font-semibold text-slate-500 block">
              Today's Desk Transactions ({deskPayments.length}):
            </span>
            <div className="max-h-28 overflow-y-auto overscroll-contain space-y-1 pr-1 font-mono text-[11px]">
              {deskPayments.slice(0, 5).map((pay) => (
                <div
                  key={pay.id}
                  className="p-2 bg-slate-50 border border-slate-200/60 rounded-[2px] flex items-center justify-between"
                >
                  <div>
                    <span className="font-bold text-slate-900">{pay.roomNumber || 'Front Desk'}</span>
                    <span className="text-slate-500 ml-1.5">({pay.guest || 'Guest'})</span>
                    <span className="text-slate-400 ml-1.5 text-[10px]">
                      {pay.createdAt
                        ? `${new Date(pay.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })} · ${pay.time || new Date(pay.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`
                        : (pay.date ? `${pay.date} · ${pay.time}` : pay.time)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded-[2px] font-bold ${
                        pay.method === 'CASH'
                          ? 'bg-emerald-100 text-emerald-900'
                          : 'bg-blue-100 text-blue-900'
                      }`}
                    >
                      {pay.method}
                    </span>
                    <strong className="text-slate-900 font-bold">PKR {pay.amount.toLocaleString()}</strong>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {isShiftCurrentlyClosed ? (
          <div className="space-y-4">
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-[2px] text-xs font-mono space-y-2">
              <div className="flex items-center gap-2 text-amber-900 font-bold">
                <span>●</span>
                <span>Front Desk Shift Currently Closed</span>
              </div>
              <p className="text-slate-600 text-[11px] leading-relaxed">
                The previous cashier session was balanced and verified by{' '}
                <strong className="text-slate-900">{shiftSession?.staffName || 'Cashier'}</strong> at{' '}
                <strong className="text-slate-900">{shiftSession?.closedAt || 'Handover'}</strong>.
              </p>
              <div className="text-[11px] text-slate-500 pt-1 border-t border-amber-200/60">
                Opening Cash Float: <strong>PKR {openingFloat.toLocaleString()}</strong> ready for drawer startup.
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (openCashierShift) {
                  openCashierShift(nextStaffName || currentUser?.name || 'Front Desk Officer')
                }
                onClose()
              }}
              className="space-y-3"
            >
              <div>
                <label className="text-[10px] font-mono uppercase tracking-wider font-semibold text-slate-600 block mb-1">
                  Incoming Staff / Cashier on Duty:
                </label>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={nextStaffName}
                  onChange={(e) => setNextStaffName(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-[2px] text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-900"
                  placeholder="e.g. Ali Raza, Sara Ahmed"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-mono uppercase text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Dismiss
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-emerald-900 hover:bg-emerald-950 text-white text-xs font-mono uppercase font-bold tracking-wider rounded-[2px] cursor-pointer shadow-md"
                >
                  Open Shift &amp; Takeover Desk &rarr;
                </button>
              </div>
            </form>
          </div>
        ) : (
          <form onSubmit={handleCloseShift} className="space-y-4">
            <div>
              <label className="text-[10px] font-mono uppercase tracking-wider font-semibold text-slate-600 block mb-1">
                Physically Counted Cash in Drawer (PKR):
              </label>
              <input
                type="number"
                required
                min="0"
                step="1"
                value={countedCash}
                onChange={(e) => setCountedCash(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-[2px] text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-900 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
            </div>

            {/* Variance Badge */}
            <div
              className={`p-3 rounded-[2px] text-xs font-mono flex justify-between items-center ${
                discrepancy === 0
                  ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                  : discrepancy < 0
                  ? 'bg-red-50 text-red-900 border border-red-200'
                  : 'bg-amber-50 text-amber-900 border border-amber-200'
              }`}
            >
              <span className="font-semibold">
                {discrepancy === 0
                  ? 'Drawer Status:'
                  : discrepancy < 0
                  ? 'Cash Shortage Detected:'
                  : 'Cash Overage Detected:'}
              </span>
              <strong className="font-bold text-sm">
                {discrepancy === 0
                  ? 'PKR 0 (BALANCED)'
                  : `${discrepancy < 0 ? '-' : '+'}PKR ${Math.abs(discrepancy).toLocaleString()}`}
              </strong>
            </div>

            {/* Handover remarks */}
            <div>
              <label className="text-[10px] font-mono uppercase tracking-wider font-semibold text-slate-600 block mb-1">
                Handover Remarks / Discrepancy Explanation:
                {hasDiscrepancy && (
                  <span className="text-red-700 font-bold ml-1">* Mandatory for variance</span>
                )}
              </label>
              <textarea
                rows="2"
                required={hasDiscrepancy}
                maxLength={1000}
                value={shiftNotes}
                onChange={(e) => setShiftNotes(e.target.value)}
                placeholder={
                  hasDiscrepancy
                    ? 'Required: Explain drawer shortage/overage reason before closing...'
                    : 'Enter handover notes for incoming cashier...'
                }
                className={`w-full px-3 py-2 bg-white border rounded-[2px] text-xs font-mono text-slate-900 focus:outline-none ${
                  isNotesMissing
                    ? 'border-red-400 focus:border-red-700 bg-red-50/20'
                    : 'border-slate-300 focus:border-slate-900'
                }`}
              />
              {isNotesMissing && (
                <p className="text-[11px] font-mono text-red-700 mt-1">
                  Please enter a brief note explaining the PKR {Math.abs(discrepancy).toLocaleString()} variance before closing.
                </p>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-mono uppercase text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isClosed || isNotesMissing}
                className={`px-5 py-2.5 text-xs font-mono uppercase font-bold tracking-wider rounded-[2px] transition-colors ${
                  isNotesMissing
                    ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                    : 'bg-[#0E1201] hover:bg-slate-900 text-[#FFF0CA] cursor-pointer shadow-md'
                }`}
              >
                {isClosed ? 'Shift Closed!' : 'Verify & Close Shift →'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
