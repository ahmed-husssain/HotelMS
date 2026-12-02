import React, { useState } from 'react'
import { Link } from 'react-router-dom'

export default function BookingLookup({
  currentUser,
  bookingCode,
  setBookingCode,
  guestEmailInput,
  setGuestEmailInput,
  searchError,
  onSubmit,
  onLoadDemo,
}) {
  const [localError, setLocalError] = useState('')
  const [showManualLookup, setShowManualLookup] = useState(!currentUser)
  const [isDemoLoading, setIsDemoLoading] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleDemoClick = () => {
    if (isDemoLoading) return
    setIsDemoLoading(true)
    if (onLoadDemo) {
      onLoadDemo()
    }
  }

  const handleFormSubmit = async (e) => {
    e.preventDefault()
    setLocalError('')

    if (!bookingCode?.trim() && !guestEmailInput?.trim()) {
      setLocalError('Please enter your booking reference code.')
      return
    }

    if (onSubmit) {
      setIsSubmitting(true)
      try {
        await onSubmit(e)
      } finally {
        setIsSubmitting(false)
      }
    }
  }

  return (
    <main className="flex-1 w-full flex items-center justify-center p-4 overflow-hidden">
      <div className="w-full max-w-sm text-center">
        {currentUser && !showManualLookup ? (
          <div className="bg-white border border-slate-200/90 shadow-xl p-5 sm:p-6 rounded-2xl text-center space-y-4">
            <div className="space-y-1">
              <span className="text-[10px] font-mono tracking-widest text-emerald-800 uppercase font-semibold block">
                SIGNED IN AS {currentUser.name.toUpperCase()}
              </span>
              <h2 className="font-syne text-xl text-slate-900 font-bold">
                No Active Stay
              </h2>
              <p className="text-xs text-slate-500 max-w-xs mx-auto leading-normal font-sans-clean">
                Reserve a luxury suite or explore the in-suite guest portal below.
              </p>
            </div>

            <div className="space-y-2 pt-1">
              <Link
                to="/suites"
                className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-[#FFF0CA] font-mono text-xs font-bold uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-2 shadow-xs min-h-[44px] active:scale-[0.98]"
              >
                <span>Explore Suites &amp; Book</span>
                <span className="text-xs">&rarr;</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="bg-white border border-slate-200/90 shadow-xl p-5 sm:p-6 rounded-2xl text-center space-y-4">
            <p className="text-xs text-slate-600 leading-relaxed">
              Sign in with your guest account or book a suite to access your stay portal.
            </p>
            <Link
              to="/suites"
              className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-[#FFF0CA] font-mono text-xs font-bold uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-2 shadow-xs min-h-[44px] active:scale-[0.98]"
            >
              <span>Explore Suites &amp; Book</span>
              <span className="text-xs">&rarr;</span>
            </Link>
          </div>
        )}
      </div>
    </main>
  )
}

