const User = require('../models/User')
const Room = require('../models/Room')
const Booking = require('../models/Booking')
const Payment = require('../models/Payment')
const ActivityLog = require('../models/ActivityLog')
const { sendBookingConfirmationEmail, sendCheckoutInvoiceEmail } = require('../services/emailService')
const { checkRoomAvailability } = require('../services/availabilityService')
const { validateEmailDomain } = require('../utils/emailValidation')

/**
 * Stayza Hospitality — Staff & Front Desk Operations Controller
 * 
 * Property Management System (PMS) Operations, Folio Settlement
 * and Cashier Shift Reconciliation strictly against MongoDB Atlas.
 */

// Helper to resolve room by ObjectId or string room number
async function resolveRoom(roomId) {
  if (!roomId) return null
  const cleanNumber = String(roomId).replace(/\D/g, '')
  return await Room.findOne({
    $or: [
      { roomNumber: cleanNumber },
      { roomNumber: `Suite ${cleanNumber}` },
      { roomNumber: new RegExp(cleanNumber, 'i') },
    ],
  })
}

// @desc    Get live Front Desk PMS Dashboard (Rooms, In-House, Expected Arrivals, Metrics)
// @route   GET /api/staff/dashboard
// @access  Public (or Staff Authorized)
async function getDashboard(req, res) {
  try {
    // 1. Fetch all rooms
    const rooms = await Room.find({}).sort({ floor: 1, roomNumber: 1 })

    // 2. Fetch in-house active bookings (CHECKED_IN or CHECKOUT_REQUESTED)
    const inHouseBookings = await Booking.find({ status: { $in: ['CHECKED_IN', 'CHECKOUT_REQUESTED'] } })
      .populate('room')
      .populate('guest', 'name email phone')

    // 3. Fetch upcoming confirmed arrivals
    const confirmedArrivals = await Booking.find({ status: 'CONFIRMED' })
      .populate('room')
      .populate('guest', 'name email phone')
      .sort({ checkInDate: 1 })

    // 4. Map rooms to include live in-house guest data if occupied
    const mappedRooms = rooms.map((room) => {
      const activeBooking = inHouseBookings.find(
        (b) => String(b.room?._id || b.room) === String(room._id) || b.roomNumber === room.roomNumber
      )
      const confirmedBooking = !activeBooking
        ? confirmedArrivals.find(
            (b) => String(b.room?._id || b.room) === String(room._id) || b.roomNumber === room.roomNumber
          )
        : null

      return {
        _id: room._id,
        roomNumber: room.roomNumber,
        locationId: room.locationId || 'sindh-coast',
        city: room.city || 'Karachi',
        name: room.name,
        tier: room.tier,
        category: room.roomType,
        nightlyRate: room.baseNightlyRate,
        status: room.status,
        floor: room.floor,
        dimensions: room.dimensions || '150 m²',
        capacity: room.capacity || { adults: 2, children: 0 },
        guest: activeBooking ? activeBooking.guestDetails?.name : null,
        phone: activeBooking ? activeBooking.guestDetails?.phone : null,
        guestEmail: activeBooking ? (activeBooking.guestDetails?.email || activeBooking.guest?.email || null) : null,
        checkIn: activeBooking ? activeBooking.checkInDate : null,
        checkOut: activeBooking ? activeBooking.checkOutDate : null,
        nights: activeBooking ? activeBooking.numberOfNights : 0,
        advancePaid: activeBooking ? (activeBooking.pricingSnapshot?.advancePaid ?? activeBooking.pricingSnapshot?.advanceAmount ?? 0) : 0,
        balanceDue: activeBooking ? (activeBooking.pricingSnapshot?.balanceDue ?? 0) : 0,
        bookingRef: activeBooking ? activeBooking.bookingReference : null,
        bookingStatus: activeBooking ? activeBooking.status : null,
        checkoutRequested: activeBooking ? activeBooking.status === 'CHECKOUT_REQUESTED' : false,
        isDND: activeBooking
          ? Boolean(activeBooking.inStaySettings?.isDND)
          : confirmedBooking
          ? Boolean(confirmedBooking.inStaySettings?.isDND)
          : false,
        incidentals: activeBooking ? activeBooking.incidentals : [],
        assignedCleaner: room.assignedCleaner || 'Bilal Farooq',
        cleaningTasks: room.cleaningTasks || { linen: true, bathSalts: true, minibar: false, inspection: false },
        valetBay: room.valetBay,
        assignedButler: room.assignedButler,
      }
    })

    // 5. Format arrivals
    const formattedArrivals = confirmedArrivals.map((b) => ({
      id: b._id,
      bookingRef: b.bookingReference,
      locationId: b.locationId || 'sindh-coast',
      guest: b.guestDetails?.name || 'Valued Guest',
      phone: b.guestDetails?.phone || '+92 300 0000000',
      guestEmail: b.guestDetails?.email || b.guest?.email || null,
      roomNumber: b.roomNumber,
      tier: b.room?.tier || 'LUXURY SUITE',
      eta: '14:00 PKT',
      safepayRef: b.safepayRef || 'SPF-ONLINE',
      status: `Deposit Confirmed (${b.pricingSnapshot?.advancePercent ?? 30}%)`,
      advancePercent: b.pricingSnapshot?.advancePercent ?? 30,
      advancePaid: b.pricingSnapshot?.advanceAmount || 0,
      totalValuation: b.pricingSnapshot?.totalAmount || 0,
      balanceDue: b.pricingSnapshot?.balanceDue || 0,
      nights: b.numberOfNights || 1,
      checkInDate: b.checkInDate,
      checkOutDate: b.checkOutDate,
    }))

    // 6. Flatten live in-stay service orders across all active & confirmed stays
    const guestRequests = []
    for (const b of [...inHouseBookings, ...confirmedArrivals]) {
      if (!Array.isArray(b.incidentals)) continue
      for (const inc of b.incidentals) {
        guestRequests.push({
          id: inc.id,
          bookingReference: b.bookingReference,
          roomNumber: b.roomNumber,
          locationId: b.locationId || b.room?.locationId || 'sindh-coast',
          locationName: b.locationName || '',
          guestName: b.guestDetails?.name || 'In-House Guest',
          request: inc.title,
          category: inc.category || 'General',
          price: inc.price || 0,
          time: inc.time || 'Just now',
          status: inc.status || 'PENDING',
          deliveredBy: inc.deliveredBy || '',
          isDND: Boolean(b.inStaySettings?.isDND),
          createdAt: inc.createdAt || b.updatedAt,
        })
      }
    }
    guestRequests.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))

    // 7. Calculate PMS Operational Metrics
    const totalRooms = rooms.length
    const occupiedCount = rooms.filter((r) => r.status === 'OCCUPIED').length
    const availableCount = rooms.filter((r) => r.status === 'AVAILABLE').length
    const dirtyCount = rooms.filter((r) => r.status === 'DIRTY' || r.status === 'CLEANING').length
    const maintenanceCount = rooms.filter((r) => r.status === 'MAINTENANCE').length
    const occupancyRate = totalRooms > 0 ? Math.round((occupiedCount / totalRooms) * 100) : 0

    res.status(200).json({
      success: true,
      data: {
        rooms: mappedRooms,
        arrivals: formattedArrivals,
        inHouse: inHouseBookings,
        guestRequests,
        metrics: {
          totalRooms,
          occupiedCount,
          availableCount,
          dirtyCount,
          maintenanceCount,
          occupancyRate,
        },
      },
    })
  } catch (error) {
    console.error('[StaffOperations.getDashboard] Error:', error.message)
    res.status(500).json({ success: false, message: error.message })
  }
}

