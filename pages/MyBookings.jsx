import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PageShell from '../layout/PageShell'
import { getErrorMessage, userApi } from '../src/lib/api'
import { useAuth } from '../src/context/AuthContext'

const formatTime = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

const statusClass = (status) => {
  switch (status) {
    case 'Upcoming':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200'
    case 'Active':
      return 'bg-blue-50 text-blue-700 border-blue-200'
    case 'Completed':
      return 'bg-gray-100 text-gray-600 border-gray-200'
    case 'Cancelled':
      return 'bg-red-50 text-red-600 border-red-200'
    default:
      return 'bg-gray-100 text-gray-600 border-gray-200'
  }
}

const MyBookings = () => {
  const navigate = useNavigate()
  const { isUser } = useAuth()
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [cancellingId, setCancellingId] = useState(null)
  const [message, setMessage] = useState('')

  const loadBookings = useCallback(async () => {
    const response = await userApi.getMyBookings()
    const rows = Array.isArray(response.data)
      ? response.data
      : response.data?.bookings || []
    setBookings(rows)
  }, [])

  useEffect(() => {
    if (!isUser) {
      navigate('/login', { replace: true })
      return
    }

    let cancelled = false
    ;(async () => {
      try {
        await loadBookings()
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err, 'Failed to load bookings'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [isUser, loadBookings, navigate])

  const handleCancel = async (booking) => {
    if (!booking?.id) return
    const ok = window.confirm(
      `Cancel booking ${booking.bookingId}? This will free the time slot.`,
    )
    if (!ok) return

    setCancellingId(booking.id)
    setError('')
    setMessage('')
    try {
      await userApi.cancelBooking(booking.id)
      setMessage(`${booking.bookingId} cancelled. Slot is free again.`)
      await loadBookings()
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to cancel booking'))
    } finally {
      setCancellingId(null)
    }
  }

  return (
    <PageShell title="My Bookings" wide>
      <div className="card rounded-2xl p-5 sm:p-6 mt-2">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
          <div>
            <h2 className="text-gray-900 font-semibold">Your charging sessions</h2>
            <p className="text-gray-500 text-sm mt-1">
              Cancel an upcoming booking to free that time slot for others.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/book/station')}
            className="btn-green rounded-xl px-4 py-2 text-sm font-semibold text-white"
          >
            Book a slot
          </button>
        </div>

        {error && <p className="err-text text-sm mb-4">{error}</p>}
        {message && !error && (
          <p className="text-green-600 text-sm mb-4 mono">{message}</p>
        )}

        {loading ? (
          <p className="text-gray-400 text-sm py-8 text-center">Loading bookings…</p>
        ) : bookings.length === 0 ? (
          <p className="text-gray-400 text-sm py-8 text-center">
            No bookings yet. Book a charging slot to get started.
          </p>
        ) : (
          <ul className="space-y-3">
            {bookings.map((booking) => {
              const canCancel = booking.status === 'Upcoming'
              return (
                <li
                  key={booking.id || booking.bookingId}
                  className="rounded-xl border border-gray-200 bg-white p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <p className="mono text-xs text-green-700 font-medium">
                          {booking.bookingId}
                        </p>
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${statusClass(booking.status)}`}
                        >
                          {booking.status}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-gray-900">
                        {booking.station || 'Station'} · {booking.charger || 'Charger'}
                      </p>
                      <p className="mono text-xs text-gray-500 mt-1">
                        {booking.bookingDate} · {formatTime(booking.startTime)} –{' '}
                        {formatTime(booking.endTime)}
                        {booking.totalMinutes ? ` · ${booking.totalMinutes} min` : ''}
                      </p>
                    </div>

                    {canCancel && (
                      <button
                        type="button"
                        disabled={cancellingId === booking.id}
                        onClick={() => handleCancel(booking)}
                        className="btn-cancel rounded-xl px-3 py-2 text-xs font-semibold disabled:opacity-60"
                      >
                        {cancellingId === booking.id ? 'Cancelling…' : 'Cancel'}
                      </button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </PageShell>
  )
}

export default MyBookings
