import React, { useState, useMemo } from 'react'
import { useToast } from '../../context/ToastContext'

export default function RoomPricing({
  rooms,
  onUpdateRate,
  onToggleMaintenance,
}) {
  const { showToast } = useToast()
  const [editingRoom, setEditingRoom] = useState(null)
  const [newRate, setNewRate] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [locationFilter, setLocationFilter] = useState('all')

  const filteredRooms = useMemo(() => {
    if (!locationFilter || locationFilter === 'all') return rooms
    return rooms.filter((r) => (r.locationId || 'sindh-coast') === locationFilter)
  }, [rooms, locationFilter])

  const handleStartEdit = (room) => {
    setEditingRoom(room.roomNumber)
    setNewRate(room.nightlyRate)
  }

  const handleSaveRate = async (roomNumber) => {
    const rateVal = Number(newRate)
    if (!rateVal || rateVal <= 0) {
      showToast({
        type: 'error',
        title: 'Invalid Price',
        message: 'Please specify a positive nightly rate in PKR.',
      })
      return
    }

    try {
      setIsSaving(true)
      await onUpdateRate(roomNumber, rateVal)
      showToast({
        type: 'success',
        title: 'Price Updated',
        message: `${roomNumber} nightly price set to PKR ${rateVal.toLocaleString()}.`,
      })
      setEditingRoom(null)
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Update Failed',
        message: err.message || 'Could not update room price.',
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleToggleMaintenance = async (room) => {
    try {
      await onToggleMaintenance(room.roomNumber)
      const nextMode = room.status === 'MAINTENANCE' ? 'Ready for Guests' : 'Under Maintenance'
      showToast({
        type: 'info',
        title: 'Room Status Changed',
        message: `${room.roomNumber} set to ${nextMode}.`,
      })
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Action Failed',
        message: err.message || 'Could not update maintenance status.',
      })
    }
  }

  return (
    <div className="bg-white border border-slate-200/90 rounded-[2px] shadow-xs overflow-hidden">
      <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-serif-grand text-xl text-slate-900">Room Rates &amp; Pricing</h3>
        </div>

        {/* Branch Filter Pills with zero scrollbars */}
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none no-scrollbar [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden text-xs font-mono shrink-0 max-w-full pb-1 sm:pb-0">
          {[
            { id: 'all', label: `All Branches (${rooms.length || 18})` },
            { id: 'sindh-coast', label: 'Sindh Coast' },
            { id: 'hunza', label: 'Hunza Valley' },
            { id: 'lahore', label: 'Lahore' },
            { id: 'murree', label: 'Murree' },
          ].map((loc) => (
            <button
              key={loc.id}
              type="button"
              onClick={() => setLocationFilter(loc.id)}
              className={`px-3 py-1.5 rounded-lg cursor-pointer uppercase text-[10px] font-bold transition-colors whitespace-nowrap shrink-0 ${
                locationFilter === loc.id
                  ? 'bg-slate-900 text-[#FFF0CA] shadow-2xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {loc.label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto scrollbar-none no-scrollbar [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <table className="w-full min-w-[720px] text-left text-xs font-mono">
          <thead className="bg-slate-50 border-b border-slate-200/80 text-[10px] text-slate-500 uppercase tracking-wider">
            <tr>
              <th className="py-3 px-5 whitespace-nowrap">Room / Suite</th>
              <th className="py-3 px-4 whitespace-nowrap">Tier</th>
              <th className="py-3 px-4 whitespace-nowrap">Price Per Night</th>
              <th className="py-3 px-4 whitespace-nowrap">Status</th>
              <th className="py-3 px-5 text-right whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredRooms.map((room) => {
              const isEditing = editingRoom === room.roomNumber

              return (
                <tr key={room.roomNumber} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-5 font-bold text-slate-900 whitespace-nowrap">
                    {room.name}
                    <span className="block text-[10px] text-slate-400 font-normal">
                      {room.roomNumber} &bull; {room.city || (room.locationId === 'hunza' ? 'Hunza Valley' : room.locationId === 'lahore' ? 'Lahore' : room.locationId === 'murree' ? 'Murree' : 'Sindh Coast')}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">{room.tier}</td>
                  <td className="py-3.5 px-4 font-bold text-slate-900 whitespace-nowrap">
                    {isEditing ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          required
                          min="1"
                          max="10000000"
                          value={newRate}
                          onChange={(e) => setNewRate(e.target.value)}
                          className="w-28 px-2 py-1 bg-white border border-slate-300 rounded-[2px] text-xs font-mono"
                          disabled={isSaving}
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveRate(room.roomNumber)}
                          disabled={isSaving}
                          className="px-3 py-1.5 bg-[#0E1201] hover:bg-slate-900 text-[#FFF0CA] text-xs font-semibold rounded-[2px] cursor-pointer disabled:opacity-50"
                        >
                          {isSaving ? '...' : 'Save'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingRoom(null)}
                          className="px-2 py-1 text-slate-400 hover:text-slate-700 text-sm cursor-pointer"
                        >
                          &times;
                        </button>
                      </div>
                    ) : (
                      <span>PKR {room.nightlyRate?.toLocaleString()}</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span
                      className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider whitespace-nowrap inline-block border ${
                        room.status === 'MAINTENANCE'
                          ? 'bg-rose-50 text-rose-900 border-rose-200/70'
                          : 'bg-emerald-50 text-emerald-950 border-emerald-200/70'
                      }`}
                    >
                      {room.status === 'MAINTENANCE' ? 'UNDER MAINTENANCE' : 'READY FOR GUESTS'}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-right whitespace-nowrap space-x-2">
                    <button
                      type="button"
                      onClick={() => handleStartEdit(room)}
                      className="px-2.5 py-1 text-[10px] uppercase font-bold tracking-wider border border-slate-200 hover:border-slate-900 rounded-[2px] transition-colors cursor-pointer text-slate-700"
                    >
                      Edit Price
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleMaintenance(room)}
                      className={`px-2.5 py-1 text-[10px] uppercase font-bold tracking-wider rounded-[2px] transition-colors cursor-pointer border ${
                        room.status === 'MAINTENANCE'
                          ? 'border-emerald-200 text-emerald-800 hover:bg-emerald-50'
                          : 'border-amber-200 text-amber-800 hover:bg-amber-50'
                      }`}
                    >
                      {room.status === 'MAINTENANCE' ? 'Mark Available' : 'Mark Maintenance'}
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