// @desc    Check-in guest & issue digital/physical room key
// @route   POST /api/staff/check-in/:bookingRef
// @access  Public (or Staff Authorized)
async function checkInGuest(req, res) {
  try {
    const { bookingRef } = req.params
    const { roomNumber, paymentMethod, settleBalanceNow, earlyCheckIn = false, actorName = 'Front Desk' } = req.body

    let booking = await Booking.findOne({ bookingReference: bookingRef }).populate('room')
    if (!booking) {
      // If it's a walk-in, resolve room and create walk-in stay
      const targetRoom = await resolveRoom(roomNumber)
      if (!targetRoom) {
        return res.status(404).json({ success: false, message: 'Reservation or Suite not found' })
      }

      // Guard: Cannot check in to an occupied, dirty, or maintenance room
      if (['OCCUPIED', 'DIRTY', 'CLEANING', 'MAINTENANCE'].includes(targetRoom.status)) {
        return res.status(400).json({
          success: false,
          message: `Cannot check in: ${targetRoom.roomNumber} is currently ${targetRoom.status}. Please select an available clean suite.`,
        })
      }

      // Guard: Prevent overlapping walk-in assignment if a confirmed/in-house booking already exists
      const walkInNights = Math.min(7, Math.max(1, Number(req.body.nights) || 1))
      const walkInCheckOut = new Date(Date.now() + walkInNights * 24 * 60 * 60 * 1000)
      const isRoomFree = await checkRoomAvailability(targetRoom._id, new Date(), walkInCheckOut)
      if (!isRoomFree) {
        return res.status(409).json({
          success: false,
          message: `Conflict: ${targetRoom.roomNumber} already has an active or confirmed overlapping reservation for these dates.`,
        })
      }

      // Guard: Prevent checking in the same CNIC/ID into two rooms simultaneously
      const walkInId = (req.body.identificationNumber || '').trim()
      if (walkInId) {
        const activeGuestStay = await Booking.findOne({
          status: { $in: ['CHECKED_IN', 'CHECKOUT_REQUESTED'] },
          'guestDetails.identificationNumber': walkInId,
        }).select('bookingReference roomNumber')
        if (activeGuestStay) {
          return res.status(409).json({
            success: false,
            message: `Conflict: Guest with ID ${walkInId} is already checked in to ${activeGuestStay.roomNumber} (${activeGuestStay.bookingReference}).`,
          })
        }
      }

      const walkInRef = `TH-${targetRoom.roomNumber.replace(/\D/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`
      const rawWalkInEmail = req.body.guestEmail && req.body.guestEmail.trim().toLowerCase()
      if (rawWalkInEmail && rawWalkInEmail !== 'walkin@stayza.com') {
        const emailErr = validateEmailDomain(rawWalkInEmail)
        if (emailErr) {
          return res.status(400).json({ success: false, message: emailErr })
        }
      }
      const safeWalkInEmail =
        rawWalkInEmail && rawWalkInEmail !== 'walkin@stayza.com'
          ? rawWalkInEmail
          : `walkin-${walkInRef.toLowerCase()}@stayza.com`

      const walkInTotal = targetRoom.baseNightlyRate * walkInNights
      const settledAtDesk = Boolean(req.body.settleBalanceNow && req.body.paymentMethod)
      const paidAtCheckIn = settledAtDesk ? walkInTotal : 0
      const walkInBalance = walkInTotal - paidAtCheckIn

      booking = await Booking.create({
        bookingReference: walkInRef,
        room: targetRoom._id,
        roomNumber: targetRoom.roomNumber,
        checkInDate: new Date(),
        checkOutDate: walkInCheckOut,
        numberOfNights: walkInNights,
        guestDetails: {
          name: req.body.guestName || 'Walk-In Guest',
          email: safeWalkInEmail,
          phone: req.body.guestPhone || '+92 300 0000000',
          ...(req.body.identificationNumber ? { identificationNumber: req.body.identificationNumber } : {}),
        },
        pricingSnapshot: {
          nightlyRate: targetRoom.baseNightlyRate,
          subtotal: walkInTotal,
          taxPercent: 0,
          taxAmount: 0,
          totalAmount: walkInTotal,
          advancePercent: 0,
          advanceAmount: paidAtCheckIn,
          advancePaid: paidAtCheckIn,
          balanceDue: walkInBalance,
          currency: 'PKR',
        },
        status: 'CHECKED_IN',
        checkedInAt: new Date(),
        incidentals: [],
      })

      if (settledAtDesk && paidAtCheckIn > 0) {
        const normalizedMethod = req.body.paymentMethod === 'CARD' || req.body.paymentMethod === 'CARD_POS' ? 'CARD_POS' : 'CASH_AT_DESK'
        const receiptNumber = `RCP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`

        await Payment.create({
          bookingId: booking._id,
          guestId: booking.guest || null,
          locationId: booking.locationId || 'sindh-coast',
          transactionType: 'BALANCE_70',
          paymentMethod: normalizedMethod,
          amount: paidAtCheckIn,
          currency: 'PKR',
          status: 'SUCCEEDED',
          idempotencyKey: `desk-walkin-${booking.bookingReference}-${Date.now()}`,
          receiptNumber,
          notes: `Walk-in room tariff collected at check-in (${normalizedMethod})`,
          paidAt: new Date(),
        })
      }

      // Lock target room status to OCCUPIED in database
      targetRoom.status = 'OCCUPIED'
      await targetRoom.save()
    } else {
      // Date Guard: Reject expired bookings (past check-out) or early arrivals (before check-in day)
      const now = new Date()
      if (booking.checkOutDate) {
        const checkOutEnd = new Date(booking.checkOutDate)
        checkOutEnd.setHours(23, 59, 59, 999)
        if (now > checkOutEnd) {
          const outLabel = checkOutEnd.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
          return res.status(400).json({
            success: false,
            message: `Reservation window expired (Check-out was ${outLabel}). Please mark as No-Show or create a new Walk-In reservation.`,
          })
        }
      }
      if (booking.checkInDate) {
        const checkInStart = new Date(booking.checkInDate)
        checkInStart.setHours(0, 0, 0, 0)
        if (now < checkInStart) {
          if (!earlyCheckIn) {
            const inLabel = checkInStart.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
            return res.status(400).json({
              success: false,
              message: `Early arrival: Check-in is scheduled for ${inLabel}. Use Room Availability / Early Check-In to start stay today.`,
            })
          }
          // Shift stay dates to start today while preserving nights & 30% online advancePaid
          const todayStart = new Date()
          todayStart.setHours(14, 0, 0, 0)
          const nightsCount = Math.max(1, Number(booking.numberOfNights) || 1)
          const shiftedOut = new Date(todayStart.getTime() + nightsCount * 24 * 60 * 60 * 1000)
          shiftedOut.setHours(12, 0, 0, 0)
          booking.checkInDate = todayStart
          booking.checkOutDate = shiftedOut
        }
      }

      // Room Reassignment check & Dirty room guard
      let targetRoom = null
      if (roomNumber && roomNumber !== booking.roomNumber) {
        targetRoom = await resolveRoom(roomNumber)
        if (!targetRoom) {
          return res.status(404).json({ success: false, message: `Suite ${roomNumber} not found` })
        }
      } else {
        targetRoom = await Room.findById(booking.room)
      }

      if (!targetRoom) {
        return res.status(404).json({ success: false, message: 'Assigned suite not found' })
      }

      // Guard: Cannot check in to an occupied, dirty, or maintenance room
      if (['OCCUPIED', 'DIRTY', 'CLEANING', 'MAINTENANCE'].includes(targetRoom.status)) {
        return res.status(409).json({
          success: false,
          message: `Cannot check in: ${targetRoom.roomNumber} is currently ${targetRoom.status}. Please assign an available clean suite.`,
        })
      }

      // Guard: Verify no other active CHECKED_IN / CHECKOUT_REQUESTED stay occupies this room
      const activeOccupant = await Booking.findOne({
        room: targetRoom._id,
        status: { $in: ['CHECKED_IN', 'CHECKOUT_REQUESTED'] },
        _id: { $ne: booking._id },
      }).select('bookingReference guestDetails.name')
      if (activeOccupant) {
        return res.status(409).json({
          success: false,
          message: `Conflict: ${targetRoom.roomNumber} is already occupied by ${activeOccupant.guestDetails?.name || activeOccupant.bookingReference}.`,
        })
      }

      // Guard: Prevent checking in the same CNIC/ID into two rooms simultaneously
      const guestCnic = (booking.guestDetails?.identificationNumber || req.body.identificationNumber || '').trim()
      if (guestCnic) {
        const activeGuestStay = await Booking.findOne({
          status: { $in: ['CHECKED_IN', 'CHECKOUT_REQUESTED'] },
          'guestDetails.identificationNumber': guestCnic,
          _id: { $ne: booking._id },
        }).select('bookingReference roomNumber')
        if (activeGuestStay) {
          return res.status(409).json({
            success: false,
            message: `Conflict: Guest with ID ${guestCnic} is already checked in to ${activeGuestStay.roomNumber} (${activeGuestStay.bookingReference}).`,
          })
        }
      }

      // Verify date-range availability for target room (especially on room shift or early check-in)
      const isReassigned = String(targetRoom._id) !== String(booking.room?._id || booking.room)
      if (isReassigned || earlyCheckIn) {
        const isTargetFree = await checkRoomAvailability(
          targetRoom._id,
          booking.checkInDate,
          booking.checkOutDate,
          booking._id
        )
        if (!isTargetFree) {
          return res.status(409).json({
            success: false,
            message: `Conflict: ${targetRoom.roomNumber} already has an overlapping reservation for these dates. Please select another available room.`,
          })
        }
      }

      if (isReassigned) {
        const oldRoom = await Room.findById(booking.room)
        if (oldRoom && oldRoom.status === 'OCCUPIED') {
          oldRoom.status = 'AVAILABLE'
          await oldRoom.save()
        }
        booking.room = targetRoom._id
        booking.roomNumber = targetRoom.roomNumber
      }

      // Process 70% balance settlement if collected at check-in
      if (settleBalanceNow && paymentMethod && booking.pricingSnapshot?.balanceDue > 0) {
        const balanceAmt = booking.pricingSnapshot.balanceDue
        const normalizedMethod = paymentMethod === 'CARD' || paymentMethod === 'CARD_POS' ? 'CARD_POS' : 'CASH_AT_DESK'
        const receiptNumber = `RCP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`

        await Payment.create({
          bookingId: booking._id,
          guestId: booking.guest || null,
          locationId: booking.locationId || 'sindh-coast',
          transactionType: 'BALANCE_70',
          paymentMethod: normalizedMethod,
          amount: balanceAmt,
          currency: 'PKR',
          status: 'SUCCEEDED',
          idempotencyKey: `desk-checkin-${booking.bookingReference}-${Date.now()}`,
          receiptNumber,
          notes: `Check-in balance settlement (${normalizedMethod})`,
          paidAt: new Date(),
        })

        booking.pricingSnapshot.advancePaid =
          (booking.pricingSnapshot.advancePaid ?? booking.pricingSnapshot.advanceAmount ?? 0) + balanceAmt
        booking.pricingSnapshot.balanceDue = 0
      }

      booking.status = 'CHECKED_IN'
      booking.checkedInAt = new Date()
      await booking.save()

      // Set target room to OCCUPIED
      targetRoom.status = 'OCCUPIED'
      await targetRoom.save()
    }

    // Append to Activity Audit Trail
    await ActivityLog.create({
      userId: req.user?._id || null,
      actorName: req.user?.name || actorName || 'Front Desk',
      action: 'CHECKIN_COMPLETED',
      category: 'PMS_FRONT_DESK',
      details: `Checked in ${booking.guestDetails?.name} to ${booking.roomNumber}. Ref: ${booking.bookingReference}`,
      targetModel: 'Booking',
      targetId: booking._id,
    })

    // Broadcast real-time event to all connected PMS & Housekeeping terminals (<40ms)
    const io = req.app.get('io')
    if (io) {
      io.emit('room:status_changed', {
        roomNumber: booking.roomNumber,
        status: 'OCCUPIED',
        guest: booking.guestDetails?.name,
        bookingRef: booking.bookingReference,
        updatedAt: new Date(),
        actor: actorName,
      })
      io.emit('booking:checked_in', {
        bookingRef: booking.bookingReference,
        roomNumber: booking.roomNumber,
        guest: booking.guestDetails?.name,
      })
    }

    res.status(200).json({
      success: true,
      message: `Guest successfully checked in to ${booking.roomNumber}`,
      data: booking,
    })
  } catch (error) {
    console.error('[StaffOperations.checkInGuest] Error:', error.message)
    res.status(500).json({ success: false, message: error.message })
  }
}

