import React, { useEffect, useState } from 'react'
import { downloadBookingInvoice, sendStaffBookingReceipt } from '../../services/api'

export default function CheckoutInvoiceModal({
  isOpen,
  onClose,
  selectedRoom,
  onConfirmCheckout,
}) {
  const [paymentMethod, setPaymentMethod] = useState('CASH')
  const [isProcessing, setIsProcessing] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)
  const [isSendingEmail, setIsSendingEmail] = useState(false)
  const [emailStatus, setEmailStatus] = useState(null)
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

  const handlePrint = () => {
    window.print()
  }

  const handleDownloadPDF = async () => {
    const bookingRef = selectedRoom?.bookingRef || (selectedRoom?.roomNumber ? `ST-${selectedRoom.roomNumber.replace(/\D/g, '')}-9041` : '')
    if (!bookingRef) {
      window.print()
      return
    }
    setIsDownloading(true)
    try {
      await downloadBookingInvoice(bookingRef)
    } catch (err) {
      console.warn('[CheckoutInvoiceModal] PDF download fallback to print:', err.message)
      window.print()
    } finally {
      setIsDownloading(false)
    }
  }

  const handleSendEmail = async () => {
    const bookingRef = selectedRoom?.bookingRef || (selectedRoom?.roomNumber ? `TH-${selectedRoom.roomNumber.replace(/\D/g, '')}-9041` : '')
    if (!bookingRef) return
    setIsSendingEmail(true)
    setEmailStatus(null)
    try {
      const res = await sendStaffBookingReceipt(
        bookingRef,
        selectedRoom?.guestEmail || selectedRoom?.email,
        'checkout'
      )
      setEmailStatus({ success: true, message: res.message || 'Official receipt emailed to guest ✓' })
      setTimeout(() => setEmailStatus(null), 5000)
    } catch (err) {
      setEmailStatus({ success: false, message: err.message || 'Failed to send email' })
    } finally {
      setIsSendingEmail(false)
    }
  }

  const roomSubtotal = (selectedRoom.nightlyRate || 0) * (selectedRoom.nights || 1)
  const billableIncidentals = (selectedRoom.incidentals || []).filter(
    (i) => !i.status || i.status === 'DELIVERED'
  )
  const incidentalsTotal = billableIncidentals.reduce((s, i) => s + (i.amount || i.price || 0), 0)
  const subtotal = roomSubtotal + incidentalsTotal
  const grandTotal = subtotal
  const paidAdvance = selectedRoom.advancePaid || 0
  const balanceDue = Math.max(0, grandTotal - paidAdvance)

  const handleCompleteSettlement = () => {
    setIsProcessing(true)
    setTimeout(() => {
      setIsProcessing(false)
      onConfirmCheckout(selectedRoom.roomNumber, {
        paymentMethod: balanceDue > 0 ? paymentMethod : null,
        amountPaid: balanceDue,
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
      className={`checkout-invoice-backdrop fixed inset-0 z-50 bg-slate-950/75 flex items-end sm:items-center justify-center p-0 sm:p-4 transition-opacity duration-150 ease-out cursor-pointer ${
        isVisible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <style>{`
        @media print {
          /* Clean single A4 page print without website background or scroll clipping */
          body * {
            visibility: hidden !important;
          }

          /* Reset outer modal backdrop so it does not center, letterbox, or clip the document */
          .checkout-invoice-backdrop {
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

          /* Reset inner modal card so transform and max-height do NOT clip the printable page */
          .checkout-invoice-card {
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
            max-height: none !important;
            overflow: visible !important;
            visibility: visible !important;
          }

          /* Make the printable receipt and all its contents visible */
          #checkout-receipt-printable,
          #checkout-receipt-printable * {
            visibility: visible !important;
          }

          #checkout-receipt-printable {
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
      <div
        data-lenis-prevent="true"
        onClick={(e) => e.stopPropagation()}
        className={`checkout-invoice-card bg-[#FAF8F5] border-t sm:border border-slate-300 rounded-t-2xl sm:rounded-[3px] shadow-xl max-w-xl w-full p-5 sm:p-7 space-y-4 sm:space-y-5 transition-[opacity,transform] duration-150 ease-out max-h-[92vh] overflow-y-auto overscroll-contain scrollbar-none cursor-default ${
          isVisible ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
        }`}
      >
        {/* Mobile Sheet Grab Handle */}
        <div className="sm:hidden flex justify-center -mt-1 mb-2 no-print">
          <div className="w-10 h-1 bg-slate-300 rounded-full" />
        </div>

        {/* Printable Receipt Container (Issue 12) */}
        <div id="checkout-receipt-printable" className="space-y-4 bg-white sm:bg-[#FAF8F5] p-3 sm:p-5 rounded-[3px] border border-slate-200/90 print:border-slate-300 print:bg-white print:p-6 print:space-y-5">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div>
              <span className="text-[10px] font-mono tracking-widest text-emerald-900 font-extrabold uppercase block">
                FINAL BILL &amp; RECEIPT &bull; STAYZA RESORTS
              </span>
              <h3 className="font-serif-grand text-2xl text-slate-900 mt-0.5 font-bold">
                Settlement &amp; Check-Out
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close checkout invoice modal"
              className="no-print w-8 h-8 rounded-full hover:bg-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-900 text-lg cursor-pointer font-bold transition-colors"
            >
              &times;
            </button>
          </div>

          {/* Invoice Header Details */}
          <div className="grid grid-cols-2 gap-4 text-xs font-mono p-4 bg-white border border-slate-200/80 rounded-[2px] print:border-slate-300">
            <div>
              <span className="text-slate-400 uppercase text-[9px] block">Guest Details:</span>
              <strong className="text-slate-900 text-sm block">{selectedRoom.guest || 'In-House Guest'}</strong>
              <div className="text-[11px] text-slate-500 mt-0.5">{selectedRoom.phone || 'Phone verified'}</div>
            </div>
            <div className="text-right">
              <span className="text-slate-400 uppercase text-[9px] block">Invoice / Bill:</span>
              <strong className="text-slate-900 text-sm block">{selectedRoom.folioNumber || `INV-${selectedRoom.roomNumber?.replace(/\D/g, '')}-9041`}</strong>
              <div className="text-[11px] text-slate-500 mt-0.5">Suite {selectedRoom.roomNumber} &bull; All-Inclusive</div>
            </div>
          </div>

          {/* Itemized Line Items */}
          <div className="space-y-2 text-xs font-mono">
            <div className="flex justify-between py-1.5 border-b border-slate-100 print:border-slate-200">
              <span>Accommodation ({selectedRoom.nights || 1} Nights &times; PKR {selectedRoom.nightlyRate?.toLocaleString()})</span>
              <span className="font-bold text-slate-900">PKR {roomSubtotal.toLocaleString()}</span>
            </div>

            {billableIncidentals.map((inc) => (
              <div key={inc.id || inc.item} className="flex justify-between py-1.5 border-b border-slate-100 print:border-slate-200 text-slate-700">
                <span>{inc.item || inc.title}</span>
                <span className="font-semibold">+ PKR {(inc.amount || inc.price || 0).toLocaleString()}</span>
              </div>
            ))}

            <div className="flex justify-between py-2 text-sm font-bold text-slate-900 border-t border-slate-200 mt-2">
              <span>Total Stay Amount:</span>
              <span>PKR {grandTotal.toLocaleString()}</span>
            </div>

            <div className="flex justify-between py-1.5 text-emerald-900 font-bold">
              <span>Less: Advance / Check-In Paid:</span>
              <span>- PKR {paidAdvance.toLocaleString()}</span>
            </div>

            <div className="flex justify-between py-2.5 text-base font-extrabold text-amber-950 bg-amber-50 px-3.5 rounded-[2px] border border-amber-200 print:bg-slate-100 print:border-slate-300 print:text-black">
              <span>Balance Due at Front Desk:</span>
              <span>PKR {balanceDue.toLocaleString()}</span>
            </div>

            {/* Official Invoice Footer on Print */}
            <div className="hidden print:block pt-4 border-t border-slate-200 text-[10px] text-slate-500 text-center">
              Official Invoice &amp; Settlement Voucher &bull; Stayza Hospitality &bull; NTN: 894102-4
            </div>
          </div>
        </div>

        {/* Payment Method Selector if Balance is Due (Flaw 2: The Unpaid Incidentals Checkout Leak) */}
        {balanceDue > 0 ? (
          <div className="no-print p-4 bg-slate-50 border border-slate-200/90 rounded-[2px] space-y-3">
            <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-slate-700 block">
              Required: Select Settlement Mode for PKR {balanceDue.toLocaleString()}
            </span>
            <div className="grid grid-cols-2 gap-3 text-xs font-mono">
              <button
                type="button"
                onClick={() => setPaymentMethod('CASH')}
                className={`p-3 text-left border rounded-[2px] transition-colors cursor-pointer ${
                  paymentMethod === 'CASH'
                    ? 'border-emerald-700 bg-emerald-50 text-emerald-950 font-bold'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="block text-sm font-bold">Cash Drawer</span>
                <span className="text-[10px] text-slate-500 font-normal">Physical currency into drawer</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('CARD_POS')}
                className={`p-3 text-left border rounded-[2px] transition-colors cursor-pointer ${
                  paymentMethod === 'CARD_POS'
                    ? 'border-emerald-700 bg-emerald-50 text-emerald-950 font-bold'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="block text-sm font-bold">Card POS Slip</span>
                <span className="text-[10px] text-slate-500 font-normal">Bank Card Machine (POS Authorization)</span>
              </button>
            </div>
            <p className="text-[11px] font-mono text-slate-500">
              * Payment is recorded into today's front desk shift summary before room is released to housekeeping.
            </p>
          </div>
        ) : (
          <div className="no-print p-3 bg-emerald-50 border border-emerald-200 rounded-[2px] text-xs font-mono text-emerald-900">
            Bill is fully paid. No remaining balance due at front desk.
          </div>
        )}

        {/* Action Controls */}
        <div className="no-print space-y-2 pt-3 border-t border-slate-200">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isDownloading}
                onClick={handleDownloadPDF}
                className="px-3.5 py-2 bg-slate-900 hover:bg-slate-950 text-white text-xs font-mono uppercase font-bold rounded-[2px] transition-colors cursor-pointer disabled:opacity-60 flex items-center gap-1.5 shadow-2xs"
              >
                <span>{isDownloading ? 'Generating...' : 'Download PDF'}</span>
                <span>&darr;</span>
              </button>
              <button
                type="button"
                onClick={handlePrint}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-mono uppercase font-bold rounded-[2px] transition-colors cursor-pointer"
              >
                Print Receipt
              </button>
              <button
                type="button"
                disabled={isSendingEmail}
                onClick={handleSendEmail}
                className={`px-3.5 py-2 text-xs font-mono uppercase font-bold rounded-[2px] transition-colors cursor-pointer disabled:opacity-60 flex items-center gap-1.5 ${
                  emailStatus?.success
                    ? 'bg-emerald-100 text-emerald-950 border border-emerald-300'
                    : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200'
                }`}
                title="Email official PDF receipt directly to guest"
              >
                <span>✉</span>
                <span>
                  {isSendingEmail
                    ? 'Sending Email...'
                    : emailStatus?.success
                    ? 'Email Sent ✓'
                    : 'Email to Guest'}
                </span>
              </button>
            </div>

            <button
              type="button"
              disabled={isProcessing}
              onClick={handleCompleteSettlement}
              className="px-5 py-2.5 bg-[#0E1201] hover:bg-slate-900 text-[#FFF0CA] text-xs font-mono uppercase font-bold tracking-wider rounded-[2px] transition-colors cursor-pointer shadow-md"
            >
              {isProcessing
                ? 'Settling & Releasing Room...'
                : balanceDue > 0
                ? `Collect PKR ${balanceDue.toLocaleString()} & Check-Out →`
                : 'Complete Check-Out & Release Room →'}
            </button>
          </div>

          {emailStatus && (
            <div
              className={`p-2.5 rounded-[2px] text-xs font-mono flex items-center justify-between border ${
                emailStatus?.success
                  ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                  : 'bg-red-50 text-red-900 border-red-200'
              }`}
            >
              <span>{emailStatus.message}</span>
              <button
                type="button"
                onClick={() => setEmailStatus(null)}
                className="text-slate-400 hover:text-slate-700 ml-2 font-bold cursor-pointer"
              >
                &times;
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
