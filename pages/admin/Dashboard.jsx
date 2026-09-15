import { Link } from 'react-router-dom'
import {
  Activity,
  CalendarCheck,
  CircleCheck,
  CircleX,
  Clock3,
  PlugZap,
  Users,
  Zap,
} from 'lucide-react'
import { useNetwork } from '../../src/context/NetworkContext'
import StatCard from '../../components/admin/StatCard'
import BookingsByStationChart from '../../components/admin/BookingsByStationChart'
import ChargerUtilizationChart from '../../components/admin/ChargerUtilizationChart'
import { SkeletonDashboard } from '../../components/ui/skeleton-blocks'

const Dashboard = () => {
  const { dashboard, loading, error } = useNetwork()

  const stats = dashboard || {}

  if (loading && !dashboard) {
    return <SkeletonDashboard />
  }

  return (
    <div>
      <p className="mb-6 text-sm text-gray-500">
        Live overview of stations, chargers, users, and bookings.
      </p>

      {error && <p className="err-text mb-4 text-sm">{error}</p>}

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link to="/admin/network" className="block">
          <StatCard
            label="Stations"
            value={stats.totalStations ?? 0}
            sub="All stations"
            icon={Zap}
            accent
          />
        </Link>
        <Link to="/admin/network" className="block">
          <StatCard
            label="Chargers"
            value={stats.totalChargers ?? 0}
            sub="All chargers"
            icon={PlugZap}
          />
        </Link>
        <Link to="/admin/users" className="block">
          <StatCard
            label="Users"
            value={stats.totalUsers ?? 0}
            sub="Registered users"
            icon={Users}
          />
        </Link>
        <Link to="/admin/bookings" className="block">
          <StatCard
            label="Bookings"
            value={stats.totalBookings ?? 0}
            sub="All time"
            icon={CalendarCheck}
          />
        </Link>
      </div>

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link to="/admin/bookings?status=upcoming" className="block">
          <StatCard
            label="Upcoming"
            value={stats.upcomingBookings ?? 0}
            sub="Scheduled sessions"
            icon={Clock3}
          />
        </Link>
        <Link to="/admin/bookings?status=active" className="block">
          <StatCard
            label="Active bookings"
            value={stats.activeBookings ?? 0}
            sub="Live charging sessions"
            icon={Activity}
            accent
          />
        </Link>
        <Link to="/admin/bookings?status=completed" className="block">
          <StatCard
            label="Completed"
            value={stats.completedBookings ?? 0}
            sub="Finished sessions"
            icon={CircleCheck}
          />
        </Link>
        <Link to="/admin/bookings?status=cancelled" className="block">
          <StatCard
            label="Cancelled"
            value={stats.cancelledBookings ?? 0}
            sub="Cancelled bookings"
            icon={CircleX}
          />
        </Link>
      </div>

      <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <BookingsByStationChart />
        <ChargerUtilizationChart />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Link to="/admin/network" className="admin-quick-link rounded-xl p-5">
          <p className="font-semibold text-gray-900">Manage stations &amp; chargers</p>
          <p className="mt-1 text-xs text-gray-500">Add stations, chargers, and set availability</p>
        </Link>
        <Link to="/admin/reports" className="admin-quick-link rounded-xl p-5">
          <p className="font-semibold text-gray-900">View reports</p>
          <p className="mt-1 text-xs text-gray-500">Utilization, users, and exports</p>
        </Link>
      </div>
    </div>
  )
}

export default Dashboard
