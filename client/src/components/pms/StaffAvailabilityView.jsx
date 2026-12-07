import React, { useState, useEffect, useMemo } from 'react'
import { fetchStaffRoomAvailability } from '../../services/api'
import { useToast } from '../../context/ToastContext'

function toYMD(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/**
 * StaffAvailabilityView — One-Screen Room Date-Range Availability & Early Check-In
 *
 * Lets Front Desk inspect all rooms for any date range, see exact conflict reasons,
 * and reassign + early-check-in an arriving guest while preserving their 30% online advance.
 */
export default function StaffAvailabilityView({
  arrivals = [],
  onEarlyCheckIn,
  actorName = 'Front Desk Officer',
}) {
  const { showToast } = useToast()
  const todayStr = useMemo(() => toYMD(new Date()), [])
  const [selectedArrivalId, setSelectedArrivalId] = useState('')
  const [checkIn, setCheckIn] = useState(todayStr)
  const [checkOut, setCheckOut] = useState(() => toYMD(new Date(Date.now() + 2 * 24 * 60 * 60 * 1000)))
  const [locationFilter, setLocationFilter] = useState('ALL')
  const [rooms, setRooms] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [assigningRoom, setAssigningRoom] = useState('')

  const selectedArrival = useMemo(
    () => arrivals.find((a) => (a.id || a.bookingRef) === selectedArrivalId) || null,
    [arrivals, selectedArrivalId]
  )

  // Auto-adjust check-out date to match selected arrival's booked nights starting today
  useEffect(() => {
    if (!selectedArrival) return
    const nights = Math.max(1, Number(selectedArrival.nights) || 1)
    setCheckIn(todayStr)
    const outDate = new Date()
    outDate.setDate(outDate.getDate() + nights)
    setCheckOut(toYMD(outDate))
  }, [selectedArrival, todayStr])

  const loadAvailability = async () => {
    try {
      setIsLoading(true)
      const res = await fetchStaffRoomAvailability({
        checkIn,
        checkOut,
        excludeBookingRef: selectedArrival?.bookingRef || '',
      })
      setRooms(Array.isArray(res?.data) ? res.data : [])
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Availability Check Failed',
        message: err?.message || 'Could not load room availability.',
      })
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadAvailability()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkIn, checkOut, selectedArrival?.bookingRef])

  const filteredRooms = useMemo(() => {
    if (locationFilter === 'ALL') return rooms
    return rooms.filter((r) => r.locationId === locationFilter)
  }, [rooms, locationFilter])

  const availableCount = useMemo(
    () => filteredRooms.filter((r) => r.canAssign).length,
    [filteredRooms]
  )

  const handleAssignAndCheckIn = async (room) => {
    if (!selectedArrival || !onEarlyCheckIn) return
    try {
      setAssigningRoom(room.roomNumber)
      const ok = await onEarlyCheckIn(
        selectedArrival.id || selectedArrival.bookingRef,
        room.roomNumber,
        {
          earlyCheckIn: true,
          guest: selectedArrival.guest,
          guestName: selectedArrival.guest,
          guestPhone: selectedArrival.phone,
          guestEmail: selectedArrival.guestEmail,
          nights: selectedArrival.nights,
          totalValuation: selectedArrival.totalValuation,
          advancePaid: selectedArrival.advancePaid,
          actorName,
        }
      )
      if (ok) {
        showToast({
          type: 'success',
          title: 'Early Check-In Complete',
          message: `${selectedArrival.guest} checked into ${room.roomNumber}. 30% online advance preserved.`,
        })
        setSelectedArrivalId('')
        loadAvailability()
      }
    } finally {
      setAssigningRoom('')
    }
  }

  return (
    <div className="space-y-5">
      {/* Top Filter & Guest Selection Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-800 font-bold block">
              Front Desk &bull; Date-Range Matrix
            </span>
            <h2 className="font-serif-grand text-xl sm:text-2xl font-bold text-slate-900">
              Room Availability &amp; Early Check-In
            </h2>
          </div>
          <span className="px-3 py-1 bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-mono font-bold rounded-full self-start sm:self-auto">
            {availableCount} / {filteredRooms.length} Available &amp; Clean
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
          {/* Select Arriving Guest (optional) */}
          <div className="md:col-span-5">
            <label className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-bold block mb-1.5">
              Arriving Guest (Preserves 30% Online Advance)
            </label>
            <select
              value={selectedArrivalId}
              onChange={(e) => setSelectedArrivalId(e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-900 min-h-[44px]"
            >
              <option value="">-- Check Dates Only (No Guest Selected) --</option>
              {arrivals.map((a) => (
                <option key={a.id || a.bookingRef} value={a.id || a.bookingRef}>
                  {a.guest} ({a.bookingRef || a.id}) &bull; {a.roomNumber} &bull; {a.nights}N
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-bold block mb-1.5">
              Check-In
            </label>
            <input
              type="date"
              value={checkIn}
              min={todayStr}
              onChange={(e) => setCheckIn(e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-900 min-h-[44px]"
            />
          </div>

          <div className="md:col-span-2">
            <label className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-bold block mb-1.5">
              Check-Out
            </label>
            <input
              type="date"
              value={checkOut}
              min={checkIn}
              onChange={(e) => setCheckOut(e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-900 min-h-[44px]"
            />
          </div>

          <div className="md:col-span-3">
            <label className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-bold block mb-1.5">
              Branch
            </label>
            <select
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-900 min-h-[44px]"
            >
              <option value="ALL">All Branches</option>
              <option value="sindh-coast">Sindh Coast (Karachi)</option>
              <option value="hunza">Hunza Valley</option>
              <option value="lahore">Lahore</option>
              <option value="murree">Murree</option>
            </select>
          </div>
        </div>

        {/* Selected Guest Advance Credit Banner */}
        {selectedArrival && (
          <div className="p-3.5 bg-[#FAF8F5] border border-slate-200 rounded-lg flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
            <div>
              <span className="font-bold text-slate-900">{selectedArrival.guest}</span>
              <span className="text-slate-500 ml-2">
                Original: {selectedArrival.roomNumber} &bull; {selectedArrival.nights} Night(s)
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="px-2.5 py-1 bg-emerald-100 text-emerald-900 rounded font-bold">
                30% Advance Paid: PKR {(selectedArrival.advancePaid || 0).toLocaleString()}
              </span>
              <span className="text-slate-600">
                Total: PKR {(selectedArrival.totalValuation || 0).toLocaleString()}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Availability Matrix Grid */}
      {isLoading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-xs font-mono text-slate-500">
          Checking live room availability...
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredRooms.map((room) => (
            <div
              key={room.roomNumber}
              className={`border rounded-xl p-4 flex flex-col justify-between gap-3 transition-colors ${
                room.canAssign
                  ? 'bg-white border-emerald-200 shadow-2xs'
                  : 'bg-slate-50/80 border-slate-200 opacity-80'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-slate-900">
                    {room.roomNumber}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                      room.canAssign
                        ? 'bg-emerald-100 text-emerald-900'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {room.canAssign ? 'Available & Clean' : room.conflictReason || room.status}
                  </span>
                </div>
                <p className="text-sm font-semibold text-slate-900 truncate">{room.name}</p>
                <p className="text-[11px] font-mono text-slate-500">
                  {room.city} &bull; PKR {(room.baseNightlyRate || 0).toLocaleString()} / night
                </p>
              </div>

              {selectedArrival && (
                <button
                  type="button"
                  disabled={!room.canAssign || assigningRoom === room.roomNumber}
                  onClick={() => handleAssignAndCheckIn(room)}
                  className={`w-full py-2.5 rounded-lg text-[11px] font-mono font-bold uppercase tracking-wider transition-colors min-h-[40px] ${
                    room.canAssign
                      ? 'bg-[#0E1201] hover:bg-slate-900 text-[#FFF0CA] cursor-pointer'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {assigningRoom === room.roomNumber
                    ? 'Checking In...'
                    : room.canAssign
                      ? `Assign ${room.roomNumber} & Early Check-In`
                      : 'Unavailable'}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
