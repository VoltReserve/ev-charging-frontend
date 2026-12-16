import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useNetwork } from '../../src/context/NetworkContext'
import { adminApi, getErrorMessage, unwrapList } from '../../src/lib/api'
import StatCard from '../../components/admin/StatCard'
import { SkeletonStatCard, SkeletonTable } from '../../components/ui/skeleton-blocks'

const formatTime = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

const STATUS_TABS = {
  upcoming: {
    title: 'Upcoming bookings',
    empty: 'No upcoming bookings.',
    hint: 'Sessions scheduled for later. Cancel to free the slot.',
  },
  active: {
    title: 'Active bookings',
    empty: 'No live charging sessions.',
    hint: 'Sessions that are charging right now. Cancel to free the slot.',
  },
  completed: {
    title: 'Completed bookings',
    empty: 'No completed bookings.',
    hint: 'Finished charging sessions.',
  },
  cancelled: {
    title: 'Cancelled bookings',
    empty: 'No cancelled bookings.',
    hint: 'Bookings cancelled by users or admins.',
  },
}

const BookingTable = ({ rows, empty, canCancel, cancellingId, onCancel }) => (
  <div className="admin-table-scroll rounded-xl">
    <div className="admin-table-wrap min-w-[820px]">
      <table className="admin-table w-full text-sm">
        <thead>
          <tr>
            <th>Ref</th>
            <th>User</th>
            <th>Mobile</th>
            <th>Station</th>
            <th>Charger</th>
            <th>Date</th>
            <th>Time</th>
            <th>Status</th>
            {canCancel && <th>Action</th>}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td
                colSpan={canCancel ? 9 : 8}
                className="text-center text-gray-400 py-8"
              >
                {empty}
              </td>
            </tr>
          )}
          {rows.map((row) => (
            <tr key={row.id || row.bookingId}>
              <td className="mono text-xs text-green-700">{row.bookingId}</td>
              <td>{row.user || '—'}</td>
              <td className="mono text-xs">{row.mobile || '—'}</td>
              <td>{row.station || '—'}</td>
              <td className="mono text-xs">{row.charger || '—'}</td>
              <td className="mono text-xs">{row.bookingDate || '—'}</td>
              <td className="mono text-xs">
                {formatTime(row.startTime)} – {formatTime(row.endTime)}
              </td>
              <td>
                <span className="admin-badge">{row.status || '—'}</span>
              </td>
              {canCancel && (
                <td>
                  <button
                    type="button"
                    disabled={!row.id || cancellingId === row.id}
                    onClick={() => onCancel(row)}
                    className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                  >
                    {cancellingId === row.id ? 'Cancelling…' : 'Cancel'}
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
)

const Bookings = () => {
  const { dashboard } = useNetwork()
  const [searchParams] = useSearchParams()
  const statusParam = searchParams.get('status')
  const selectedStatus = STATUS_TABS[statusParam] ? statusParam : 'active'

  const [upcoming, setUpcoming] = useState([])
  const [active, setActive] = useState([])
  const [completed, setCompleted] = useState([])
  const [cancelled, setCancelled] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [cancellingId, setCancellingId] = useState(null)

  const loadBookings = useCallback(async () => {
    const [upcomingRes, activeRes, completedRes, cancelledRes] = await Promise.all([
      adminApi.getUpcomingBookings(),
      adminApi.getActiveBookings(),
      adminApi.getCompletedBookings(),
      adminApi.getCancelledBookings(),
    ])
    setUpcoming(unwrapList(upcomingRes.data, ['bookings']))
    setActive(unwrapList(activeRes.data, ['bookings']))
    setCompleted(unwrapList(completedRes.data, ['bookings']))
    setCancelled(unwrapList(cancelledRes.data, ['bookings']))
  }, [])

  useEffect(() => {
    let cancelledRequest = false
    ;(async () => {
      try {
        await loadBookings()
      } catch (err) {
        if (!cancelledRequest) setError(getErrorMessage(err, 'Failed to load bookings'))
      } finally {
        if (!cancelledRequest) setLoading(false)
      }
    })()
    return () => {
      cancelledRequest = true
    }
  }, [loadBookings])

  const handleCancel = async (row) => {
    if (!row?.id) return
    const ok = window.confirm(
      `Cancel ${row.bookingId} for ${row.user || 'user'}? This frees the time slot.`,
    )
    if (!ok) return

    setCancellingId(row.id)
    setError('')
    setMessage('')
    try {
      await adminApi.cancelBooking(row.id)
      setMessage(`${row.bookingId} cancelled. Time slot is free.`)
      await loadBookings()
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to cancel booking'))
    } finally {
      setCancellingId(null)
    }
  }

  const lists = { upcoming, active, completed, cancelled }
  const tab = STATUS_TABS[selectedStatus]
  const rows = lists[selectedStatus]
  const canCancel = selectedStatus === 'upcoming' || selectedStatus === 'active'
  const cardClass = (status) =>
    selectedStatus === status ? 'ring-2 ring-green-500/40' : ''

  return (
    <div>
      <p className="text-gray-500 text-sm mb-6">
        Click a card to view the full booking list for that status. Cancel upcoming or
        active bookings to free the slot.
      </p>

      {error && <p className="err-text text-sm mb-4">{error}</p>}
      {message && !error && (
        <p className="text-green-600 text-sm mb-4 mono">{message}</p>
      )}

      {loading ? (
        <>
          <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <SkeletonStatCard />
            <SkeletonStatCard />
            <SkeletonStatCard />
            <SkeletonStatCard />
          </div>
          <SkeletonTable rows={6} cols={9} />
        </>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <Link to="/admin/bookings?status=upcoming" className="block">
              <StatCard
                label="Upcoming"
                value={dashboard?.upcomingBookings ?? upcoming.length}
                sub="Scheduled sessions"
                className={cardClass('upcoming')}
              />
            </Link>
            <Link to="/admin/bookings?status=active" className="block">
              <StatCard
                label="Active bookings"
                value={dashboard?.activeBookings ?? active.length}
                sub="Live charging sessions"
                accent
                className={cardClass('active')}
              />
            </Link>
            <Link to="/admin/bookings?status=completed" className="block">
              <StatCard
                label="Completed"
                value={dashboard?.completedBookings ?? completed.length}
                sub="Finished sessions"
                className={cardClass('completed')}
              />
            </Link>
            <Link to="/admin/bookings?status=cancelled" className="block">
              <StatCard
                label="Cancelled"
                value={dashboard?.cancelledBookings ?? cancelled.length}
                sub="Cancelled bookings"
                className={cardClass('cancelled')}
              />
            </Link>
          </div>

          <h2 className="text-gray-900 font-semibold mb-1">{tab.title}</h2>
          <p className="text-gray-500 text-sm mb-4">{tab.hint}</p>
          <BookingTable
            rows={rows}
            empty={tab.empty}
            canCancel={canCancel}
            cancellingId={cancellingId}
            onCancel={handleCancel}
          />
        </>
      )}
    </div>
  )
}

export default Bookings
