import React, { useState } from 'react'
import { Link } from 'react-router-dom'

export default function GuestInfoForm({
  guestDossier,
  setGuestDossier,
  currentUser,
  errors = {},
  touched = {},
  setTouched = () => {},
}) {
  const [showPassword, setShowPassword] = useState(false)

  // Format CNIC as XXXXX-XXXXXXX-X (digits only, max 13 digits)
  const handleCNICChange = (e) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 13)
    let formatted = raw
    if (raw.length > 5 && raw.length <= 12) {
      formatted = `${raw.slice(0, 5)}-${raw.slice(5)}`
    } else if (raw.length > 12) {
      formatted = `${raw.slice(0, 5)}-${raw.slice(5, 12)}-${raw.slice(12, 13)}`
    }
    setGuestDossier((prev) => ({ ...prev, identificationNumber: formatted }))
  }

  // Phone: Digits and optional leading + only (strict max 15 digits)
  const handlePhoneChange = (e) => {
    let raw = e.target.value.replace(/[^\d+]/g, '').slice(0, 15)
    if (raw.includes('+')) {
      raw = '+' + raw.replace(/\+/g, '')
    }
    setGuestDossier((prev) => ({ ...prev, phone: raw }))
  }

  // Name: Letters, spaces, apostrophes, and hyphens only
  const handleNameChange = (e) => {
    const clean = e.target.value.replace(/[^a-zA-Z\s'-]/g, '').slice(0, 60)
    setGuestDossier((prev) => ({ ...prev, fullName: clean }))
  }

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }))
  }

  const cnicDigits = (guestDossier.identificationNumber || '').replace(/\D/g, '')
  const cnicCount = cnicDigits.length
  const isCnicComplete = cnicCount === 13

  return (
    <section className="bg-white border border-slate-200/90 rounded-xl p-5 sm:p-7 shadow-xs space-y-6">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
        <div className="flex items-center gap-2.5">
          <span className="w-6 h-6 rounded-full bg-[#0F172A] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
            2
          </span>
          <h2 className="font-syne font-bold text-base sm:text-lg text-slate-900 tracking-tight">
            Guest Information
          </h2>
        </div>

        {currentUser ? (
          <span className="text-[11px] font-mono text-slate-700 bg-slate-100 border border-slate-200 px-2.5 py-0.5 rounded-full font-semibold flex items-center">
            Verified &bull; {currentUser.name}
          </span>
        ) : (
          <Link
            to="/login?redirect=/reserve"
            className="text-[11px] font-mono text-slate-500 hover:text-slate-900 underline transition-colors"
          >
            Sign in to auto-fill &rarr;
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
        {/* 1. Full Legal Name */}
        <div>
          <label className="text-[11px] font-mono text-slate-500 uppercase tracking-wider font-semibold block mb-1.5">
            Full Legal Name <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            required
            maxLength={100}
            value={guestDossier.fullName}
            onChange={handleNameChange}
            onBlur={() => handleBlur('fullName')}
            placeholder="e.g. Ahmed Khan"
            className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-lg text-xs sm:text-sm font-medium text-slate-900 focus:bg-white focus:outline-none transition-all placeholder:text-slate-400 touch-target ${
              touched.fullName && errors.fullName
                ? 'border-rose-500 ring-1 ring-rose-500 bg-rose-50/20'
                : 'border-slate-200 focus:border-slate-900 focus:ring-1 focus:ring-slate-900'
            }`}
          />
          <p className="text-[11px] font-mono text-rose-600 mt-1 min-h-[16px] leading-4 flex items-center gap-1">
            {touched.fullName && errors.fullName ? (
              <>
                <span>&bull;</span> {errors.fullName}
              </>
            ) : null}
          </p>
        </div>

        {/* 2. CNIC / National ID */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-[11px] font-mono text-slate-500 uppercase tracking-wider font-semibold block">
              CNIC / National ID <span className="text-rose-500">*</span>
            </label>
            <span
              className={`text-[10px] font-mono font-bold transition-all ${
                isCnicComplete
                  ? 'text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded shadow-2xs'
                  : cnicCount > 0
                  ? 'text-amber-800 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded'
                  : 'text-slate-400'
              }`}
            >
              {isCnicComplete ? '13/13 Complete ✓' : `${cnicCount}/13 Digits`}
            </span>
          </div>
          <input
            type="text"
            required
            inputMode="numeric"
            maxLength={15}
            value={guestDossier.identificationNumber}
            onChange={handleCNICChange}
            onBlur={() => handleBlur('identificationNumber')}
            placeholder="42101-1234567-1"
            className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-lg text-xs sm:text-sm font-mono text-slate-900 focus:bg-white focus:outline-none transition-all placeholder:text-slate-400 touch-target ${
              touched.identificationNumber && errors.identificationNumber
                ? 'border-rose-500 ring-1 ring-rose-500 bg-rose-50/20'
                : isCnicComplete
                ? 'border-emerald-500/80 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600'
                : 'border-slate-200 focus:border-slate-900 focus:ring-1 focus:ring-slate-900'
            }`}
          />
          <p className="text-[11px] font-mono text-rose-600 mt-1 min-h-[16px] leading-4 flex items-center gap-1">
            {touched.identificationNumber && errors.identificationNumber ? (
              <>
                <span>&bull;</span> {errors.identificationNumber}
              </>
            ) : null}
          </p>
        </div>

        {/* 3. Email */}
        <div>
          <label className="text-[11px] font-mono text-slate-500 uppercase tracking-wider font-semibold block mb-1.5">
            Email Address (For PDF Invoices) <span className="text-rose-500">*</span>
          </label>
          <input
            type="email"
            required
            maxLength={120}
            value={guestDossier.email}
            onChange={(e) => setGuestDossier((prev) => ({ ...prev, email: e.target.value }))}
            onBlur={() => handleBlur('email')}
            placeholder="name@example.com"
            className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-lg text-xs sm:text-sm font-medium text-slate-900 focus:bg-white focus:outline-none transition-all placeholder:text-slate-400 touch-target ${
              touched.email && errors.email
                ? 'border-rose-500 ring-1 ring-rose-500 bg-rose-50/20'
                : 'border-slate-200 focus:border-slate-900 focus:ring-1 focus:ring-slate-900'
            }`}
          />
          <p className="text-[11px] font-mono text-rose-600 mt-1 min-h-[16px] leading-4 flex items-center gap-1">
            {touched.email && errors.email ? (
              <>
                <span>&bull;</span> {errors.email}
              </>
            ) : null}
          </p>
        </div>

        {/* 4. Phone Number */}
        <div>
          <label className="text-[11px] font-mono text-slate-500 uppercase tracking-wider font-semibold block mb-1.5">
            Mobile Number (Max 15 Digits) <span className="text-rose-500">*</span>
          </label>
          <input
            type="tel"
            required
            maxLength={15}
            value={guestDossier.phone}
            onChange={handlePhoneChange}
            onBlur={() => handleBlur('phone')}
            placeholder="+92 300 1234567"
            className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-lg text-xs sm:text-sm font-medium text-slate-900 focus:bg-white focus:outline-none transition-all placeholder:text-slate-400 touch-target ${
              touched.phone && errors.phone
                ? 'border-rose-500 ring-1 ring-rose-500 bg-rose-50/20'
                : 'border-slate-200 focus:border-slate-900 focus:ring-1 focus:ring-slate-900'
            }`}
          />
          <p className="text-[11px] font-mono text-rose-600 mt-1 min-h-[16px] leading-4 flex items-center gap-1">
            {touched.phone && errors.phone ? (
              <>
                <span>&bull;</span> {errors.phone}
              </>
            ) : null}
          </p>
        </div>

        {/* 5. Account Password & Access (Always rendered for consistency across all suites) */}
        {currentUser ? (
          <div className="sm:col-span-2 p-3.5 bg-emerald-50/60 border border-emerald-200/80 rounded-lg space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-mono text-emerald-950 uppercase tracking-wider font-semibold block">
                Account &amp; Digital Room Key Access
              </label>
              <span className="text-[10px] font-mono text-emerald-800 bg-emerald-100/70 border border-emerald-300 px-2 py-0.5 rounded font-bold">
                Active Session ✓
              </span>
            </div>
            <div className="flex items-center justify-between p-3 bg-white border border-emerald-100 rounded-md">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs shrink-0">
                  ✓
                </div>
                <div className="truncate min-w-0">
                  <div className="text-xs font-semibold text-slate-900 font-mono truncate">
                    {currentUser.email}
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono">
                    Logged in as {currentUser.name} &bull; Password securely linked
                  </div>
                </div>
              </div>
              <span className="text-[10px] font-mono text-slate-400 shrink-0 ml-2">
                In-Suite Key Linked
              </span>
            </div>
          </div>
        ) : (
          <div className="sm:col-span-2 p-3.5 bg-slate-50 border border-slate-200/80 rounded-lg space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-mono text-slate-700 uppercase tracking-wider font-semibold block">
                Create Account Password <span className="text-rose-500">*</span>
              </label>
              <span className="text-[10px] font-mono text-slate-600 bg-slate-200/70 px-2 py-0.5 rounded font-medium">
                For /login &amp; Digital Key
              </span>
            </div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                minLength={6}
                maxLength={100}
                required
                value={guestDossier.password || ''}
                onChange={(e) => setGuestDossier((prev) => ({ ...prev, password: e.target.value }))}
                onBlur={() => handleBlur('password')}
                placeholder="Min. 6 characters (e.g. Stayza@2026)"
                className={`w-full px-3.5 py-2.5 pr-10 bg-white border rounded-lg text-xs sm:text-sm font-medium text-slate-900 focus:outline-none transition-all placeholder:text-slate-400 touch-target ${
                  touched.password && errors.password
                    ? 'border-rose-500 ring-1 ring-rose-500 bg-rose-50/20'
                    : 'border-slate-200 focus:border-slate-900 focus:ring-1 focus:ring-slate-900'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-800 p-1 cursor-pointer"
                aria-label="Toggle password visibility"
              >
                {showPassword ? (
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
            {touched.password && errors.password ? (
              <p className="text-[11px] font-mono text-rose-600 mt-1 flex items-center gap-1">
                <span>&bull;</span> {errors.password}
              </p>
            ) : (
              <p className="text-[10px] font-mono text-slate-500 pt-0.5">
                &bull; Use this password and your email to sign in at /login anytime to access your digital room key, view invoices, and request services.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Special Requests */}
      <div>
        <label className="text-[11px] font-mono text-slate-500 uppercase tracking-wider font-semibold block mb-1.5">
          Special Requests &amp; Arrival Time (Optional)
        </label>
        <textarea
          rows={2}
          maxLength={500}
          value={guestDossier.specialRequests}
          onChange={(e) => setGuestDossier((prev) => ({ ...prev, specialRequests: e.target.value }))}
          placeholder="e.g. Quiet upper floor, feather pillows, estimated arrival time 15:00"
          className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs sm:text-sm text-slate-900 focus:bg-white focus:border-slate-900 focus:ring-1 focus:ring-slate-900 focus:outline-none transition-all placeholder:text-slate-400 resize-none"
        />
      </div>
    </section>
  )
}
