import React, { useState, useRef, useEffect } from 'react'
import { useToast } from '../../context/ToastContext'

const HOTEL_TIME_OPTIONS = [
  { value: '07:00', label: '07:00 AM', tag: 'Early' },
  { value: '08:00', label: '08:00 AM' },
  { value: '08:30', label: '08:30 AM' },
  { value: '09:00', label: '09:00 AM' },
  { value: '09:30', label: '09:30 AM' },
  { value: '10:00', label: '10:00 AM' },
  { value: '10:30', label: '10:30 AM' },
  { value: '11:00', label: '11:00 AM', tag: 'Std Check-Out' },
  { value: '11:30', label: '11:30 AM' },
  { value: '12:00', label: '12:00 PM', tag: 'Noon' },
  { value: '12:30', label: '12:30 PM' },
  { value: '13:00', label: '01:00 PM' },
  { value: '13:30', label: '01:30 PM' },
  { value: '14:00', label: '02:00 PM', tag: 'Std Check-In' },
  { value: '14:30', label: '02:30 PM' },
  { value: '15:00', label: '03:00 PM' },
  { value: '15:30', label: '03:30 PM' },
  { value: '16:00', label: '04:00 PM' },
  { value: '16:30', label: '04:30 PM' },
  { value: '17:00', label: '05:00 PM' },
  { value: '18:00', label: '06:00 PM' },
  { value: '19:00', label: '07:00 PM' },
  { value: '20:00', label: '08:00 PM' },
  { value: '21:00', label: '09:00 PM' },
  { value: '22:00', label: '10:00 PM' },
]

function formatTime12(time24) {
  if (!time24) return ''
  const [hStr, mStr = '00'] = time24.split(':')
  let h = parseInt(hStr, 10)
  if (isNaN(h)) return time24
  const period = h >= 12 ? 'PM' : 'AM'
  h = h % 12 || 12
  const formattedH = h < 10 ? `0${h}` : `${h}`
  return `${formattedH}:${mStr} ${period}`
}

