const PDFDocument = require('pdfkit')

/**
 * Stayza HMS — Enterprise Server-Side PDF Tax Document Generator
 * 
 * Generates official, publication-grade hotel tax invoices and advance deposit receipts
 * matching the Stayza architectural aesthetic, typography, and palette.
 */

// Draw Official Stayza Architectural Vector Emblem (Cantilevered Pavilion & Horizon)
function drawStayzaLogo(doc, x, y, scale = 0.44) {
  doc.save()
  doc.translate(x, y)
  doc.scale(scale)

  // Cantilevered Overhang Roof
  doc.moveTo(12, 34).lineTo(50, 20).lineTo(88, 34)
    .lineWidth(2.6).strokeColor('#0F172A').stroke()

  // Monolithic Vertical Pylons
  doc.moveTo(26, 36).lineTo(26, 78).lineWidth(2.2).strokeColor('#0F172A').stroke()
  doc.moveTo(74, 36).lineTo(74, 78).lineWidth(2.2).strokeColor('#0F172A').stroke()

  // Inner Sanctuary Portal Arch
  doc.moveTo(38, 78).lineTo(38, 52)
    .bezierCurveTo(38, 45.4, 43.4, 40, 50, 40)
    .bezierCurveTo(56.6, 40, 62, 45.4, 62, 52)
    .lineTo(62, 78)
    .lineWidth(1.8).strokeColor('#475569').stroke()

  // Structural Travertine Lintel Base
  doc.moveTo(16, 78).lineTo(84, 78).lineWidth(3.0).strokeColor('#0F172A').stroke()

  // Coastal Horizon Line
  doc.moveTo(22, 65).lineTo(78, 65).lineWidth(1.0).strokeColor('#94A3B8').stroke()

  doc.restore()
}

