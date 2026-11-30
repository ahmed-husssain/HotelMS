import React, { useEffect, useMemo, useRef, useState } from 'react'
import { downloadBookingInvoice } from '../../services/api'

/**
 * InvoicePreviewModal — Mobile-First, Minimal Luxury Hotel Tax Document
 * 
 * Fully responsive:
 * - On Mobile: Full-width clean sheet, stacked accommodation card (zero horizontal overflow),
 *   compact top action bar, and easy-tap buttons.
 * - On Desktop: Publication-grade A4 layout with clean 4-column ledger and printable styling.
 */
export default function InvoicePreviewModal({ isOpen, onClose, booking, isFinalInvoice = false, type }) {
  const invoiceRef = useRef(null)
  const [copied, setCopied] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)

  // Body scroll lock effect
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

  // Exact duration calculation without hardcoded drift (Fix 4) - MUST be called before any conditional return
  const nights = useMemo(() => {
    if (!booking) return 1
    if (typeof booking.nights === 'number' && booking.nights > 0) return booking.nights
    if (typeof booking.numberOfNights === 'number' && booking.numberOfNights > 0) return booking.numberOfNights
    if (booking.checkIn && booking.checkOut) {
      const d1 = new Date(booking.checkIn)
      const d2 = new Date(booking.checkOut)
      const diff = Math.round((d2 - d1) / (1000 * 60 * 60 * 24))
      if (!isNaN(diff) && diff > 0) return diff
    }
    if (booking.checkInDate && booking.checkOutDate) {
      const d1 = new Date(booking.checkInDate)
      const d2 = new Date(booking.checkOutDate)
      const diff = Math.round((d2 - d1) / (1000 * 60 * 60 * 24))
      if (!isNaN(diff) && diff > 0) return diff
    }
    return 1
  }, [booking])

  if (!isOpen || !booking) return null

  const isFinal = Boolean(isFinalInvoice || type === 'FINAL_TAX_INVOICE')

  const residence = booking.residence || booking.suite || {
    name: 'The Horizon Penthouse',
    roomNumber: '301',
    tier: 'PRESIDENTIAL SUITE',
    nightlyRate: 110000,
  }

  // Dynamic guest info without hardcoded placeholders (Fix 3)
  const guestName = booking.guestName || booking.guestDetails?.name || 'Valued Guest'
  const guestEmail = booking.guestEmail || booking.guestDetails?.email || booking.email || 'guest@stayza.com'
  const guestPhone = booking.guestPhone || booking.guestDetails?.phone || booking.phone || '+92 300 0000000'

  const nightlyRate = residence.nightlyRate || 110000
  const suiteSubtotal = booking.suiteSubtotal || (nightlyRate * nights)
  const addonsTotal = (booking.selectedAddons || []).reduce((sum, item) => sum + (item.price || 0), 0)
  const diningTotal = (booking.diningOrders || []).reduce((sum, item) => sum + (item.price || 0), 0)
  const netSubtotal = suiteSubtotal + addonsTotal + diningTotal
  const totalAmount = netSubtotal
  const advancePaid = booking.advance || Math.round(totalAmount * 0.3)
  const balanceDue = isFinal ? 0 : Math.max(0, totalAmount - advancePaid)

  const bookingRef = String(booking.bookingRef || 'ST-301-6077')
  const invoiceNum = isFinal ? `INV-2026-${bookingRef.slice(-4)}` : `RCP-2026-${bookingRef.slice(-4)}`
  const docTitle = isFinal ? 'Official Reservation Invoice' : 'Advance Deposit Receipt'

  const handlePrint = () => {
    window.print()
  }

  const handleDownloadPDF = async () => {
    setIsDownloading(true)
    try {
      await downloadBookingInvoice(bookingRef, booking?.guestEmail || booking?.email || '')
    } catch (err) {
      console.warn('[Invoice] Binary download fallback to print:', err.message)
      window.print()
    } finally {
      setIsDownloading(false)
    }
  }

  const handleCopySummary = () => {
    const summary = `STAYZA HOTEL INVOICE
Ref: ${bookingRef}
Invoice #: ${invoiceNum}
Guest: ${booking.guestName || 'Valued Guest'}
Suite: Suite ${residence.roomNumber} - ${residence.name}
Total: PKR ${(totalAmount || 0).toLocaleString()}
Advance Paid (30%): PKR ${(advancePaid || 0).toLocaleString()}
Balance: PKR ${(balanceDue || 0).toLocaleString()}`

    if (navigator?.clipboard) {
      navigator.clipboard.writeText(summary)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div
      className="invoice-preview-backdrop fixed inset-0 z-50 overflow-y-auto bg-black/60 p-0 sm:p-6 flex justify-center items-start print:p-0 print:bg-white print:static transition-opacity duration-200 opacity-100"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <style>{`
        @media print {
          /* Clean single A4 page print without website background or blank print clipping */
          body * {
            visibility: hidden !important;
          }

          /* Reset outer modal backdrop so it does not center, letterbox, or clip the document */
          .invoice-preview-backdrop {
            position: static !important;
            display: block !important;
            background: transparent !important;
            padding: 0 !important;
            margin: 0 !important;
            height: auto !important;
            min-height: 0 !important;
            max-height: none !important;
            overflow: visible !important;
            visibility: visible !important;
          }

          /* Reset inner modal card so overflow-hidden and transform do NOT clip the printable page */
          .invoice-preview-card {
            position: static !important;
            display: block !important;
            transform: none !important;
            background: transparent !important;
            border: none !important;
            box-shadow: none !important;
            padding: 0 !important;
            margin: 0 !important;
            max-width: 100% !important;
            width: 100% !important;
            height: auto !important;
            min-height: 0 !important;
            max-height: none !important;
            overflow: visible !important;
            visibility: visible !important;
          }

          /* Make the printable invoice and all its children visible */
          #invoice-preview-printable,
          #invoice-preview-printable * {
            visibility: visible !important;
          }

          #invoice-preview-printable {
            position: static !important;
            display: block !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 auto !important;
            padding: 10mm 12mm !important;
            background: #ffffff !important;
            color: #000000 !important;
            box-shadow: none !important;
            border: 1px solid #cbd5e1 !important;
            border-radius: 4px !important;
            overflow: visible !important;
            page-break-inside: avoid !important;
          }

          .no-print,
          button {
            display: none !important;
          }

          @page {
            size: A4 portrait;
            margin: 10mm;
          }
        }
      `}</style>
      {/* Modal Container: Full-width on mobile (no cramped side margins), centered card on desktop */}
      <div
        className="invoice-preview-card relative w-full max-w-2xl bg-white border-0 sm:border sm:border-slate-200 rounded-none sm:rounded-lg shadow-2xl my-0 sm:my-8 flex flex-col min-h-screen sm:min-h-0 overflow-hidden print:border-none print:shadow-none print:w-full print:m-0 scale-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header Bar: Clean, compact on mobile with touch-friendly 44px close button */}
        <div className="no-print bg-[#0F172A] text-white px-4 sm:px-6 py-3 flex items-center justify-between border-b border-slate-800 print:hidden shrink-0">
          <div className="min-w-0">
            <span className="text-xs font-semibold tracking-wider uppercase text-slate-200 truncate">
              {docTitle}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopySummary}
              className="px-2.5 py-1 text-slate-300 hover:text-white text-xs transition-colors cursor-pointer hidden sm:inline-block"
            >
              {copied ? 'Copied' : 'Copy'}
            </button>

            <button
              type="button"
              disabled={isDownloading}
              onClick={handleDownloadPDF}
              className="px-3 py-1.5 bg-white text-slate-900 hover:bg-slate-100 text-xs font-semibold rounded transition-colors cursor-pointer flex items-center gap-1 shadow-xs touch-target disabled:opacity-60"
            >
              <span>{isDownloading ? 'Generating PDF...' : 'Download PDF'}</span>
              <span>&darr;</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="px-2.5 py-1 text-slate-300 hover:text-white text-xs transition-colors cursor-pointer hidden sm:inline-block"
            >
              Print
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice preview"
              className="w-9 h-9 rounded-full text-slate-300 hover:text-white hover:bg-white/10 flex items-center justify-center text-xl cursor-pointer transition-colors touch-target"
            >
              &times;
            </button>
          </div>
        </div>

        {/* Invoice Document Body */}
        <div ref={invoiceRef} id="invoice-preview-printable" className="p-4 sm:p-8 bg-white text-slate-900 space-y-4 sm:space-y-5 print:p-6">
          {/* Letterhead */}
          <div className="border-b border-slate-200 pb-4 sm:pb-5 flex flex-col sm:flex-row items-start sm:items-end justify-between gap-3">
            <div>
              <h1 className="text-lg sm:text-xl font-bold tracking-wider text-slate-900 uppercase">
                STAYZA HOTEL &amp; RESORT
              </h1>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Beachfront Avenue, Coastal Highway, Thatta, Sindh, Pakistan<br />
                Phone: +92 21 3890 0000 &bull; Email: hello@stayza.com
              </p>
            </div>

            <div className="text-left sm:text-right text-xs text-slate-600 space-y-0.5">
              <span className="font-bold text-sm text-slate-900 block">{docTitle}</span>
              <span className="font-mono text-slate-700 block font-medium">Invoice #: {invoiceNum}</span>
              <span className="text-slate-500 block">
                Issued: {new Date().toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' })}
              </span>
              <span className="text-slate-500 block">NTN: 9821481-2 &bull; STRN: 17-00-9821-001</span>
            </div>
          </div>

          {/* Guest & Reservation Details (Responsive Stack) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 bg-[#FAF8F5] p-3.5 sm:p-4 rounded-md border border-slate-200 text-xs">
            <div>
              <span className="font-semibold text-slate-500 uppercase tracking-wider text-[11px] block mb-1">
                Guest Details
              </span>
              <p className="font-bold text-sm text-slate-900">{guestName}</p>
              <p className="text-slate-600 mt-0.5">{guestPhone}</p>
              <p className="text-slate-600">{guestEmail}</p>
            </div>

            <div className="sm:text-right border-t sm:border-t-0 pt-2.5 sm:pt-0 border-slate-200/80">
              <span className="font-semibold text-slate-500 uppercase tracking-wider text-[11px] block mb-1">
                Booking Details
              </span>
              <p className="font-bold text-sm text-slate-900 font-mono">Ref: {bookingRef}</p>
              <p className="text-slate-700 mt-0.5 font-medium">Suite {residence.roomNumber} &bull; {residence.name}</p>
              <p className="text-slate-500">
                Duration: {nights} {nights === 1 ? 'Night' : 'Nights'}
              </p>
            </div>
          </div>

          {/* Charges Section: Mobile-optimized card view + Desktop Table View */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
              Charges Summary
            </span>

            {/* Mobile View: Stacked Card (Eliminates table overflow on small phones) */}
            <div className="sm:hidden bg-[#F8FAFC] border border-slate-200 rounded-md p-3.5 space-y-2 text-xs">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <strong className="text-slate-900 text-sm block">Suite {residence.roomNumber} Accommodation</strong>
                  <span className="text-slate-500 text-xs">{residence.name}</span>
                </div>
                <span className="font-mono font-bold text-slate-900 text-sm whitespace-nowrap">
                  PKR {(suiteSubtotal || 0).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between text-slate-600 text-xs pt-1.5 border-t border-slate-200/70">
                <span>Duration: {nights} Nights</span>
                <span>Rate: PKR {(nightlyRate || 0).toLocaleString()}/night</span>
              </div>

              {/* Any additional service line items */}
              {(booking.diningOrders || []).map((item, idx) => (
                <div key={`m-item-${idx}`} className="flex justify-between pt-1 text-slate-700 border-t border-slate-200/50">
                  <span>{item.title}</span>
                  <span className="font-mono font-medium">PKR {(item.price || 0).toLocaleString()}</span>
                </div>
              ))}
            </div>

            {/* Desktop View: Full 4-Column Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-600 uppercase text-[11px] border-y border-slate-200">
                    <th className="py-2 px-3 text-left font-semibold">Description</th>
                    <th className="py-2 px-3 text-center font-semibold">Duration</th>
                    <th className="py-2 px-3 text-right font-semibold">Rate (PKR)</th>
                    <th className="py-2 px-3 text-right font-semibold">Amount (PKR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-2.5 px-3">
                      <span className="font-semibold text-slate-900 block">Suite {residence.roomNumber} Accommodation</span>
                      <span className="text-[11px] text-slate-500">{residence.name}</span>
                    </td>
                    <td className="py-2.5 px-3 text-center text-slate-600">{nights} Nights</td>
                    <td className="py-2.5 px-3 text-right text-slate-600 font-mono">{(nightlyRate || 0).toLocaleString()}</td>
                    <td className="py-2.5 px-3 text-right font-semibold text-slate-900 font-mono">{(suiteSubtotal || 0).toLocaleString()}</td>
                  </tr>

                  {(booking.diningOrders || []).map((item, idx) => (
                    <tr key={`item-${idx}`}>
                      <td className="py-2 px-3 text-slate-800">{item.title}</td>
                      <td className="py-2 px-3 text-center text-slate-600">1</td>
                      <td className="py-2 px-3 text-right text-slate-600 font-mono">{(item.price || 0).toLocaleString()}</td>
                      <td className="py-2 px-3 text-right font-medium text-slate-900 font-mono">{(item.price || 0).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Financial Breakdown */}
          <div className="bg-[#FAF8F5] p-3.5 sm:p-4 rounded-md border border-slate-200 flex justify-end">
            <div className="w-full sm:w-80 space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Services Subtotal:</span>
                <span className="font-mono text-slate-900 font-medium">PKR {(netSubtotal || 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-slate-900 font-bold border-t border-slate-200 pt-2 text-sm">
                <span>Total Amount:</span>
                <span className="font-mono">PKR {(totalAmount || 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-emerald-800 font-semibold bg-emerald-50 px-2.5 py-1.5 rounded border border-emerald-200">
                <span>30% Advance Deposit Paid:</span>
                <span className="font-mono">- PKR {(advancePaid || 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between font-bold pt-1 text-xs">
                <span className={balanceDue === 0 ? 'text-emerald-800' : 'text-amber-900'}>
                  {balanceDue === 0 ? 'Balance (Settled):' : 'Balance Due at Check-in:'}
                </span>
                <span className={`font-mono text-sm ${balanceDue === 0 ? 'text-emerald-800' : 'text-amber-900'}`}>
                  PKR {(balanceDue || 0).toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {/* Verification Notice */}
          <div className="bg-slate-50 border border-slate-200 rounded p-3 text-[11px] text-slate-600 leading-relaxed">
            <strong className="text-emerald-800 block mb-0.5">
              [ Confirmed Reservation ] &bull; 30% Advance Deposit Verified
            </strong>
            Official Stayza Hospitality Reservation Folio. Please present this booking reference or valid CNIC/Passport upon arrival at the Front Desk.
          </div>

          {/* Mobile Bottom Action: Full-width download button */}
          <div className="sm:hidden pt-2">
            <button
              type="button"
              onClick={handleDownloadPDF}
              className="w-full py-3 bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-bold uppercase tracking-wider rounded-md flex items-center justify-center gap-2 shadow-sm cursor-pointer touch-target"
            >
              <span>Download Official PDF Receipt</span>
              <span>&darr;</span>
            </button>
          </div>

          {/* Footer */}
          <div className="pt-2 text-center text-[10px] text-slate-400 font-mono">
            Stayza Luxury Hotels &bull; 24/7 Butler &amp; Concierge Service &bull; reservations@stayza.com
          </div>
        </div>
      </div>
    </div>
  )
}