// @desc    Post incidental extra charge (Dining, Laundry, Spa, Airport Transfer) to active folio
// @route   POST /api/staff/folio/:bookingRef/add
// @access  Public (or Staff Authorized)
async function addFolioCharge(req, res) {
  try {
    const { bookingRef } = req.params
    const { item, description, amount, price, category = 'Food & Beverage' } = req.body

    const chargeAmount = Number(amount || price || 0)
    const chargeTitle = item || description || 'Incidental Service'

    if (chargeAmount <= 0) {
      return res.status(400).json({ success: false, message: 'Charge amount must be greater than zero' })
    }

    let booking = await Booking.findOne({ bookingReference: bookingRef })
    if (!booking) {
      // Fallback: Lookup active in-house booking by room number
      const cleanRoom = bookingRef.replace(/\D/g, '')
      booking = await Booking.findOne({
        status: 'CHECKED_IN',
        $or: [
          { roomNumber: bookingRef },
          ...(cleanRoom ? [{ roomNumber: new RegExp(cleanRoom, 'i') }] : []),
        ],
      })
    }
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Active reservation not found' })
    }

    const newIncidental = {
      id: `inc-${Date.now()}`,
      title: chargeTitle,
      category,
      price: chargeAmount,
      status: 'DELIVERED',
      addedBy: req.user?.name || 'Front Desk',
      orderedAt: new Date(),
    }

    booking.incidentals.push(newIncidental)

    // Recalculate balance due (0% transparent all-inclusive luxury pricing)
    const taxAddition = 0
    const totalAddition = chargeAmount
    booking.pricingSnapshot.totalAmount += totalAddition
    booking.pricingSnapshot.taxAmount += taxAddition
    booking.pricingSnapshot.balanceDue += totalAddition

    await booking.save()

    // Append to Activity Audit Trail
    await ActivityLog.create({
      userId: req.user?._id || null,
      actorName: req.user?.name || 'Front Desk',
      action: 'FOLIO_CHARGE_POSTED',
      category: 'PMS_FRONT_DESK',
      details: `Posted ${chargeTitle} (PKR ${chargeAmount.toLocaleString()}) to ${booking.bookingReference}`,
      targetModel: 'Booking',
      targetId: booking._id,
    })

    // Broadcast folio update event to connected terminals
    const io = req.app.get('io')
    if (io) {
      io.emit('folio:charge_added', {
        bookingRef: booking.bookingReference,
        roomNumber: booking.roomNumber,
        incidental: newIncidental,
        newBalanceDue: booking.pricingSnapshot.balanceDue,
        totalAmount: booking.pricingSnapshot.totalAmount,
      })
    }

    res.status(200).json({
      success: true,
      message: `Posted "${chargeTitle}" (PKR ${chargeAmount.toLocaleString()}) to folio`,
      data: booking,
    })
  } catch (error) {
    console.error('[StaffOperations.addFolioCharge] Error:', error.message)
    res.status(500).json({ success: false, message: error.message })
  }
}

