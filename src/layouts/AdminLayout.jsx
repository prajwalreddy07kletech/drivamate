import React from 'react';
import { Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  IdCard,
  ShieldCheck,
  CalendarRange,
  CreditCard,
  MessageSquareWarning,
  BarChart3,
  Bell,
  Settings,
} from 'lucide-react';
import DashboardShell from '../components/layout/DashboardShell';
import { useDbSync } from '../hooks/useDbSync';
import { getAdminDashboardData } from '../services/adminService';

export default function AdminLayout() {
  useDbSync();
  const data = getAdminDashboardData();
  const unreadCount = data.notifications.filter((n) => !n.read).length;

  const navItems = [
    { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/admin/customers', label: 'Manage Customers', icon: Users },
    { to: '/admin/drivers', label: 'Manage Drivers', icon: IdCard },
    {
      to: '/admin/verification',
      label: 'Driver Verification',
      icon: ShieldCheck,
      badge: data.stats.pendingVerifications,
    },
    { to: '/admin/bookings', label: 'All Bookings', icon: CalendarRange },
    { to: '/admin/payments', label: 'Payments', icon: CreditCard },
    { to: '/admin/complaints', label: 'Complaints', icon: MessageSquareWarning },
    { to: '/admin/analytics', label: 'Reports & Analytics', icon: BarChart3 },
    { to: '/admin/notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
    { to: '/admin/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <DashboardShell
      portalLabel="Admin Control"
      portalBadgeColor="bg-blue-400/20 text-blue-200"
      navItems={navItems}
      notificationsPath="/admin/notifications"
      profilePath="/admin/settings"
      unreadCount={unreadCount}
    >
      <Outlet />
    </DashboardShell>
  );
}
