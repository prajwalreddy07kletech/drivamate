import React from 'react';
import { Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  Search,
  CalendarCheck,
  Car,
  History,
  CreditCard,
  Star,
  Bell,
  UserCircle,
} from 'lucide-react';
import DashboardShell from '../components/layout/DashboardShell';
import { useAuth } from '../context/AuthContext';
import { useDbSync } from '../hooks/useDbSync';
import { getCustomerDashboardData } from '../services/customerService';

export default function CustomerLayout() {
  const { user } = useAuth();
  useDbSync();

  const data = user ? getCustomerDashboardData(user.id) : { notifications: [], bookings: [] };
  const unreadCount = data.notifications.filter((n) => !n.read).length;
  const activeBookingsCount = data.bookings.filter((b) =>
    ['Pending', 'Confirmed', 'Started'].includes(b.status)
  ).length;

  const navItems = [
    { to: '/customer/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/customer/find-drivers', label: 'Find Drivers', icon: Search },
    { to: '/customer/bookings', label: 'My Bookings', icon: CalendarCheck, badge: activeBookingsCount },
    { to: '/customer/vehicles', label: 'My Vehicles', icon: Car },
    { to: '/customer/history', label: 'Booking History', icon: History },
    { to: '/customer/payments', label: 'Payments', icon: CreditCard },
    { to: '/customer/reviews', label: 'Reviews', icon: Star },
    { to: '/customer/notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
    { to: '/customer/profile', label: 'My Profile', icon: UserCircle },
  ];

  return (
    <DashboardShell
      portalLabel="Customer Portal"
      portalBadgeColor="bg-[#FF8A3D]/20 text-[#FF8A3D]"
      navItems={navItems}
      notificationsPath="/customer/notifications"
      profilePath="/customer/profile"
      unreadCount={unreadCount}
    >
      <Outlet />
    </DashboardShell>
  );
}