// @desc    Check-out guest, collect remaining 70% balance + folio, set room to DIRTY
// @route   POST /api/staff/check-out/:bookingRef
// @access  Public (or Staff Authorized)
async function checkOutGuest(req, res) {
  try {
    const { bookingRef } = req.params
    const { paymentMethod = 'CASH_AT_DESK', notes } = req.body

    const booking = await Booking.findOne({ bookingReference: bookingRef }).populate('room')
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Reservation not found' })
    }

    // Exclude undelivered PENDING/CANCELLED orders from final checkout invoice
    // Unfulfilled guest requests are never added to pricingSnapshot totals, so strip without altering balanceDue
    if (Array.isArray(booking.incidentals)) {
      booking.incidentals = booking.incidentals.filter((inc) => !inc.status || inc.status === 'DELIVERED')
    }

    const balanceRemaining = booking.pricingSnapshot?.balanceDue || 0
    const normalizedMethod =
      paymentMethod === 'CARD' || paymentMethod === 'CARD_POS'
        ? 'CARD_POS'
        : 'CASH_AT_DESK'

    // Record balance settlement payment in immutable ledger
    if (balanceRemaining > 0) {
      const receiptNumber = `RCP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`
      await Payment.create({
        bookingId: booking._id,
        guestId: booking.guest || null,
        locationId: booking.locationId || 'sindh-coast',
        transactionType: 'BALANCE_70',
        paymentMethod: normalizedMethod,
        amount: balanceRemaining,
        currency: 'PKR',
        status: 'SUCCEEDED',
        idempotencyKey: `desk-${booking.bookingReference}-${Date.now()}`,
        receiptNumber,
        notes: notes || `Front desk check-out settlement (${normalizedMethod})`,
        paidAt: new Date(),
      })
    }

    // Transition Booking status
    booking.status = 'CHECKED_OUT'
    booking.checkedOutAt = new Date()
    booking.pricingSnapshot.balanceDue = 0
    await booking.save()

    // Transition Room status to DIRTY (Doc FR-4.1)
    const room = await Room.findById(booking.room)
    if (room) {
      room.status = 'DIRTY'
      room.cleaningTasks = { linen: false, bathSalts: false, minibar: false, inspection: false }
      await room.save()
    }

    // Append to Activity Audit Trail
    await ActivityLog.create({
      userId: req.user?._id || null,
      actorName: req.user?.name || req.body.actorName || 'Front Desk',
      action: 'CHECKOUT_COMPLETED',
      category: 'PMS_FRONT_DESK',
      details: `Checked out ${booking.guestDetails?.name} from ${booking.roomNumber}. Balance settled: PKR ${balanceRemaining.toLocaleString()}`,
      targetModel: 'Booking',
      targetId: booking._id,
    })

    // Broadcast room status change (DIRTY) and checkout to connected terminals
    const io = req.app.get('io')
    if (io) {
      io.emit('room:status_changed', {
        roomNumber: booking.roomNumber,
        status: 'DIRTY',
        cleaningTasks: room?.cleaningTasks || { linen: false, bathSalts: false, minibar: false, inspection: false },
        priority: 'HIGH',
        updatedAt: new Date(),
        actor: req.body.actorName || 'Front Desk',
      })
      io.emit('booking:checked_out', {
        bookingRef: booking.bookingReference,
        roomNumber: booking.roomNumber,
        guest: booking.guestDetails?.name,
      })
    }

    // Transactional Email Dispatch: Send Final PDF Tax Invoice to guest (awaited for serverless resilience)
    try {
      const payments = await Payment.find({ bookingId: booking._id })
      await sendCheckoutInvoiceEmail(booking, payments, {
        actorName: req.user?.name || req.body?.actorName || 'Front Desk',
        userId: req.user?._id || null,
      })
    } catch (mailErr) {
      console.warn('[StaffOperations.checkOutGuest] Non-blocking email dispatch warning:', mailErr.message)
    }

    res.status(200).json({
      success: true,
      message: `Guest checked out successfully. Room ${booking.roomNumber} is now marked DIRTY for housekeeping turnover.`,
      data: booking,
    })
  } catch (error) {
    console.error('[StaffOperations.checkOutGuest] Error:', error.message)
    res.status(500).json({ success: false, message: error.message })
  }
}

