import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './routes/ProtectedRoute';

// Layouts
import PublicLayout from './layouts/PublicLayout';
import CustomerLayout from './layouts/CustomerLayout';
import DriverLayout from './layouts/DriverLayout';
import AdminLayout from './layouts/AdminLayout';

// Public & Auth Pages
import HomePage from './pages/public/HomePage';
import AboutPage from './pages/public/AboutPage';
import ContactPage from './pages/public/ContactPage';
import HowItWorksPage from './pages/public/HowItWorksPage';
import PublicFindDriversPage from './pages/public/PublicFindDriversPage';
import NotFoundPage from './pages/public/NotFoundPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

// Customer Portal Pages
import CustomerDashboard from './pages/customer/CustomerDashboard';
import FindDriversPage from './pages/customer/FindDriversPage';
import DriverProfilePage from './pages/customer/DriverProfilePage';
import CompareDriversPage from './pages/customer/CompareDriversPage';
import BookingFormPage from './pages/customer/BookingFormPage';
import MyVehiclesPage from './pages/customer/MyVehiclesPage';
import MyBookingsPage from './pages/customer/MyBookingsPage';
import BookingHistoryPage from './pages/customer/BookingHistoryPage';
import CustomerPaymentsPage from './pages/customer/CustomerPaymentsPage';
import CustomerReviewsPage from './pages/customer/CustomerReviewsPage';
import CustomerNotificationsPage from './pages/customer/CustomerNotificationsPage';
import CustomerProfilePage from './pages/customer/CustomerProfilePage';

// Driver Portal Pages
import DriverDashboard from './pages/driver/DriverDashboard';
import DriverOwnProfilePage from './pages/driver/DriverProfilePage';
import DriverDocumentsPage from './pages/driver/DriverDocumentsPage';
import DriverAvailabilityPage from './pages/driver/DriverAvailabilityPage';
import BookingRequestsPage from './pages/driver/BookingRequestsPage';
import UpcomingTripsPage from './pages/driver/UpcomingTripsPage';
import CompletedTripsPage from './pages/driver/CompletedTripsPage';
import DriverEarningsPage from './pages/driver/DriverEarningsPage';
import DriverReviewsPage from './pages/driver/DriverReviewsPage';
import DriverNotificationsPage from './pages/driver/DriverNotificationsPage';
import DriverSettingsPage from './pages/driver/DriverSettingsPage';

// Admin Dashboard Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import ManageCustomersPage from './pages/admin/ManageCustomersPage';
import ManageDriversPage from './pages/admin/ManageDriversPage';
import DriverVerificationPage from './pages/admin/DriverVerificationPage';
import AllBookingsPage from './pages/admin/AllBookingsPage';
import AdminPaymentsPage from './pages/admin/AdminPaymentsPage';
import ComplaintsPage from './pages/admin/ComplaintsPage';
import ReportsAnalyticsPage from './pages/admin/ReportsAnalyticsPage';
import AdminNotificationsPage from './pages/admin/AdminNotificationsPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            {/* Public Website & Auth */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/how-it-works" element={<HowItWorksPage />} />
              <Route path="/find-drivers" element={<PublicFindDriversPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>

            {/* Customer Portal */}
            <Route element={<ProtectedRoute allowedRoles={['customer']} />}>
              <Route path="/customer" element={<CustomerLayout />}>
                <Route index element={<Navigate to="dashboard" replace />} />
                <Route path="dashboard" element={<CustomerDashboard />} />
                <Route path="find-drivers" element={<FindDriversPage />} />
                <Route path="drivers/:driverId" element={<DriverProfilePage />} />
                <Route path="compare" element={<CompareDriversPage />} />
                <Route path="book/:driverId" element={<BookingFormPage />} />
                <Route path="vehicles" element={<MyVehiclesPage />} />
                <Route path="bookings" element={<MyBookingsPage />} />
                <Route path="history" element={<BookingHistoryPage />} />
                <Route path="payments" element={<CustomerPaymentsPage />} />
                <Route path="reviews" element={<CustomerReviewsPage />} />
                <Route path="notifications" element={<CustomerNotificationsPage />} />
                <Route path="profile" element={<CustomerProfilePage />} />
              </Route>
            </Route>

            {/* Driver Portal */}
            <Route element={<ProtectedRoute allowedRoles={['driver']} />}>
              <Route path="/driver" element={<DriverLayout />}>
                <Route index element={<Navigate to="dashboard" replace />} />
                <Route path="dashboard" element={<DriverDashboard />} />
                <Route path="profile" element={<DriverOwnProfilePage />} />
                <Route path="documents" element={<DriverDocumentsPage />} />
                <Route path="availability" element={<DriverAvailabilityPage />} />
                <Route path="requests" element={<BookingRequestsPage />} />
                <Route path="upcoming" element={<UpcomingTripsPage />} />
                <Route path="completed" element={<CompletedTripsPage />} />
                <Route path="earnings" element={<DriverEarningsPage />} />
                <Route path="reviews" element={<DriverReviewsPage />} />
                <Route path="notifications" element={<DriverNotificationsPage />} />
                <Route path="settings" element={<DriverSettingsPage />} />
              </Route>
            </Route>

            {/* Admin Dashboard */}
            <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<Navigate to="dashboard" replace />} />
                <Route path="dashboard" element={<AdminDashboard />} />
                <Route path="customers" element={<ManageCustomersPage />} />
                <Route path="drivers" element={<ManageDriversPage />} />
                <Route path="verification" element={<DriverVerificationPage />} />
                <Route path="bookings" element={<AllBookingsPage />} />
                <Route path="payments" element={<AdminPaymentsPage />} />
                <Route path="complaints" element={<ComplaintsPage />} />
                <Route path="analytics" element={<ReportsAnalyticsPage />} />
                <Route path="notifications" element={<AdminNotificationsPage />} />
                <Route path="settings" element={<AdminSettingsPage />} />
              </Route>
            </Route>

            {/* Fallback */}
            <Route element={<PublicLayout />}>
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
