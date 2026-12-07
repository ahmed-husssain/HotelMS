import React, { useEffect, useState, useRef } from 'react'
import { validateEmailDomain } from '../../utils/emailValidation'

export default function CheckInModal({
  isOpen,
  onClose,
  selectedArrival,
  rooms = [],
  onConfirmCheckIn,
  onRequestRushCleaning,
}) {
  const [selectedRoomNumber, setSelectedRoomNumber] = useState('')
  const [rfidKey, setRfidKey] = useState('KF-8921')
  const [settleBalanceNow, setSettleBalanceNow] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState('CASH')
  const [isCalibrating, setIsCalibrating] = useState(false)
  const [isRendered, setIsRendered] = useState(false)
  const [isVisible, setIsVisible] = useState(false)
  const [rushRequested, setRushRequested] = useState(false)
  const [isSuiteDropdownOpen, setIsSuiteDropdownOpen] = useState(false)
  const [walkInName, setWalkInName] = useState('')
  const [walkInPhone, setWalkInPhone] = useState('')
  const [walkInEmail, setWalkInEmail] = useState('')
  const [walkInCnic, setWalkInCnic] = useState('')
  const [walkInNights, setWalkInNights] = useState(1)
  const [walkInError, setWalkInError] = useState('')
  const suiteDropdownRef = useRef(null)

  // Close suite dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (suiteDropdownRef.current && !suiteDropdownRef.current.contains(e.target)) {
        setIsSuiteDropdownOpen(false)
      }
    }
    if (isSuiteDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isSuiteDropdownOpen])

  // Sync selected room when arrival opens
  useEffect(() => {
    if (selectedArrival) {
      setSelectedRoomNumber(selectedArrival.roomNumber || '')
      setSettleBalanceNow(false)
      setPaymentMethod('CASH')
      setRushRequested(false)
      setIsSuiteDropdownOpen(false)
      setWalkInName('')
      setWalkInPhone('')
      setWalkInEmail('')
      setWalkInCnic('')
      setWalkInNights(selectedArrival.nights || 1)
      setWalkInError('')
    }
  }, [selectedArrival])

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

  if (!isRendered || !selectedArrival) return null

  // Lookup target room status
  const currentRoom = rooms.find((r) => r.roomNumber === selectedRoomNumber)
  const isDirty = currentRoom && (currentRoom.status === 'DIRTY' || currentRoom.status === 'CLEANING')
  const isMaintenance = currentRoom && currentRoom.status === 'MAINTENANCE'
  const isOccupied = currentRoom && currentRoom.status === 'OCCUPIED'
  const isBlocked = isDirty || isMaintenance || isOccupied

  const isWalkIn = Boolean(selectedArrival?.isWalkIn)

  // Pricing & Balance calculations
  const validWalkInNights = Math.min(7, Math.max(1, Number(walkInNights) || 1))
  const walkInNightly = currentRoom?.nightlyRate || selectedArrival.nightlyRate || selectedArrival.totalValuation || 0
  const totalAmount = isWalkIn
    ? walkInNightly * validWalkInNights
    : (selectedArrival.totalValuation || (selectedArrival.advancePaid ? Math.round(selectedArrival.advancePaid / 0.3) : 0))
  const advancePaid = isWalkIn ? 0 : (selectedArrival.advancePaid || 0)
  const balanceDue = Math.max(0, totalAmount - advancePaid)

  // Available clean suites in the SAME property branch for upgrade/reassignment
  const activeLocationId = currentRoom?.locationId || selectedArrival?.locationId
  const cleanSuites = rooms.filter(
    (r) => r.status === 'AVAILABLE' && (!activeLocationId || r.locationId === activeLocationId)
  )

  const handleProcess = (e) => {
    e.preventDefault()
    if (isBlocked) return
    setWalkInError('')

    if (isWalkIn) {
      if (!walkInName.trim() || walkInName.trim().length < 2) {
        setWalkInError('Guest full name is required.')
        return
      }
      if (!walkInPhone.trim() || walkInPhone.trim().length < 10) {
        setWalkInError('Valid contact number is required (digits only, min 10 digits).')
        return
      }
      if (!walkInCnic.trim() || walkInCnic.trim().length !== 13) {
        setWalkInError('National ID / CNIC must be exactly 13 digits.')
        return
      }
      if (walkInEmail.trim()) {
        const emailErr = validateEmailDomain(walkInEmail)
        if (emailErr) {
          setWalkInError(emailErr)
          return
        }
      }
    }

    setIsCalibrating(true)
    setTimeout(() => {
      setIsCalibrating(false)
      onConfirmCheckIn(selectedArrival.id, selectedRoomNumber, {
        paymentMethod: settleBalanceNow ? paymentMethod : null,
        settleBalanceNow,
        ...(isWalkIn
          ? {
              guestName: walkInName.trim(),
              guestPhone: walkInPhone.trim(),
              guestEmail: walkInEmail.trim() || `walkin-${Date.now().toString().slice(-5)}@stayza.com`,
              identificationNumber: walkInCnic.trim(),
              nights: validWalkInNights,
              totalValuation: totalAmount,
              advancePaid: 0,
            }
          : {}),
      })
      onClose()
    }, 600)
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
        className={`bg-[#FAF8F5] border-t sm:border border-slate-300 rounded-t-2xl sm:rounded-[3px] shadow-xl max-w-lg w-full min-w-0 max-h-[92vh] overflow-y-auto overflow-x-hidden overscroll-contain p-5 sm:p-8 space-y-5 sm:space-y-6 transition-[opacity,transform] duration-150 ease-out cursor-default ${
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
              {isWalkIn ? 'FRONT DESK • WALK-IN CHECK-IN' : 'FRONT DESK • GUEST CHECK-IN'}
            </span>
            <h3 className="font-serif-grand text-2xl text-slate-900 mt-0.5">
              {isWalkIn ? `Walk-In Check-In • ${selectedRoomNumber}` : `Check-In ${selectedArrival.guest}`}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close check-in modal"
            className="w-8 h-8 rounded-full hover:bg-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-900 text-lg cursor-pointer font-bold transition-colors"
          >
            &times;
          </button>
        </div>

        {/* Walk-In Guest Form OR Online Reservation Summary Card */}
        {isWalkIn ? (
          <div className="p-4 bg-white border border-slate-200/80 rounded-[2px] text-xs font-mono space-y-3">
            {walkInError && (
              <div className="p-2.5 bg-red-50 border border-red-200 text-red-900 text-[11px] rounded-[2px]">
                {walkInError}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] uppercase text-slate-500 font-bold block mb-1">Guest Full Name *</label>
                <input
                  type="text"
                  value={walkInName}
                  onChange={(e) => setWalkInName(e.target.value)}
                  placeholder="e.g. Bilal Ahmed"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-[2px] text-slate-900 focus:outline-none focus:border-slate-900"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase text-slate-500 font-bold block mb-1">Contact Number *</label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={13}
                  value={walkInPhone}
                  onChange={(e) => setWalkInPhone(e.target.value.replace(/\D/g, '').slice(0, 13))}
                  placeholder="03001234567"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-[2px] text-slate-900 focus:outline-none focus:border-slate-900"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase text-slate-500 font-bold block mb-1">National ID / CNIC (13 Digits) *</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={13}
                  value={walkInCnic}
                  onChange={(e) => setWalkInCnic(e.target.value.replace(/\D/g, '').slice(0, 13))}
                  placeholder="4210112345671"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-[2px] text-slate-900 focus:outline-none focus:border-slate-900"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase text-slate-500 font-bold block mb-1">Stay Nights (Max 7) *</label>
                <input
                  type="number"
                  min="1"
                  max="7"
                  inputMode="numeric"
                  value={walkInNights}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '')
                    if (digits === '') {
                      setWalkInNights('')
                      return
                    }
                    // When replacing an existing single digit without backspacing (e.g. "1" -> "14"), use the newly typed digit
                    const targetDigit = digits.length > 1 ? Number(digits.slice(-1)) : Number(digits)
                    if (targetDigit >= 1 && targetDigit <= 7) {
                      setWalkInNights(targetDigit)
                    } else if (targetDigit > 7) {
                      setWalkInNights(7)
                    } else {
                      setWalkInNights(1)
                    }
                  }}
                  onBlur={() => setWalkInNights((prev) => Math.min(7, Math.max(1, Number(prev) || 1)))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-[2px] text-slate-900 focus:outline-none focus:border-slate-900"
                />
              </div>
            </div>
            <div>
              <label className="text-[10px] uppercase text-slate-500 font-bold block mb-1">Guest Email (Optional)</label>
              <input
                type="email"
                value={walkInEmail}
                onChange={(e) => setWalkInEmail(e.target.value)}
                placeholder="guest@example.com"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-[2px] text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-2.5 text-slate-900 font-bold">
              <span>Full Walk-In Tariff ({validWalkInNights} {validWalkInNights === 1 ? 'Night' : 'Nights'}):</span>
              <span className="text-amber-950">PKR {totalAmount.toLocaleString()}</span>
            </div>
          </div>
        ) : (
          <div className="p-4 bg-white border border-slate-200/80 rounded-[2px] text-xs font-mono space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-500">Contact Number:</span>
              <span className="text-slate-900 font-bold">{selectedArrival.phone}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">National ID / CNIC:</span>
              <span className="text-slate-900 font-bold">
                {selectedArrival.identificationNumber || selectedArrival.guestDetails?.identificationNumber || 'Verified Online'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Duration:</span>
              <span className="text-slate-700">{selectedArrival.nights || 1} {selectedArrival.nights === 1 ? 'Night' : 'Nights'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Online Deposit (30% Safepay):</span>
              <span className="font-bold text-emerald-900">PKR {advancePaid.toLocaleString()}</span>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-2 text-slate-900 font-bold">
              <span>Remaining 70% Balance Due:</span>
              <span className="text-amber-950">PKR {balanceDue.toLocaleString()}</span>
            </div>
          </div>
        )}

        <form onSubmit={handleProcess} className="space-y-5">
          {/* 1. ROOM ASSIGNMENT & DIRTY ROOM GUARD (Custom Luxury Dropdown - Zero Overflow) */}
          <div className="space-y-2 w-full min-w-0" ref={suiteDropdownRef}>
            <label className="text-[10px] font-mono uppercase tracking-wider font-semibold text-slate-600 block">
              Assigned Suite (Reassign or Upgrade if Needed):
            </label>
            <div className="relative w-full min-w-0 max-w-full">
              {/* Custom Luxury Dropdown Trigger */}
              <button
                type="button"
                onClick={() => setIsSuiteDropdownOpen((prev) => !prev)}
                className="w-full max-w-full min-w-0 px-3 py-2.5 bg-white border border-slate-300 hover:border-slate-800 rounded-[2px] text-xs font-mono text-slate-900 flex items-center justify-between gap-2 cursor-pointer shadow-2xs focus:outline-none focus:border-slate-900"
              >
                <div className="flex items-center gap-2 min-w-0 truncate">
                  <span className="font-bold truncate">
                    {selectedRoomNumber
                      ? `${selectedRoomNumber} • ${currentRoom?.name || currentRoom?.tier || 'Assigned Suite'}`
                      : 'Select a Suite'}
                  </span>
                  {currentRoom && (
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded-[2px] font-bold uppercase shrink-0 ${
                        currentRoom.status === 'DIRTY'
                          ? 'bg-red-100 text-red-900'
                          : currentRoom.status === 'CLEANING'
                          ? 'bg-blue-100 text-blue-900'
                          : 'bg-emerald-100 text-emerald-900'
                      }`}
                    >
                      {currentRoom.status}
                    </span>
                  )}
                </div>
                <svg
                  className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-150 shrink-0 ${
                    isSuiteDropdownOpen ? 'rotate-180 text-slate-900' : ''
                  }`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {/* Custom Popover Menu (100% Locked to Input Width, Zero Overflow) */}
              {isSuiteDropdownOpen && (
                <div className="absolute left-0 right-0 top-full mt-1 w-full bg-white border border-slate-300 rounded-[2px] shadow-xl z-50 overflow-hidden divide-y divide-slate-100">
                  <div className="max-h-56 overflow-y-auto overscroll-contain">
                    {/* Currently Assigned Room Option */}
                    {selectedRoomNumber && currentRoom && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedRoomNumber(selectedRoomNumber)
                          setIsSuiteDropdownOpen(false)
                        }}
                        className={`w-full text-left px-3 py-2 text-xs font-mono flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          selectedRoomNumber === currentRoom.roomNumber ? 'bg-slate-50' : 'hover:bg-slate-50/70'
                        }`}
                      >
                        <div className="truncate min-w-0 pr-2">
                          <strong className="text-slate-900">{currentRoom.roomNumber}</strong>
                          <span className="text-slate-600 ml-1.5 truncate">
                            &bull; {currentRoom.name || currentRoom.tier || 'Assigned Suite'}
                          </span>
                        </div>
                        <span
                          className={`text-[9px] px-1.5 py-0.5 rounded-[2px] font-bold uppercase shrink-0 ${
                            currentRoom.status === 'DIRTY'
                              ? 'bg-red-100 text-red-900'
                              : currentRoom.status === 'CLEANING'
                              ? 'bg-blue-100 text-blue-900'
                              : 'bg-emerald-100 text-emerald-900'
                          }`}
                        >
                          {currentRoom.status}
                        </span>
                      </button>
                    )}

                    {/* Clean Available Suites Section Header */}
                    {cleanSuites.filter((r) => r.roomNumber !== selectedRoomNumber).length > 0 && (
                      <div className="px-3 py-1 bg-slate-100/70 text-[10px] font-mono uppercase tracking-wider text-slate-500 font-bold border-y border-slate-200/60">
                        Available Clean Suites ({cleanSuites.filter((r) => r.roomNumber !== selectedRoomNumber).length})
                      </div>
                    )}

                    {/* Available Clean Suites List */}
                    {cleanSuites
                      .filter((r) => r.roomNumber !== selectedRoomNumber)
                      .map((r) => (
                        <button
                          key={r.roomNumber}
                          type="button"
                          onClick={() => {
                            setSelectedRoomNumber(r.roomNumber)
                            setIsSuiteDropdownOpen(false)
                          }}
                          className={`w-full text-left px-3 py-2 text-xs font-mono flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            selectedRoomNumber === r.roomNumber ? 'bg-slate-100 font-bold' : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="truncate min-w-0 pr-2">
                            <strong className="text-slate-900">{r.roomNumber}</strong>
                            <span className="text-slate-600 ml-1.5 truncate">
                              &bull; {r.name}
                            </span>
                          </div>
                          <span className="text-[9px] px-1.5 py-0.5 rounded-[2px] font-bold uppercase shrink-0 bg-emerald-100 text-emerald-900">
                            CLEAN
                          </span>
                        </button>
                      ))}
                  </div>
                </div>
              )}
            </div>

            {/* Dirty Room Alert Barrier */}
            {isDirty && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-[2px] text-xs font-mono text-red-900 space-y-2">
                <div className="font-bold flex items-center gap-1.5">
                  <span>&bull;</span>
                  <span>SUITE NOT READY: {selectedRoomNumber} is currently {currentRoom.status}</span>
                </div>
                <p className="text-[11px] text-red-700 leading-relaxed">
                  Housekeeping has not marked this suite clean yet. You can alert Housekeeping for rush cleaning or quickly switch to an available clean suite.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {cleanSuites.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedRoomNumber(cleanSuites[0].roomNumber)}
                      className="px-2.5 py-1.5 bg-[#0E1201] text-[#FFF0CA] text-[10px] uppercase font-bold tracking-wider rounded-[2px] cursor-pointer hover:bg-slate-900 transition-colors"
                    >
                      Assign Clean {cleanSuites[0].roomNumber} &rarr;
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={rushRequested}
                    onClick={() => {
                      setRushRequested(true)
                      if (onRequestRushCleaning) {
                        onRequestRushCleaning(selectedRoomNumber, selectedArrival?.guest || 'Arriving Guest')
                      }
                    }}
                    className="px-2.5 py-1.5 bg-amber-700 disabled:opacity-75 text-white text-[10px] uppercase font-bold tracking-wider rounded-[2px] cursor-pointer hover:bg-amber-800 transition-colors"
                  >
                    {rushRequested ? '✓ Priority Alert Sent to Housekeeping' : 'Request Rush Cleaning'}
                  </button>
                </div>
              </div>
            )}

            {isMaintenance && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-[2px] text-xs font-mono text-amber-900 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <span>&bull;</span>
                  <span>MAINTENANCE HOLD: {selectedRoomNumber} is locked for repairs</span>
                </div>
                <p className="text-[11px] text-amber-700">
                  Please select an alternative available suite from the dropdown above.
                </p>
              </div>
            )}

            {isOccupied && currentRoom?.roomNumber !== selectedArrival.roomNumber && (
              <div className="p-3 bg-slate-100 border border-slate-300 rounded-[2px] text-xs font-mono text-slate-800">
                This suite is currently occupied by another in-house guest.
              </div>
            )}
          </div>

          {/* 2. ROOM / BALANCE COLLECTION OPTION */}
          {balanceDue > 0 && (
            <div className="p-4 bg-slate-50 border border-slate-200/90 rounded-[2px] space-y-3">
              <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-slate-700 block">
                {isWalkIn ? 'Walk-In Tariff Collection at Check-In' : 'Balance Collection at Check-In'} (PKR {balanceDue.toLocaleString()})
              </span>
              {isWalkIn && (
                <p className="text-[10px] font-mono text-slate-500">
                  Covers room stay ({validWalkInNights} {validWalkInNights === 1 ? 'night' : 'nights'}). Any extra in-stay services ordered later will be settled at check-out.
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
                <label
                  className={`flex items-center gap-2 p-2.5 border rounded-[2px] cursor-pointer transition-colors ${
                    settleBalanceNow
                      ? 'border-emerald-600 bg-emerald-50/50 text-emerald-950 font-bold'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  <input
                    type="radio"
                    name="settleOption"
                    checked={settleBalanceNow}
                    onChange={() => setSettleBalanceNow(true)}
                    className="accent-emerald-900"
                  />
                  <span>Collect Now at Desk</span>
                </label>

                <label
                  className={`flex items-center gap-2 p-2.5 border rounded-[2px] cursor-pointer transition-colors ${
                    !settleBalanceNow
                      ? 'border-slate-900 bg-slate-100 text-slate-900 font-bold'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  <input
                    type="radio"
                    name="settleOption"
                    checked={!settleBalanceNow}
                    onChange={() => setSettleBalanceNow(false)}
                    className="accent-slate-900"
                  />
                  <span>Pay at Check-Out</span>
                </label>
              </div>

              {/* Payment Method Selector if collecting now */}
              {settleBalanceNow && (
                <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between text-xs font-mono">
                  <span className="text-slate-600 text-[11px]">Payment Mode:</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('CASH')}
                      className={`px-3 py-1.5 rounded-[2px] text-xs font-mono uppercase font-bold transition-colors cursor-pointer ${
                        paymentMethod === 'CASH'
                          ? 'bg-[#0E1201] text-[#FFF0CA]'
                          : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      Cash Drawer
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('CARD_POS')}
                      className={`px-3 py-1.5 rounded-[2px] text-xs font-mono uppercase font-bold transition-colors cursor-pointer ${
                        paymentMethod === 'CARD_POS'
                          ? 'bg-[#0E1201] text-[#FFF0CA]'
                          : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      Card POS Machine
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 3. ROOM KEYCARD ISSUANCE */}
          <div>
            <label className="text-[10px] font-mono uppercase tracking-wider font-semibold text-slate-500 block mb-1">
              Issue Room Keycard (RFID Key)
            </label>
            <input
              type="text"
              required
              maxLength={50}
              value={rfidKey}
              onChange={(e) => setRfidKey(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-[2px] text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-900"
            />
          </div>

          <div className="p-3 bg-emerald-50 border border-emerald-200/80 rounded-[2px] text-[11px] font-mono text-emerald-900">
            Digital room key will update automatically on the guest portal.
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-mono uppercase text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type={isBlocked && cleanSuites.length > 0 ? 'button' : 'submit'}
              disabled={isCalibrating || (isBlocked && cleanSuites.length === 0)}
              onClick={() => {
                if (isBlocked && cleanSuites.length > 0) {
                  setSelectedRoomNumber(cleanSuites[0].roomNumber)
                }
              }}
              className={`px-5 py-2.5 text-xs font-mono uppercase font-bold tracking-wider rounded-[2px] transition-colors cursor-pointer ${
                isCalibrating
                  ? 'bg-slate-400 text-white cursor-wait'
                  : isBlocked
                  ? cleanSuites.length > 0
                    ? 'bg-amber-800 hover:bg-amber-900 text-white shadow-md'
                    : 'bg-slate-300 text-slate-500 cursor-not-allowed'
                  : 'bg-[#0E1201] hover:bg-slate-900 text-[#FFF0CA] shadow-md'
              }`}
            >
              {isCalibrating
                ? 'Encoding Keycard...'
                : isBlocked
                ? cleanSuites.length > 0
                  ? `Switch to Clean Suite (${cleanSuites[0].roomNumber}) →`
                  : 'Suite Not Ready (No Clean Suites)'
                : 'Complete Check-In →'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
