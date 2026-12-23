import React from 'react';
import { Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  UserCircle,
  CalendarDays,
  Inbox,
  Navigation,
  CheckCircle2,
  Wallet,
  Star,
  Bell,
  FileText,
  Settings,
} from 'lucide-react';
import DashboardShell from '../components/layout/DashboardShell';
import { useAuth } from '../context/AuthContext';
import { useDbSync } from '../hooks/useDbSync';
import { getDriverDashboardData } from '../services/driverService';

export default function DriverLayout() {
  const { user } = useAuth();
  useDbSync();

  const data = user ? getDriverDashboardData(user.id) : { notifications: [], bookings: [] };
  const unreadCount = data.notifications.filter((n) => !n.read).length;
  const pendingRequests = data.bookings.filter((b) => b.status === 'Pending').length;

  const navItems = [
    { to: '/driver/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/driver/profile', label: 'My Profile', icon: UserCircle },
    { to: '/driver/availability', label: 'Availability', icon: CalendarDays },
    { to: '/driver/requests', label: 'Booking Requests', icon: Inbox, badge: pendingRequests },
    { to: '/driver/upcoming', label: 'Upcoming Trips', icon: Navigation },
    { to: '/driver/completed', label: 'Completed Trips', icon: CheckCircle2 },
    { to: '/driver/earnings', label: 'Earnings', icon: Wallet },
    { to: '/driver/reviews', label: 'Reviews', icon: Star },
    { to: '/driver/notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
    { to: '/driver/documents', label: 'Documents', icon: FileText },
    { to: '/driver/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <DashboardShell
      portalLabel="Driver Portal"
      portalBadgeColor="bg-[#16A36A]/20 text-emerald-300"
      navItems={navItems}
      notificationsPath="/driver/notifications"
      profilePath="/driver/profile"
      unreadCount={unreadCount}
    >
      <Outlet />
    </DashboardShell>
  );
}