function TimeSelectDropdown({ label, value, onChange, helpText }) {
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

  const formattedDisplay = formatTime12(value) || value

  // If the current value is not in the predefined list, include it at the top
  const options = HOTEL_TIME_OPTIONS.some((o) => o.value === value)
    ? HOTEL_TIME_OPTIONS
    : [{ value, label: formattedDisplay, tag: 'Current' }, ...HOTEL_TIME_OPTIONS]

  return (
    <div ref={dropdownRef} className="relative w-full">
      {label && (
        <label className="text-[10px] uppercase text-slate-500 font-semibold block mb-1">
          {label}
        </label>
      )}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full px-3 py-2 bg-white border border-slate-300 hover:border-slate-400 rounded-[2px] text-slate-900 font-bold focus:outline-none focus:border-slate-900 transition-colors shadow-2xs cursor-pointer flex items-center justify-between gap-2 min-h-[38px] text-left"
      >
        <div className="flex items-center gap-2 truncate">
          <svg className="w-3.5 h-3.5 text-slate-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span className="text-xs font-mono font-bold text-slate-900">{formattedDisplay}</span>
          <span className="text-[10px] text-slate-400 font-mono font-normal">({value})</span>
        </div>
        <svg
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-slate-900' : ''}`}
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
        </svg>
      </button>

      {helpText && (
        <span className="text-[10px] text-slate-400 mt-1 block font-mono">{helpText}</span>
      )}

      {isOpen && (
        <div className="absolute z-50 left-0 right-0 mt-1 max-h-56 overflow-y-auto bg-white border border-slate-200 rounded-[2px] shadow-xl w-full divide-y divide-slate-100">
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
                  isSelected ? 'bg-slate-900 text-[#FFF0CA] font-bold' : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span>{opt.label}</span>
                  <span className={`text-[10px] ${isSelected ? 'text-amber-200/80' : 'text-slate-400'}`}>
                    ({opt.value})
                  </span>
                </div>
                {opt.tag && (
                  <span
                    className={`text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded-[2px] ${
                      isSelected ? 'bg-amber-400/20 text-amber-200' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {opt.tag}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default function HotelSettings({
  systemSettings = {},
  onSaveSettings,
}) {
  const { showToast } = useToast()
  const [depositRate, setDepositRate] = useState(String(systemSettings?.depositRate ?? 30))
  const [checkInTime, setCheckInTime] = useState(systemSettings?.checkInTime || '14:00')
  const [checkOutTime, setCheckOutTime] = useState(systemSettings?.checkOutTime || '11:00')
  const [policyNotes, setPolicyNotes] = useState(
    systemSettings?.policyNotes ||
      'Complimentary cancellation permitted up to 48 hours prior to 14:00 PKT check-in. The online advance deposit is non-refundable within 24 hours of scheduled arrival. Remaining balance is settled upon arrival at the Front Desk.'
  )
  const [savedNotice, setSavedNotice] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  // Keep form inputs synchronized when live settings load from MongoDB
  useEffect(() => {
    if (systemSettings?.depositRate !== undefined) {
      setDepositRate(String(systemSettings.depositRate))
    }
    if (systemSettings?.checkInTime) {
      setCheckInTime(systemSettings.checkInTime)
    }
    if (systemSettings?.checkOutTime) {
      setCheckOutTime(systemSettings.checkOutTime)
    }
    if (systemSettings?.policyNotes) {
      setPolicyNotes(systemSettings.policyNotes)
    }
  }, [
    systemSettings?.depositRate,
    systemSettings?.checkInTime,
    systemSettings?.checkOutTime,
    systemSettings?.policyNotes,
  ])

  // Handle Restore Defaults
  const handleRestoreDefaults = () => {
    setDepositRate('30')
    setCheckInTime('14:00')
    setCheckOutTime('11:00')
    setPolicyNotes(
      'Complimentary cancellation permitted up to 48 hours prior to 14:00 PKT check-in. The 30% online advance deposit is non-refundable within 24 hours of scheduled arrival. Remaining 70% balance is settled upon arrival at the Front Desk.'
    )
    showToast({
      type: 'info',
      title: 'Defaults Restored',
      message: 'Default policy presets loaded. Click Save Policy Settings to persist.',
    })
  }

  const handleDepositRateChange = (e) => {
    const raw = e.target.value
    if (raw === '') {
      setDepositRate('')
      return
    }
    const digitsOnly = raw.replace(/\D/g, '')
    if (!digitsOnly) {
      setDepositRate('')
      return
    }
    const parsed = parseInt(digitsOnly, 10)
    if (parsed > 100) {
      setDepositRate('100')
      return
    }
    setDepositRate(String(parsed))
  }

  const handleDepositRateBlur = () => {
    const num = parseInt(depositRate, 10)
    if (isNaN(num) || num < 1) {
      setDepositRate('1')
    } else if (num > 100) {
      setDepositRate('100')
    } else {
      setDepositRate(String(num))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const rateNum = Number(depositRate)
    if (!Number.isFinite(rateNum) || rateNum < 1 || rateNum > 100) {
      showToast({
        type: 'error',
        title: 'Invalid Deposit Split',
        message: 'Online Advance Split (%) must be between 1 and 100.',
      })
      return
    }

    const normalizedRate = Math.round(rateNum)
    try {
      setIsSaving(true)
      await onSaveSettings({
        taxRate: 0,
        depositRate: normalizedRate,
        checkInTime,
        checkOutTime,
        policyNotes,
      })
      setDepositRate(String(normalizedRate))
      setSavedNotice(true)
      showToast({
        type: 'success',
        title: 'Hotel Policies Saved',
        message: `Online deposit split saved to database (${normalizedRate}%).`,
      })
      setTimeout(() => setSavedNotice(false), 3000)
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Save Failed',
        message: err?.message || 'Could not save hotel settings to server.',
      })
    } finally {
      setIsSaving(false)
    }
  }

  // Dynamic preview calculations strictly bounded to 0..100%
  const clampedDepositRate = Math.min(100, Math.max(0, Number(depositRate) || 0))
  const remainingPercent = Math.max(0, 100 - clampedDepositRate)
  const sampleSuitePrice = 100000
  const sampleTotal = sampleSuitePrice
  const sampleAdvance = Math.round(sampleTotal * (clampedDepositRate / 100))
  const sampleBalance = sampleTotal - sampleAdvance

  return (
    <div className="bg-white border border-slate-200/90 rounded-[2px] shadow-xs p-6 sm:p-8 space-y-8">
      {/* 1. Header Banner */}
      <div className="border-b border-slate-100 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono uppercase tracking-widest text-slate-600 font-bold">
              System Configuration
            </span>
          </div>
          <h3 className="font-serif-grand text-2xl text-slate-900 mt-1">
            Hotel Policies &amp; Reservation Settings
          </h3>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleRestoreDefaults}
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-mono uppercase font-bold tracking-wider rounded-[2px] transition-colors cursor-pointer"
          >
            ↺ Recommended Presets
          </button>
          {savedNotice && (
            <span className="px-3 py-1 bg-emerald-100 text-emerald-950 font-mono text-xs font-bold rounded">
              ✓ Settings Saved
            </span>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8 text-xs font-mono">
        {/* 2. Setting Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* CARD 1: Online Advance Deposit Split */}
          <div className="p-5 bg-slate-50 border border-slate-200 rounded-[2px] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                Payment Guarantee
              </span>
              <span className="px-2 py-0.5 bg-blue-100 text-blue-950 text-[10px] font-bold rounded">
                Default: 30% / 70%
              </span>
            </div>

            <h4 className="font-serif-grand text-lg text-slate-900">
              Online Advance Deposit Requirement
            </h4>

            <div className="pt-2">
              <label className="text-[10px] uppercase text-slate-500 font-semibold block mb-1">
                Online Advance Split (%)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={depositRate}
                  onChange={handleDepositRateChange}
                  onBlur={handleDepositRateBlur}
                  placeholder="30"
                  className="w-32 px-3 py-2 bg-white border border-slate-300 rounded-[2px] text-slate-900 font-bold text-sm focus:outline-none focus:border-slate-900"
                />
                <span className="text-slate-500 text-sm font-bold">%</span>
                <span className="text-[11px] text-slate-500 ml-2">
                  (Remaining: <strong className="text-slate-900">{remainingPercent}%</strong> at Front Desk)
                </span>
              </div>
            </div>

            {/* Real-time Math Preview */}
            <div className="p-3 bg-white border border-slate-200 rounded-[2px] text-[11px] text-slate-600 space-y-1">
              <strong className="text-slate-900 block text-[10px] uppercase tracking-wider">
                Payment Distribution on PKR {sampleTotal.toLocaleString()}:
              </strong>
              <div>Paid Online via Safepay ({clampedDepositRate}%): <strong className="text-emerald-900">PKR {sampleAdvance.toLocaleString()}</strong></div>
              <div>Due at Front Desk ({remainingPercent}%): <strong className="text-slate-900">PKR {sampleBalance.toLocaleString()}</strong></div>
            </div>
          </div>

          {/* CARD 3: Cancellation Policy Terms */}
          <div className="p-5 bg-slate-50 border border-slate-200 rounded-[2px] space-y-3">
            <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block">
              Legal Terms
            </span>

            <h4 className="font-serif-grand text-lg text-slate-900">
              Cancellation &amp; Refund Terms
            </h4>

            <div className="pt-2">
              <label className="text-[10px] uppercase text-slate-500 font-semibold block mb-1">
                Policy Agreement Text
              </label>
              <textarea
                rows="4"
                maxLength={2000}
                value={policyNotes}
                onChange={(e) => setPolicyNotes(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-[2px] text-slate-900 focus:outline-none focus:border-slate-900 font-mono text-xs leading-relaxed"
              />
            </div>
          </div>
        </div>

        {/* 3. Bottom Save Bar */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-200">
          <div className="text-[11px] text-slate-500">
            Changes update pricing calculations and booking receipts across the entire hotel system.
          </div>
          <button
            type="submit"
            disabled={isSaving}
            className="px-6 py-3 bg-[#0E1201] hover:bg-slate-900 disabled:opacity-60 text-[#FFF0CA] font-bold uppercase tracking-wider rounded-[2px] transition-colors cursor-pointer"
          >
            {isSaving ? 'Saving Policy...' : 'Save Policy Settings →'}
          </button>
        </div>
      </form>
    </div>
  )
}
