// Sidebar navigation for each Rentel Rexx portal. Items may declare `roles` to hide them from others.
import {
  LayoutDashboard, CalendarClock, User, LifeBuoy, Star, Bell, Car, History, ClipboardList, Ticket, Gauge,
  Users, UserCog, Map, BarChart3, Settings, ScrollText, ShieldCheck, KeyRound, Server, CalendarDays, Activity, Truck, ListChecks,
} from 'lucide-react';

export const PORTALS = {
  account: {
    label: 'My Rentel Rexx',
    base: '/account',
    groups: [
      { items: [
        { to: '/account', label: 'Dashboard', icon: LayoutDashboard, end: true },
        { to: '/account/bookings', label: 'My bookings', icon: CalendarClock },
        { to: '/account/support', label: 'Support requests', icon: LifeBuoy },
        { to: '/account/feedback', label: 'Ratings & feedback', icon: Star },
        { to: '/account/notifications', label: 'Notifications', icon: Bell, badge: 'unread' },
        { to: '/account/profile', label: 'Profile', icon: User },
      ] },
    ],
  },
  driver: {
    label: 'Driver Portal',
    base: '/driver',
    groups: [
      { items: [
        { to: '/driver', label: 'Today', icon: Gauge, end: true },
        { to: '/driver/trips', label: 'My trips', icon: Car },
        { to: '/driver/history', label: 'Trip history', icon: History },
        { to: '/driver/notifications', label: 'Notifications', icon: Bell, badge: 'unread' },
        { to: '/driver/profile', label: 'Profile & vehicle', icon: User },
      ] },
    ],
  },
  support: {
    label: 'Support Portal',
    base: '/support',
    groups: [
      { items: [
        { to: '/support', label: 'Overview', icon: LayoutDashboard, end: true },
        { to: '/support/bookings', label: 'Booking monitoring', icon: ClipboardList },
        { to: '/support/tickets', label: 'Tickets', icon: Ticket, badge: 'openTickets' },
        { to: '/support/ratings', label: 'Ratings & quality', icon: Star },
        { to: '/support/notifications', label: 'Notifications', icon: Bell, badge: 'unread' },
      ] },
    ],
  },
  ops: {
    label: 'Operations',
    base: '/ops',
    groups: [
      { items: [
        { to: '/ops', label: 'Operations overview', icon: LayoutDashboard, end: true },
        { to: '/ops/bookings', label: 'Booking queue', icon: ListChecks, badge: 'pendingBookings' },
        { to: '/ops/schedule', label: 'Daily schedule', icon: CalendarDays },
        { to: '/ops/active', label: 'Active trips', icon: Activity },
        { to: '/ops/resources', label: 'Drivers & vehicles', icon: Truck },
        { to: '/ops/map', label: 'Fleet map (sample)', icon: Map },
        { to: '/ops/log', label: 'Assignment log', icon: ScrollText },
        { to: '/ops/notifications', label: 'Notifications', icon: Bell, badge: 'unread' },
      ] },
    ],
  },
  admin: {
    label: 'Admin',
    base: '/admin',
    groups: [
      { title: 'Operations', items: [
        { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
        { to: '/admin/bookings', label: 'Bookings', icon: CalendarClock, badge: 'pendingBookings' },
        { to: '/admin/fleet', label: 'Fleet & vehicles', icon: Car },
        { to: '/admin/gps', label: 'Fleet map (sample)', icon: Map },
      ] },
      { title: 'People', items: [
        { to: '/admin/customers', label: 'Customers', icon: Users },
        { to: '/admin/employees', label: 'Employees', icon: UserCog },
      ] },
      { title: 'Service quality', items: [
        { to: '/admin/tickets', label: 'Support tickets', icon: Ticket, badge: 'openTickets' },
        { to: '/admin/ratings', label: 'Ratings', icon: Star },
        { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
      ] },
      { title: 'Configuration', items: [
        { to: '/admin/settings', label: 'Website & booking settings', icon: Settings },
        { to: '/admin/activity', label: 'Activity log', icon: ScrollText },
        { to: '/admin/notifications', label: 'Notifications', icon: Bell, badge: 'unread' },
      ] },
      { title: 'Super admin', roles: ['superadmin'], items: [
        { to: '/admin/system/admins', label: 'Admin accounts', icon: ShieldCheck },
        { to: '/admin/system/roles', label: 'Roles & permissions', icon: KeyRound },
        { to: '/admin/system/settings', label: 'System settings', icon: Server },
      ] },
    ],
  },
};

/** Portals a super admin can jump between from the user menu. */
export const PORTAL_SWITCHER = [
  { to: '/admin', label: 'Admin portal', roles: ['admin', 'superadmin'] },
  { to: '/ops', label: 'Operations / dispatcher', roles: ['dispatcher', 'admin', 'superadmin'] },
  { to: '/support', label: 'Support portal', roles: ['support', 'admin', 'superadmin'] },
  { to: '/driver', label: 'Driver portal (preview)', roles: ['driver', 'superadmin'] },
];