// @desc    Mark reservation as NO_SHOW, release room to AVAILABLE, retain 30% advance deposit
// @route   POST /api/staff/no-show/:bookingRef
// @access  Public (or Staff Authorized)
async function markNoShow(req, res) {
  try {
    const { bookingRef } = req.params
    const { actorName = 'Front Desk' } = req.body

    const booking = await Booking.findOne({ bookingReference: bookingRef }).populate('room')
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Reservation not found' })
    }

    booking.status = 'NO_SHOW'
    await booking.save()

    // Release assigned room back to AVAILABLE if not occupied
    if (booking.room) {
      const room = await Room.findById(booking.room)
      if (room && room.status !== 'OCCUPIED') {
        room.status = 'AVAILABLE'
        await room.save()
      }
    }

    // Append to Activity Audit Trail
    await ActivityLog.create({
      userId: req.user?._id || null,
      actorName: req.user?.name || actorName || 'Front Desk',
      action: 'NO_SHOW_RECORDED',
      category: 'PMS_FRONT_DESK',
      details: `Guest ${booking.guestDetails?.name || 'Guest'} marked NO-SHOW for ${booking.bookingReference}. Suite ${booking.roomNumber} released to AVAILABLE. ${booking.pricingSnapshot?.advancePercent ?? 30}% deposit retained.`,
      targetModel: 'Booking',
      targetId: booking._id,
    })

    // Broadcast WebSocket events
    const io = req.app.get('io')
    if (io) {
      io.emit('booking:no_show', {
        bookingRef: booking.bookingReference,
        roomNumber: booking.roomNumber,
        guest: booking.guestDetails?.name,
      })
      if (booking.roomNumber) {
        io.emit('room:status_changed', {
          roomNumber: booking.roomNumber,
          status: 'AVAILABLE',
          actor: actorName,
        })
      }
    }

    res.status(200).json({
      success: true,
      message: `Reservation ${booking.bookingReference} marked NO-SHOW. Suite ${booking.roomNumber} released to AVAILABLE.`,
      data: booking,
    })
  } catch (error) {
    console.error('[StaffOperations.markNoShow] Error:', error.message)
    res.status(500).json({ success: false, message: error.message })
  }
}

