import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Bell, ChevronDown, ChevronRight, LogOut, Menu, UserCircle, X } from 'lucide-react';
import Logo from '../common/Logo';
import Avatar from '../common/Avatar';
import { useAuth } from '../../context/AuthContext';

export default function DashboardShell({
  portalLabel,
  portalBadgeColor = 'bg-[#FF8A3D]/15 text-[#FF8A3D]',
  navItems,
  notificationsPath,
  profilePath,
  unreadCount = 0,
  children,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef(null);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleLogout = () => {
    setProfileMenuOpen(false);
    logout();
    navigate('/login');
  };

  const renderNavContent = (isMobile = false) => (
    <div className="flex flex-col h-full">
      <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between">
        <Link to="/" onClick={() => isMobile && setSidebarOpen(false)}>
          <Logo dark />
        </Link>
        {isMobile && (
          <button
            onClick={() => setSidebarOpen(false)}
            className="text-slate-300 hover:text-white p-1.5 rounded-lg"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      <div className="px-5 pt-4 pb-2">
        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${portalBadgeColor}`}>
          {portalLabel}
        </span>
      </div>

      <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => isMobile && setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-[#FF8A3D] text-white shadow-sm'
                    : 'text-slate-300 hover:bg-white/8 hover:text-white'
                }`
              }
            >
              <div className="flex items-center gap-3 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </div>
              {item.badge > 0 && (
                <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-white/20 text-white">
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-rose-300 hover:bg-rose-500/15 hover:text-rose-200 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F8FC] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-66 bg-[#101B35] text-white shrink-0 sticky top-0 h-screen">
        {renderNavContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#101B35]/60 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#101B35] text-white h-full z-10 shadow-2xl">
            {renderNavContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl text-[#101B35] hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs text-[#778196]">
              <Link to="/" className="hover:text-[#101B35] font-medium">
                DriveMate
              </Link>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="font-semibold text-[#101B35]">{portalLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {notificationsPath && (
              <Link
                to={notificationsPath}
                className="relative p-2 rounded-xl border border-slate-200 text-[#101B35] hover:bg-slate-50 transition-colors"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-[#FF8A3D] text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </Link>
            )}

            <div className="relative pl-2 border-l border-slate-200" ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                className="flex items-center gap-2.5 rounded-xl px-2 py-1 hover:bg-slate-100/80 transition-colors cursor-pointer"
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
              >
                <Avatar src={user?.avatar} name={user?.name || 'User'} size="sm" />
                <div className="hidden md:block text-left leading-tight">
                  <p className="text-xs font-bold text-[#101B35]">{user?.name}</p>
                  <p className="text-[11px] text-[#778196] capitalize">{user?.role}</p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-[#778196]" />
              </button>

              {profileMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 rounded-2xl bg-white border border-slate-200 shadow-xl py-2 z-50 animate-fade-in"
                >
                  <div className="px-4 py-2.5 border-b border-slate-100">
                    <p className="text-xs font-bold text-[#101B35] truncate">{user?.name}</p>
                    <p className="text-[11px] text-[#778196] truncate">{user?.email}</p>
                  </div>
                  {profilePath && (
                    <Link
                      to={profilePath}
                      role="menuitem"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-[#101B35] hover:bg-[#F7F8FC] transition-colors"
                    >
                      <UserCircle className="w-4 h-4 text-[#FF8A3D]" />
                      {user?.role === 'admin' ? 'Admin Settings' : 'My Profile'}
                    </Link>
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-[#E34D59] hover:bg-rose-50 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto animate-fade-in">
          {children}
        </main>
      </div>
    </div>
  );
}