function buildPDFDocument(booking, payments = []) {
  const doc = new PDFDocument({
    size: 'A4',
    margin: 40,
    info: {
      Title: `Stayza Invoice - ${booking.bookingReference}`,
      Author: 'Stayza Hotel & Resort',
      Subject: 'Official Hotel Tax Invoice & Reservation Receipt',
    },
  })

  const primaryColor = '#0F172A'
  const mutedColor = '#64748B'
  const lightMuted = '#94A3B8'
  const warmBg = '#FAF8F5'
  const borderColor = '#E2E8F0'
  const emeraldBg = '#ECFDF5'
  const emeraldBorder = '#A7F3D0'
  const emeraldText = '#065F46'
  const amberBg = '#FFFBEB'
  const amberBorder = '#FDE68A'
  const amberText = '#92400E'

  // Determine document title based on booking status
  const isFullySettled = booking.status === 'CHECKED_OUT' || booking.pricingSnapshot?.balanceDue === 0
  const docTitle = isFullySettled ? 'OFFICIAL TAX INVOICE' : 'ADVANCE DEPOSIT RECEIPT'

  // Resolve receipt / reference numbers
  const advancePayment = payments.find((p) => p.transactionType === 'ADVANCE_30') || payments[0]
  const receiptNumber = advancePayment?.receiptNumber || `RCP-2026-${booking.bookingReference.slice(-4)}`
  const invoiceNumber = `INV-2026-${booking.bookingReference.slice(-4)}`

  // 1. Header (Brand Vector Emblem & Official Letterhead)
  drawStayzaLogo(doc, 40, 36, 0.44)

  doc.fontSize(16).font('Helvetica-Bold').fillColor(primaryColor)
    .text('STAYZA', 86, 38, { characterSpacing: 2 })
  doc.fontSize(7.5).font('Helvetica-Bold').fillColor(mutedColor)
    .text('HOTEL & RESORT • SINDH, PAKISTAN', 86, 54, { characterSpacing: 1 })
  doc.fontSize(7.5).font('Helvetica').fillColor(lightMuted)
    .text('Beachfront Avenue, Coastal Highway, Thatta • Phone: +92 21 3890 0000', 86, 65)

  // Top Right Metadata
  doc.fontSize(11).font('Helvetica-Bold').fillColor(primaryColor)
    .text(docTitle, 350, 38, { align: 'right', width: 205 })
  doc.fontSize(8.5).font('Helvetica').fillColor(mutedColor)
    .text(`Invoice #: ${invoiceNumber}`, 350, 53, { align: 'right', width: 205 })
    .text(`Issued: ${new Date().toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' })}`, 350, 65, { align: 'right', width: 205 })
    .text('NTN: 9821481-2 | STRN: 17-00-9821-001', 350, 77, { align: 'right', width: 205 })

  // Clean Divider
  doc.moveTo(40, 94).lineTo(555, 94).strokeColor(borderColor).lineWidth(1).stroke()

  // 2. Guest & Reservation Dossier Box (Warm Alabaster #FAF8F5)
  doc.roundedRect(40, 104, 515, 76, 3).fillAndStroke(warmBg, borderColor)

  // Left Column: Guest Details
  doc.fillColor(mutedColor).fontSize(8).font('Helvetica-Bold').text('GUEST DETAILS', 55, 114, { characterSpacing: 0.5 })
  doc.fontSize(9.5).font('Helvetica-Bold').fillColor(primaryColor)
    .text(booking.guestDetails?.name || 'In-House Guest', 55, 127)
  doc.fontSize(8.5).font('Helvetica').fillColor(mutedColor)
    .text(booking.guestDetails?.phone || '+92 300 0000000', 55, 141)
    .text(booking.guestDetails?.email || 'guest@stayza.com', 55, 153)

  // Right Column: Booking Details
  const checkInStr = booking.checkInDate ? new Date(booking.checkInDate).toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Flexible'
  const checkOutStr = booking.checkOutDate ? new Date(booking.checkOutDate).toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Flexible'
  const roomName = booking.room?.name || `Suite ${booking.roomNumber}`

  doc.fillColor(mutedColor).fontSize(8).font('Helvetica-Bold').text('RESERVATION DETAILS', 310, 114, { characterSpacing: 0.5 })
  doc.fontSize(9.5).font('Helvetica-Bold').fillColor(primaryColor)
    .text(`Ref: ${booking.bookingReference}`, 310, 127)
  doc.fontSize(8.5).font('Helvetica').fillColor(primaryColor)
    .text(`Suite ${booking.roomNumber} • ${roomName}`, 310, 141)
  doc.fontSize(8.5).font('Helvetica').fillColor(mutedColor)
    .text(`Duration: ${checkInStr} to ${checkOutStr} (${booking.numberOfNights || 1}N)`, 310, 153)

  // 3. Charges Table Header
  const tableTop = 192
  doc.rect(40, tableTop, 515, 22).fillAndStroke(primaryColor, primaryColor)
  doc.fontSize(8.5).font('Helvetica-Bold').fillColor('#FFFFFF')
    .text('Description', 52, tableTop + 6)
    .text('Duration', 285, tableTop + 6, { width: 75, align: 'center' })
    .text('Rate (PKR)', 375, tableTop + 6, { width: 75, align: 'right' })
    .text('Amount (PKR)', 460, tableTop + 6, { width: 85, align: 'right' })

  // Room Accommodation Row
  let currentY = tableTop + 28
  const nights = booking.numberOfNights || 1
  const nightlyRate = booking.pricingSnapshot?.nightlyRate || 110000
  const roomTotal = nightlyRate * nights

  doc.fontSize(9).font('Helvetica-Bold').fillColor(primaryColor)
    .text(`Suite ${booking.roomNumber} Accommodation`, 52, currentY)
  doc.fontSize(8).font('Helvetica').fillColor(mutedColor)
    .text(`${roomName} • Oceanfront Sanctuary`, 52, currentY + 12)
  doc.fontSize(9).font('Helvetica').fillColor(primaryColor)
    .text(`${nights} ${nights === 1 ? 'Night' : 'Nights'}`, 285, currentY + 4, { width: 75, align: 'center' })
    .text(nightlyRate.toLocaleString(), 375, currentY + 4, { width: 75, align: 'right' })
    .text(roomTotal.toLocaleString(), 460, currentY + 4, { width: 85, align: 'right' })

  currentY += 30

  // Optional Incidentals / Services
  if (Array.isArray(booking.incidentals) && booking.incidentals.length > 0) {
    for (const item of booking.incidentals) {
      doc.moveTo(40, currentY).lineTo(555, currentY).strokeColor('#F1F5F9').lineWidth(0.5).stroke()
      currentY += 6
      doc.fontSize(9).font('Helvetica').fillColor(primaryColor).text(item.title, 52, currentY)
      doc.fontSize(8).font('Helvetica').fillColor(mutedColor).text(item.category || 'Hotel Service', 52, currentY + 11)
      doc.fontSize(9).font('Helvetica').fillColor(primaryColor)
        .text('1', 285, currentY + 2, { width: 75, align: 'center' })
        .text((item.price || 0).toLocaleString(), 375, currentY + 2, { width: 75, align: 'right' })
        .text((item.price || 0).toLocaleString(), 460, currentY + 2, { width: 85, align: 'right' })
      currentY += 26
    }
  }

  // Divider under table
  doc.moveTo(40, currentY).lineTo(555, currentY).strokeColor(borderColor).lineWidth(1).stroke()

  // 4. Financial Breakdown Box (Full-Width Symmetrical Two-Column Card)
  currentY += 12
  const cardH = 92
  doc.roundedRect(40, currentY, 515, cardH, 3).fillAndStroke(warmBg, borderColor)

  // Left Section of Card: Audit & Payment Summary
  const leftX = 55
  const advPct = booking.pricingSnapshot?.advancePercent ?? 30
  const balPct = Math.max(0, 100 - advPct)
  const checkoutPayment = (payments || []).find(
    (p) => p.transactionType === 'BALANCE_70' && p.status === 'SUCCEEDED'
  )

  if (isFullySettled) {
    doc.fontSize(8).font('Helvetica-Bold').fillColor(mutedColor)
      .text('SETTLEMENT VERIFICATION', leftX, currentY + 12, { characterSpacing: 0.5 })
    doc.fontSize(8.5).font('Helvetica-Bold').fillColor(emeraldText)
      .text('100% Account Settled & Checked Out', leftX, currentY + 26)
    const refLine = checkoutPayment
      ? `Desk Receipt: ${checkoutPayment.receiptNumber || invoiceNumber} (${checkoutPayment.paymentMethod === 'CARD_POS' ? 'Card POS' : 'Cash'})`
      : `Online Receipt Ref: ${receiptNumber}`
    doc.fontSize(8).font('Helvetica').fillColor(mutedColor)
      .text(refLine, leftX, currentY + 40)
    doc.fontSize(7.5).font('Helvetica').fillColor(lightMuted)
      .text('All room charges, taxes, and delivered services have been settled in full at Check-Out.', leftX, currentY + 56, { width: 220, lineGap: 2 })
  } else {
    doc.fontSize(8).font('Helvetica-Bold').fillColor(mutedColor)
      .text('PAYMENT VERIFICATION', leftX, currentY + 12, { characterSpacing: 0.5 })
    doc.fontSize(8.5).font('Helvetica-Bold').fillColor(emeraldText)
      .text(`${advPct}% Advance Deposit Verified via Safepay Online`, leftX, currentY + 26)
    doc.fontSize(8).font('Helvetica').fillColor(mutedColor)
      .text(`Online Receipt Ref: ${receiptNumber}`, leftX, currentY + 40)
    doc.fontSize(7.5).font('Helvetica').fillColor(lightMuted)
      .text(`Remaining ${balPct}% balance is payable upon check-in at the Front Desk via Cash or Card POS.`, leftX, currentY + 56, { width: 220, lineGap: 2 })
  }

  // Right Section of Card: Financial Calculations
  const sumLabelX = 295
  const sumValX = 425
  const sumValW = 120

  const subtotal = booking.pricingSnapshot?.subtotal || roomTotal
  const taxAmount = booking.pricingSnapshot?.taxAmount || 0
  const totalAmount = booking.pricingSnapshot?.totalAmount || (subtotal + taxAmount)
  const advanceAmount =
    booking.pricingSnapshot?.advancePaid ??
    booking.pricingSnapshot?.advanceAmount ??
    Math.round((totalAmount * advPct) / 100)
  const deskSettledAmount = isFullySettled ? Math.max(0, totalAmount - advanceAmount) : 0
  const balanceDue = isFullySettled
    ? 0
    : (booking.pricingSnapshot?.balanceDue ?? Math.max(0, totalAmount - advanceAmount))

  // Subtotal Row
  let rightY = currentY + 12
  doc.fontSize(8.5).font('Helvetica').fillColor(mutedColor).text('Services Subtotal:', sumLabelX, rightY)
  doc.fontSize(8.5).font('Helvetica-Bold').fillColor(primaryColor).text(`PKR ${subtotal.toLocaleString()}`, sumValX, rightY, { align: 'right', width: sumValW })

  // Total Amount Row
  rightY += 16
  doc.fontSize(9.5).font('Helvetica-Bold').fillColor(primaryColor).text('Total Stay Amount:', sumLabelX, rightY)
  doc.fontSize(9.5).font('Helvetica-Bold').fillColor(primaryColor).text(`PKR ${totalAmount.toLocaleString()}`, sumValX, rightY, { align: 'right', width: sumValW })

  // Paid Row (Clean Emerald Pill)
  rightY += 18
  doc.roundedRect(sumLabelX - 5, rightY - 3, 255, 18, 2).fillAndStroke(emeraldBg, emeraldBorder)
  const paidLabel = isFullySettled
    ? (deskSettledAmount > 0 ? 'Paid (Advance + Desk):' : 'Total Paid in Full:')
    : booking.pricingSnapshot?.advancePercent === 0
      ? 'Paid at Check-In:'
      : advanceAmount > (booking.pricingSnapshot?.advanceAmount || 0)
        ? 'Advance + Check-In Paid:'
        : `${booking.pricingSnapshot?.advancePercent ?? 30}% Advance Deposit Paid:`
  const displayedPaidAmount = isFullySettled ? totalAmount : advanceAmount
  doc.fontSize(8.5).font('Helvetica-Bold').fillColor(emeraldText).text(paidLabel, sumLabelX, rightY + 2)
  doc.fontSize(8.5).font('Helvetica-Bold').fillColor(emeraldText).text(`- PKR ${displayedPaidAmount.toLocaleString()}`, sumValX, rightY + 2, { align: 'right', width: sumValW })

  // Balance Due Row (Emerald when settled, Amber when balance remains)
  rightY += 22
  doc.roundedRect(sumLabelX - 5, rightY - 3, 255, 18, 2).fillAndStroke(
    isFullySettled ? emeraldBg : amberBg,
    isFullySettled ? emeraldBorder : amberBorder
  )
  doc.fontSize(8.5).font('Helvetica-Bold').fillColor(isFullySettled ? emeraldText : amberText)
    .text(balanceDue === 0 ? 'Balance (Settled):' : 'Balance Due at Check-in:', sumLabelX, rightY + 2)
  doc.fontSize(8.5).font('Helvetica-Bold').fillColor(isFullySettled ? emeraldText : amberText)
    .text(`PKR ${balanceDue.toLocaleString()}`, sumValX, rightY + 2, { align: 'right', width: sumValW })

  // 5. Official Verification Stamp Box
  currentY += cardH + 14
  doc.roundedRect(40, currentY, 515, 48, 3).fillAndStroke('#FFFFFF', borderColor)
  doc.fontSize(8.5).font('Helvetica-Bold').fillColor(emeraldText)
    .text(
      isFullySettled
        ? '[ OFFICIAL PAID INVOICE ] • Account Settled in Full'
        : `[ CONFIRMED RESERVATION ] • ${advPct}% Advance Deposit Verified`,
      55,
      currentY + 11
    )
  doc.fontSize(7.5).font('Helvetica').fillColor(mutedColor)
    .text(
      isFullySettled
        ? 'Thank you for staying with Stayza. This official tax invoice confirms full settlement of your suite folio and delivered services.'
        : 'Official Stayza Hospitality Reservation Folio. Please present this booking reference or valid CNIC/Passport upon arrival at the Front Desk.',
      55,
      currentY + 24,
      { width: 485, lineGap: 1.5 }
    )

  // 6. Minimalist Luxury Footer
  doc.fontSize(7.5).font('Helvetica').fillColor(lightMuted)
    .text('Stayza Hotel & Resort • Coastal Highway, Thatta, Sindh, Pakistan • reservations@stayza.com', 40, 775, { align: 'center', width: 515 })

  return doc
}

/**
 * Stream binary PDF directly to an HTTP Express response object
 */
function generateInvoicePDF(booking, payments = [], res) {
  res.setHeader('Content-Type', 'application/pdf')
  res.setHeader(
    'Content-Disposition',
    `inline; filename="Stayza-Invoice-${booking.bookingReference}.pdf"`
  )

  const doc = buildPDFDocument(booking, payments)
  doc.pipe(res)
  doc.end()
}

/**
 * Generate PDF and return as an in-memory binary Buffer (for email attachments)
 */
function generateInvoicePDFBuffer(booking, payments = []) {
  return new Promise((resolve, reject) => {
    try {
      const doc = buildPDFDocument(booking, payments)
      const buffers = []

      doc.on('data', (chunk) => buffers.push(chunk))
      doc.on('end', () => resolve(Buffer.concat(buffers)))
      doc.on('error', (err) => reject(err))

      doc.end()
    } catch (err) {
      reject(err)
    }
  })
}

module.exports = {
  buildPDFDocument,
  generateInvoicePDF,
  generateInvoicePDFBuffer,
}