// @desc    Get Cashier Shift Reconciliation (Z-Report) + Today's Expected Check-Out Balances
// @route   GET /api/staff/shifts/current
// @access  Public (or Staff Authorized)
async function getShiftSummary(req, res) {
  try {
    // Compute PKT (Asia/Karachi, UTC+5) calendar day boundaries so serverless UTC hosts stay aligned
    const pktOffsetMs = 5 * 60 * 60 * 1000
    const pktDateStr = new Date(Date.now() + pktOffsetMs).toISOString().slice(0, 10)
    const startOfPktDay = new Date(`${pktDateStr}T00:00:00+05:00`)
    const endOfPktDay = new Date(`${pktDateStr}T23:59:59.999+05:00`)

    const [deskPayments, inHouseBookings] = await Promise.all([
      Payment.find({
        paidAt: { $gte: startOfPktDay },
        status: 'SUCCEEDED',
        transactionType: { $in: ['BALANCE_70', 'EXTRA_SERVICE'] },
      })
        .populate('bookingId')
        .sort({ paidAt: -1 }),
      Booking.find({
        status: { $in: ['CHECKED_IN', 'CHECKOUT_REQUESTED'] },
        checkOutDate: { $lte: endOfPktDay },
      }).sort({ checkOutDate: 1 }),
    ])

    const cashCollected = deskPayments
      .filter((p) => p.paymentMethod === 'CASH_AT_DESK')
      .reduce((sum, p) => sum + p.amount, 0)

    const cardCollected = deskPayments
      .filter((p) => p.paymentMethod === 'CARD_POS' || p.paymentMethod === 'CARD_AT_DESK')
      .reduce((sum, p) => sum + p.amount, 0)

    const openingFloat = 50000 // Standard PKR 50,000 cash drawer float
    const expectedCashTotal = openingFloat + cashCollected

    // Compute remaining balance due (room + DELIVERED extra services minus Safepay/advance paid) for today's departures
    const expectedCheckouts = inHouseBookings.map((b) => {
      const deliveredExtrasTotal = Array.isArray(b.incidentals)
        ? b.incidentals
            .filter((inc) => !inc.status || inc.status === 'DELIVERED')
            .reduce((sum, inc) => sum + Number(inc.price ?? inc.amount ?? 0), 0)
        : 0
      const roomTariffTotal = Number(b.pricingSnapshot?.subtotal || 0)
      const alreadyPaid = Number(b.pricingSnapshot?.advancePaid ?? b.pricingSnapshot?.advanceAmount ?? 0)
      const computedDue = Math.max(0, roomTariffTotal + deliveredExtrasTotal - alreadyPaid)
      const balanceDue =
        b.pricingSnapshot?.balanceDue !== undefined
          ? Math.max(0, Number(b.pricingSnapshot.balanceDue))
          : computedDue

      return {
        bookingReference: b.bookingReference,
        roomNumber: b.roomNumber,
        locationId: b.locationId || 'sindh-coast',
        guestName: b.guestDetails?.name || 'In-House Guest',
        checkOutDate: b.checkOutDate,
        roomTariffTotal,
        deliveredExtrasTotal,
        alreadyPaid,
        balanceDue,
      }
    })

    const expectedCheckoutsTotal = expectedCheckouts.reduce((sum, item) => sum + item.balanceDue, 0)

    res.status(200).json({
      success: true,
      data: {
        openingFloat,
        cashCollected,
        cardCollected,
        expectedCashTotal,
        expectedCheckouts,
        expectedCheckoutsTotal,
        paymentCount: deskPayments.length,
        payments: deskPayments,
      },
    })
  } catch (error) {
    console.error('[StaffOperations.getShiftSummary] Error:', error.message)
    res.status(500).json({ success: false, message: error.message })
  }
}

