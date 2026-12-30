import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  Award,
  Bell,
  BookOpen,
  Bot,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  NotebookPen,
  Settings,
  Target,
  Trophy,
  Users,
  Video,
  X
} from 'lucide-react';
import { toast } from 'sonner';
import apiClient from '../../api/axios';
import { clearCredentials } from '../../features/auth/authSlice';

const NAV_BY_ROLE = {
  student: [
    { to: '/student/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/student/courses', label: 'My Learning', icon: BookOpen },
    { to: '/student/doubts', label: 'AI Doubt Solver', icon: Bot },
    { to: '/student/notes', label: 'My Notes', icon: NotebookPen },
    { to: '/student/goals', label: 'Study Goals', icon: Target },
    { to: '/student/chat', label: 'Course Captain', icon: MessageSquare },
    { to: '/exams', label: 'Examinations', icon: ClipboardCheck },
    { to: '/compete', label: 'Competitions', icon: Trophy },
    { to: '/live', label: 'Live Classes', icon: Video },
    { to: '/community', label: 'Community', icon: Users },
    { to: '/student/profile', label: 'My Profile', icon: Award }
  ],
  tutor: [
    { to: '/tutor/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/tutor/students', label: 'My Students', icon: Users },
    { to: '/tutor/doubts', label: 'Doubt Management', icon: Bot },
    { to: '/tutor/chat', label: 'Messages', icon: MessageSquare },
    { to: '/tutor/sessions', label: 'Live Lectures', icon: Video },
    { to: '/community', label: 'Community', icon: BookOpen }
  ],
  admin: [
    { to: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/admin/users', label: 'Users & Tutors', icon: Users },
    { to: '/admin/academics', label: 'Academics CMS', icon: BookOpen },
    { to: '/admin/questions', label: 'Question Bank', icon: ClipboardCheck },
    { to: '/admin/moderation', label: 'Moderation', icon: Settings },
    { to: '/community', label: 'Community', icon: MessageSquare }
  ]
};

export default function DashboardLayout() {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);

  const navItems = NAV_BY_ROLE[user?.role] || [];
  const dashboardHome =
    user?.role === 'admin'
      ? '/admin/dashboard'
      : user?.role === 'tutor'
        ? '/tutor/dashboard'
        : '/student/dashboard';

  const isExamScreen = location.pathname.startsWith('/exams/');

  useEffect(() => {
    apiClient
      .get('/notifications')
      .then((res) => {
        setNotifications(res.data?.data?.notifications || []);
        setUnreadCount(res.data?.data?.unreadCount || 0);
      })
      .catch(() => {});
  }, []);

  async function handleLogout() {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // ignore
    }
    dispatch(clearCredentials());
    toast.success('Signed out of EduCare');
    navigate('/login');
  }

  async function markAllRead() {
    await apiClient.put('/notifications/read-all');
    setUnreadCount(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }

  return (
    <div className="flex min-h-screen bg-[#090B18] text-[#F8FAFC]">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-white/10 bg-[#101426]/95 backdrop-blur-xl transition-all duration-300 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } ${collapsed ? 'w-20' : 'w-64'}`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          <Link to={dashboardHome} className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#38BDF8] text-white shadow-lg shadow-[#8B5CF6]/25">
              <GraduationCap className="h-5 w-5" />
            </div>
            {!collapsed && <span className="font-display text-lg font-bold tracking-tight text-white">EduCare</span>}
          </Link>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-[#A1A1B5]">
            <X className="h-5 w-5" />
          </button>
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="hidden lg:flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-[#171C32] text-[#A1A1B5] hover:text-white"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to || (item.to !== '/' && location.pathname.startsWith(`${item.to}/`));
            return (
              <NavLink
                key={item.to}
                to={item.to}
                title={collapsed ? item.label : undefined}
                onClick={() => setSidebarOpen(false)}
                className={`relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active ? 'text-white' : 'text-[#A1A1B5] hover:bg-white/5 hover:text-white'
                } ${collapsed ? 'justify-center px-2' : ''}`}
              >
                {active && (
                  <motion.span
                    layoutId="educareActiveNav"
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#8B5CF6]/25 to-[#38BDF8]/15 border border-[#8B5CF6]/40"
                    transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                  />
                )}
                <Icon className={`relative z-10 h-4 w-4 shrink-0 ${active ? 'text-[#38BDF8]' : ''}`} />
                {!collapsed && <span className="relative z-10 truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0 pb-16 lg:pb-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/10 bg-[#090B18]/80 px-4 backdrop-blur-xl sm:px-6">
          <button onClick={() => setSidebarOpen(true)} className="rounded-xl p-2 text-[#A1A1B5] hover:bg-white/5 lg:hidden">
            <Menu className="h-5 w-5" />
          </button>

          <div className="hidden lg:flex items-center gap-2 text-xs text-[#A1A1B5]">
            <span className="rounded-full border border-white/10 bg-[#171C32] px-3 py-1 font-semibold capitalize text-[#38BDF8]">
              {user?.role} Workspace
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <button
                onClick={() => setNotifOpen((v) => !v)}
                className="relative rounded-xl border border-white/10 bg-[#101426] p-2 text-[#A1A1B5] hover:text-white transition"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#FB7185] text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="glass-panel absolute right-0 mt-2 w-80 rounded-2xl p-3 shadow-2xl z-50">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2">
                    <span className="text-sm font-semibold text-white">Notifications</span>
                    <button onClick={markAllRead} className="text-xs font-medium text-[#38BDF8] hover:underline">
                      Mark all read
                    </button>
                  </div>
                  <div className="mt-2 max-h-64 space-y-2 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="py-4 text-center text-xs text-[#71758C]">No notifications yet</p>
                    ) : (
                      notifications.slice(0, 8).map((n) => (
                        <div
                          key={n._id}
                          className={`rounded-xl p-2.5 text-xs ${n.isRead ? 'bg-white/5' : 'bg-[#8B5CF6]/15 border border-[#8B5CF6]/30'}`}
                        >
                          <div className="font-semibold text-white">{n.title}</div>
                          <div className="mt-0.5 text-[#A1A1B5]">{n.message}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="hidden sm:flex items-center gap-2 rounded-xl border border-white/10 bg-[#101426] px-3 py-1.5">
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-[#8B5CF6] to-[#38BDF8] text-xs font-bold text-white">
                {user?.name?.[0]?.toUpperCase() || 'U'}
              </div>
              <span className="text-xs font-semibold text-white">{user?.name}</span>
            </div>

            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#101426] px-3 py-1.5 text-xs font-semibold text-[#A1A1B5] hover:border-[#FB7185]/40 hover:text-[#FB7185] transition"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          {isExamScreen ? (
            <Outlet />
          ) : (
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
            >
              <Outlet />
            </motion.div>
          )}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="fixed bottom-0 inset-x-0 z-30 flex items-center justify-around border-t border-white/10 bg-[#101426]/95 py-2 backdrop-blur-xl lg:hidden">
        {navItems.slice(0, 5).map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 text-[10px] font-medium ${isActive ? 'text-[#38BDF8]' : 'text-[#71758C]'}`
              }
            >
              <Icon className="h-4 w-4" />
              <span>{item.label.split(' ')[0]}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
