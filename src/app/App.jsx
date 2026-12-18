import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ToastProvider, LoadingBlock } from '../components/ui';
import PortalLayout from './PortalLayout';
import { RequireRole, RedirectIfSignedIn, NotFound } from './guards';
import NotificationsPage from '../features/shared/NotificationsPage';

// Public website + booking (eager — first paint)
import PublicLayout from '../features/public-site/PublicLayout';
import HomePage from '../features/public-site/HomePage';

const L = (f) => lazy(f);
const FleetPage = L(() => import('../features/public-site/FleetPage'));
const ServicesPage = L(() => import('../features/public-site/ServicesPage'));
const HowItWorksPage = L(() => import('../features/public-site/HowItWorksPage'));
const AboutPage = L(() => import('../features/public-site/AboutPage'));
const ContactPage = L(() => import('../features/public-site/ContactPage'));
const FaqPage = L(() => import('../features/public-site/FaqPage'));
const PrivacyPage = L(() => import('../features/public-site/PrivacyPage'));
const TermsPage = L(() => import('../features/public-site/TermsPage'));
const BookingPage = L(() => import('../features/booking/BookingPage'));
const BookingConfirmationPage = L(() => import('../features/booking/BookingConfirmationPage'));

// Auth
const SignInPage = L(() => import('../features/auth/SignInPage'));
const RegisterPage = L(() => import('../features/auth/RegisterPage'));
const StaffSignInPage = L(() => import('../features/auth/StaffSignInPage'));

// Customer
const CustomerDashboard = L(() => import('../features/customer/CustomerDashboard'));
const CustomerBookings = L(() => import('../features/customer/CustomerBookings'));
const CustomerBookingDetail = L(() => import('../features/customer/CustomerBookingDetail'));
const CustomerProfile = L(() => import('../features/customer/CustomerProfile'));
const CustomerSupport = L(() => import('../features/customer/CustomerSupport'));
const CustomerSupportDetail = L(() => import('../features/customer/CustomerSupportDetail'));
const CustomerFeedback = L(() => import('../features/customer/CustomerFeedback'));

// Driver
const DriverHome = L(() => import('../features/driver/DriverHome'));
const DriverTrips = L(() => import('../features/driver/DriverTrips'));
const DriverTripDetail = L(() => import('../features/driver/DriverTripDetail'));
const DriverHistory = L(() => import('../features/driver/DriverHistory'));
const DriverProfile = L(() => import('../features/driver/DriverProfile'));

// Support
const SupportOverview = L(() => import('../features/support/SupportOverview'));
const SupportBookings = L(() => import('../features/support/SupportBookings'));
const SupportBookingDetail = L(() => import('../features/support/SupportBookingDetail'));
const SupportTickets = L(() => import('../features/support/SupportTickets'));
const SupportTicketDetail = L(() => import('../features/support/SupportTicketDetail'));
const SupportRatings = L(() => import('../features/support/SupportRatings'));

// Dispatcher / operations
const OpsOverview = L(() => import('../features/dispatch/OpsOverview'));
const OpsBookings = L(() => import('../features/dispatch/OpsBookings'));
const OpsSchedule = L(() => import('../features/dispatch/OpsSchedule'));
const OpsActiveTrips = L(() => import('../features/dispatch/OpsActiveTrips'));
const OpsResources = L(() => import('../features/dispatch/OpsResources'));
const OpsAssignmentLog = L(() => import('../features/dispatch/OpsAssignmentLog'));

// Admin + super admin
const AdminOverview = L(() => import('../features/admin/AdminOverview'));
const AdminBookings = L(() => import('../features/admin/AdminBookings'));
const AdminBookingDetail = L(() => import('../features/admin/AdminBookingDetail'));
const AdminNewBooking = L(() => import('../features/admin/AdminNewBooking'));
const AdminCustomers = L(() => import('../features/admin/AdminCustomers'));
const AdminCustomerDetail = L(() => import('../features/admin/AdminCustomerDetail'));
const AdminEmployees = L(() => import('../features/admin/AdminEmployees'));
const AdminEmployeeDetail = L(() => import('../features/admin/AdminEmployeeDetail'));
const AdminFleet = L(() => import('../features/admin/AdminFleet'));
const AdminVehicleDetail = L(() => import('../features/admin/AdminVehicleDetail'));
const AdminGps = L(() => import('../features/admin/AdminGps'));
const AdminReports = L(() => import('../features/admin/AdminReports'));
const AdminSettings = L(() => import('../features/admin/AdminSettings'));
const AdminActivity = L(() => import('../features/admin/AdminActivity'));
const SystemAdmins = L(() => import('../features/admin/SystemAdmins'));
const SystemRoles = L(() => import('../features/admin/SystemRoles'));
const SystemSettings = L(() => import('../features/admin/SystemSettings'));