// @desc    Front Desk Re-Dispatch: Email official PDF receipt/invoice to guest
// @route   POST /api/staff/bookings/:bookingRef/send-email
// @access  Staff Authorized (receptionist, admin)
async function sendBookingReceiptEmail(req, res) {
  try {
    const { bookingRef } = req.params
    const { recipientEmail, mode } = req.body

    const cleanRef = String(bookingRef).split('?')[0].split('&')[0].trim()
    const booking = await Booking.findOne({ bookingReference: cleanRef }).populate('room')
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Reservation not found' })
    }

    // Optional email update from front desk if guest provides updated/corrected address
    if (recipientEmail && recipientEmail.includes('@')) {
      booking.guestDetails.email = recipientEmail.trim().toLowerCase()
      await booking.save()
    }

    const targetEmail = booking.guestDetails?.email
    if (!targetEmail || targetEmail === 'guest@stayza.com') {
      return res.status(400).json({ success: false, message: 'Please provide a valid guest email address to dispatch the receipt.' })
    }

    const payments = await Payment.find({ bookingId: booking._id }).sort({ createdAt: -1 })
    const latestPayment = payments[0] || null

    const mailMeta = {
      actorName: req.user?.name || 'Front Desk Staff',
      userId: req.user?._id || null,
    }

    let result
    if (booking.status === 'CHECKED_OUT' || mode === 'checkout') {
      const bookingForInvoice =
        booking.status === 'CHECKED_OUT'
          ? booking
          : {
              ...booking.toObject(),
              status: 'CHECKED_OUT',
              checkedOutAt: booking.checkedOutAt || new Date(),
              incidentals: Array.isArray(booking.incidentals)
                ? booking.incidentals.filter((inc) => !inc.status || inc.status === 'DELIVERED')
                : [],
              pricingSnapshot: {
                ...(booking.pricingSnapshot?.toObject ? booking.pricingSnapshot.toObject() : booking.pricingSnapshot),
                balanceDue: 0,
              },
            }
      result = await sendCheckoutInvoiceEmail(bookingForInvoice, payments, {
        ...mailMeta,
        emailLabel: 'Manual Checkout Invoice PDF',
      })
    } else {
      result = await sendBookingConfirmationEmail(booking, latestPayment, {
        ...mailMeta,
        emailLabel: 'Manual Receipt PDF',
      })
    }

    if (!result?.success) {
      return res.status(500).json({
        success: false,
        message: result?.error || 'Email service could not dispatch mail. Please check SMTP settings.',
      })
    }

    return res.status(200).json({
      success: true,
      message: `Official receipt successfully dispatched to ${targetEmail}`,
      data: {
        recipientEmail: targetEmail,
        messageId: result.messageId,
      },
    })
  } catch (error) {
    console.error('[StaffOperations.sendBookingReceiptEmail] Error:', error.message)
    res.status(500).json({ success: false, message: error.message })
  }
}


