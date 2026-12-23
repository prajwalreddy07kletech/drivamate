import React from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  IdCard,
  ShieldCheck,
  Users,
  XCircle,
  ArrowRight,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import Avatar from '../../components/common/Avatar';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import { useDbSync } from '../../hooks/useDbSync';
import {
  getAdminDashboardData,
  getAdminSyncStatus,
  retryAdminSync,
} from '../../services/adminService';
import { formatCurrency, formatDate } from '../../utils/formatters';

export default function AdminDashboard() {
  useDbSync();
  const { stats, customers, drivers, bookings, monthlySeries } = getAdminDashboardData();
  const syncState = getAdminSyncStatus();

  if (!syncState.hasLoaded && syncState.loading) {
    return <LoadingSpinner label="Loading platform telemetry..." />;
  }

  if (syncState.error && drivers.length === 0 && customers.length === 0) {
    return <ErrorBanner message={syncState.error} onRetry={retryAdminSync} />;
  }

  const pendingDrivers = drivers.filter((d) => d.verificationStatus === 'Pending Verification');

  const recentRegistrations = [
    ...customers.map((c) => ({ ...c, type: 'Customer' })),
    ...drivers.map((d) => ({ ...d, type: 'Driver' })),
  ]
    .sort((a, b) => new Date(b.joinedDate) - new Date(a.joinedDate))
    .slice(0, 5);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="rounded-3xl bg-[#101B35] text-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-lg">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#FF8A3D]">
            Administrator Control Center
          </span>
          <h1 className="text-2xl sm:text-3xl font-display font-extrabold mt-1">
            DriveMate Platform Overview
          </h1>
          <p className="text-sm text-slate-300 mt-1">
            Monitor driver verifications, active bookings, customer accounts, and platform revenue.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/admin/verification"
            className="px-4 py-2.5 rounded-xl bg-[#FF8A3D] hover:bg-[#F07120] text-white text-xs font-semibold inline-flex items-center gap-2"
          >
            <ShieldCheck className="w-4 h-4" />
            Review Verifications ({stats.pendingVerifications})
          </Link>
          <Link
            to="/admin/analytics"
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold"
          >
            Full Analytics
          </Link>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Customers" value={stats.totalCustomers} icon={Users} accent="navy" />
        <StatCard title="Total Drivers" value={stats.totalDrivers} icon={IdCard} accent="navy" />
        <StatCard title="Approved Drivers" value={stats.approvedDrivers} icon={ShieldCheck} accent="success" />
        <StatCard title="Pending Verifications" value={stats.pendingVerifications} icon={Clock} accent="orange" />
        <StatCard title="Total Bookings" value={stats.totalBookings} icon={CalendarCheck} accent="navy" />
        <StatCard title="Completed Bookings" value={stats.completedBookings} icon={CheckCircle2} accent="success" />
        <StatCard title="Cancelled Bookings" value={stats.cancelledBookings} icon={XCircle} accent="danger" />
        <StatCard
          title="Simulated Revenue"
          value={formatCurrency(stats.totalRevenue)}
          icon={CheckCircle2}
          accent="orange"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <h2 className="text-base font-bold text-[#101B35] mb-4">Booking Analytics (6 Months)</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#778196' }} />
                <YAxis tick={{ fontSize: 12, fill: '#778196' }} />
                <Tooltip />
                <Bar dataKey="bookings" name="Bookings" fill="#101B35" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <h2 className="text-base font-bold text-[#101B35] mb-4">User Registrations Trend</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#778196' }} />
                <YAxis tick={{ fontSize: 12, fill: '#778196' }} />
                <Tooltip />
                <Line type="monotone" dataKey="customers" name="Customers" stroke="#FF8A3D" strokeWidth={2.5} />
                <Line type="monotone" dataKey="drivers" name="Drivers" stroke="#16A36A" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Pending Verifications, Recent Bookings, Recent Registrations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#101B35]">Pending Driver Verifications</h2>
            <Link to="/admin/verification" className="text-xs font-semibold text-[#FF8A3D] inline-flex items-center gap-1">
              Verify <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {pendingDrivers.length === 0 ? (
            <p className="text-xs text-[#778196] py-6 text-center">All driver requests processed!</p>
          ) : (
            <div className="space-y-3">
              {pendingDrivers.map((d) => (
                <div key={d.id} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar name={d.name} size="sm" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#101B35] truncate">{d.name}</p>
                      <p className="text-[11px] text-[#778196] truncate">{d.city} • {d.experience} yrs</p>
                    </div>
                  </div>
                  <Link
                    to="/admin/verification"
                    className="px-3 py-1.5 rounded-lg bg-[#101B35] text-white text-[11px] font-semibold shrink-0"
                  >
                    Inspect
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#101B35]">Recent Bookings</h2>
            <Link to="/admin/bookings" className="text-xs font-semibold text-[#FF8A3D] inline-flex items-center gap-1">
              All <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="space-y-3">
            {bookings.slice(0, 4).map((b) => (
              <div key={b.id} className="p-3 rounded-xl border border-slate-100 bg-[#F7F8FC] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#101B35] truncate">
                    {b.id} • {b.customerName}
                  </p>
                  <p className="text-[11px] text-[#778196] truncate">
                    Driver: {b.driverName} • {formatDate(b.pickupDate)}
                  </p>
                </div>
                <StatusBadge status={b.status} />
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <h2 className="text-base font-bold text-[#101B35] mb-4">Recent Registrations</h2>
          <div className="space-y-3">
            {recentRegistrations.map((u) => (
              <div key={u.id} className="p-3 rounded-xl border border-slate-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Avatar name={u.name} size="sm" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#101B35] truncate">{u.name}</p>
                    <p className="text-[11px] text-[#778196] truncate">{u.type} • {u.city}</p>
                  </div>
                </div>
                <span className="text-[11px] text-[#778196] shrink-0">{formatDate(u.joinedDate)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