const portal = (name, children) => (
  <RequireRole portal={name}>
    <PortalLayout portal={name} />
  </RequireRole>
);

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <Suspense fallback={<LoadingBlock />}>
          <Routes>
            {/* Public Rentel Rexx website */}
            <Route element={<PublicLayout />}>
              <Route index element={<HomePage />} />
              <Route path="fleet" element={<FleetPage />} />
              <Route path="services" element={<ServicesPage />} />
              <Route path="how-it-works" element={<HowItWorksPage />} />
              <Route path="about" element={<AboutPage />} />
              <Route path="contact" element={<ContactPage />} />
              <Route path="faqs" element={<FaqPage />} />
              <Route path="privacy" element={<PrivacyPage />} />
              <Route path="terms" element={<TermsPage />} />
              <Route path="book" element={<BookingPage />} />
              <Route path="book/confirmation/:ref" element={<BookingConfirmationPage />} />
            </Route>

            {/* Sign-in */}
            <Route path="signin" element={<RedirectIfSignedIn><SignInPage /></RedirectIfSignedIn>} />
            <Route path="register" element={<RedirectIfSignedIn><RegisterPage /></RedirectIfSignedIn>} />
            <Route path="staff/signin" element={<RedirectIfSignedIn><StaffSignInPage /></RedirectIfSignedIn>} />

            {/* Customer portal */}
            <Route path="account" element={portal('account')}>
              <Route index element={<CustomerDashboard />} />
              <Route path="bookings" element={<CustomerBookings />} />
              <Route path="bookings/:id" element={<CustomerBookingDetail />} />
              <Route path="support" element={<CustomerSupport />} />
              <Route path="support/:id" element={<CustomerSupportDetail />} />
              <Route path="feedback" element={<CustomerFeedback />} />
              <Route path="profile" element={<CustomerProfile />} />
              <Route path="notifications" element={<NotificationsPage />} />
            </Route>

            {/* Driver portal */}
            <Route path="driver" element={portal('driver')}>
              <Route index element={<DriverHome />} />
              <Route path="trips" element={<DriverTrips />} />
              <Route path="trips/:id" element={<DriverTripDetail />} />
              <Route path="history" element={<DriverHistory />} />
              <Route path="profile" element={<DriverProfile />} />
              <Route path="notifications" element={<NotificationsPage />} />
            </Route>

            {/* Support portal */}
            <Route path="support" element={portal('support')}>
              <Route index element={<SupportOverview />} />
              <Route path="bookings" element={<SupportBookings />} />
              <Route path="bookings/:id" element={<SupportBookingDetail />} />
              <Route path="tickets" element={<SupportTickets />} />
              <Route path="tickets/:id" element={<SupportTicketDetail />} />
              <Route path="ratings" element={<SupportRatings />} />
              <Route path="notifications" element={<NotificationsPage />} />
            </Route>

            {/* Dispatcher / operations portal */}
            <Route path="ops" element={portal('ops')}>
              <Route index element={<OpsOverview />} />
              <Route path="bookings" element={<OpsBookings />} />
              <Route path="bookings/:id" element={<AdminBookingDetail />} />
              <Route path="schedule" element={<OpsSchedule />} />
              <Route path="active" element={<OpsActiveTrips />} />
              <Route path="resources" element={<OpsResources />} />
              <Route path="map" element={<AdminGps />} />
              <Route path="log" element={<OpsAssignmentLog />} />
              <Route path="notifications" element={<NotificationsPage />} />
            </Route>

            {/* Admin + super admin */}
            <Route path="admin" element={portal('admin')}>
              <Route index element={<AdminOverview />} />
              <Route path="bookings" element={<AdminBookings />} />
              <Route path="bookings/new" element={<AdminNewBooking />} />
              <Route path="bookings/:id" element={<AdminBookingDetail />} />
              <Route path="customers" element={<AdminCustomers />} />
              <Route path="customers/:id" element={<AdminCustomerDetail />} />
              <Route path="employees" element={<AdminEmployees />} />
              <Route path="employees/:id" element={<AdminEmployeeDetail />} />
              <Route path="fleet" element={<AdminFleet />} />
              <Route path="fleet/:id" element={<AdminVehicleDetail />} />
              <Route path="gps" element={<AdminGps />} />
              <Route path="tickets" element={<SupportTickets />} />
              <Route path="tickets/:id" element={<SupportTicketDetail />} />
              <Route path="ratings" element={<SupportRatings />} />
              <Route path="reports" element={<AdminReports />} />
              <Route path="settings" element={<AdminSettings />} />
              <Route path="activity" element={<AdminActivity />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="system/admins" element={<RequireRole portal="system"><SystemAdmins /></RequireRole>} />
              <Route path="system/roles" element={<RequireRole portal="system"><SystemRoles /></RequireRole>} />
              <Route path="system/settings" element={<RequireRole portal="system"><SystemSettings /></RequireRole>} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </ToastProvider>
    </BrowserRouter>
  );
}