// @desc    Check all rooms availability for a given date range (for Early Check-In & Room Shift)
// @route   GET /api/staff/availability?checkIn=YYYY-MM-DD&checkOut=YYYY-MM-DD&excludeBookingRef=...
// @access  Private (Receptionist / Admin)
async function getRoomAvailability(req, res) {
  try {
    const { checkIn, checkOut, excludeBookingRef } = req.query
    const start = checkIn ? new Date(checkIn) : new Date()
    start.setHours(0, 0, 0, 0)
    const end = checkOut ? new Date(checkOut) : new Date(start.getTime() + 24 * 60 * 60 * 1000)
    end.setHours(23, 59, 59, 999)

    const [rooms, overlappingBookings] = await Promise.all([
      Room.find().sort({ roomNumber: 1 }).lean(),
      Booking.find({
        status: { $in: ['CONFIRMED', 'CHECKED_IN', 'CHECKOUT_REQUESTED'] },
        ...(excludeBookingRef ? { bookingReference: { $ne: excludeBookingRef } } : {}),
        checkInDate: { $lt: end },
        checkOutDate: { $gt: start },
      })
        .select('room roomNumber bookingReference checkInDate checkOutDate status guestDetails.name')
        .lean(),
    ])

    const conflictMap = new Map()
    overlappingBookings.forEach((b) => {
      const key = String(b.roomNumber || '')
      if (!conflictMap.has(key)) conflictMap.set(key, b)
    })

    const results = rooms.map((r) => {
      const conflict = conflictMap.get(r.roomNumber)
      const isClean = !['OCCUPIED', 'DIRTY', 'CLEANING', 'MAINTENANCE'].includes(r.status)
      const isDateFree = !conflict
      let conflictReason = null
      if (!isClean) {
        conflictReason = `Room is ${r.status}`
      } else if (conflict) {
        const fromStr = new Date(conflict.checkInDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
        const toStr = new Date(conflict.checkOutDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
        conflictReason = `Booked ${fromStr} – ${toStr}`
      }

      return {
        roomNumber: r.roomNumber,
        name: r.name,
        locationId: r.locationId,
        city: r.city,
        roomType: r.roomType,
        baseNightlyRate: r.baseNightlyRate,
        status: r.status,
        isClean,
        isDateFree,
        canAssign: isClean && isDateFree,
        conflictReason,
      }
    })

    res.status(200).json({ success: true, data: results })
  } catch (err) {
    console.error('[Staff Availability Error]', err)
    res.status(500).json({ success: false, message: 'Failed to check room availability' })
  }
}

module.exports = {
  getDashboard,
  getRoomAvailability,
  checkInGuest,
  addFolioCharge,
  checkOutGuest,
  markNoShow,
  getShiftSummary,
  sendBookingReceiptEmail,
}
