import React, { useState } from 'react';
import {
  Search,
  Bell,
  User as UserIcon,
  LogOut,
  Shield,
  Menu,
  X,
  ExternalLink,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Notification, UserRole } from '../../types';
import { Badge } from '../common/Badge';
import { CampusFindLogo } from '../common/CampusFindLogo';

interface NavbarProps {
  onToggleSidebar: () => void;
  notifications?: Notification[];
  unreadNotifsCount?: number;
  onMarkNotificationRead?: (id: string) => void;
  onViewItemFromNotif?: (itemId: string) => void;
  onNavigate: (view: string) => void;
  onSearch?: (q: string) => void;
  searchQuery?: string;
  currentView?: string;
  isSidebarOpen?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  onToggleSidebar,
  notifications = [],
  unreadNotifsCount,
  onMarkNotificationRead = (_id: string) => {},
  onViewItemFromNotif = (_itemId: string) => {},
  onNavigate,
  onSearch = (_q: string) => {},
  searchQuery = '',
  currentView,
  isSidebarOpen,
}) => {
  const { user, logout, loginAsDemo } = useAuth();
  const [showNotifs, setShowNotifs] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showDemoMenu, setShowDemoMenu] = useState(false);

  const safeNotifications = Array.isArray(notifications) ? notifications : [];
  const unreadCount =
    unreadNotifsCount !== undefined
      ? unreadNotifsCount
      : safeNotifications.filter((n) => !n?.read).length;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
      {/* Left side: Hamburger & Brand */}
      <div className="flex items-center gap-3">
        <button
          id="btn-sidebar-toggle"
          onClick={onToggleSidebar}
          className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition lg:hidden cursor-pointer"
          aria-label="Toggle navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div
          onClick={() => onNavigate(user ? 'dashboard' : 'landing')}
          className="flex items-center gap-2.5 cursor-pointer group select-none"
        >
          <CampusFindLogo className="w-9 h-9 rounded-xl shadow-xs group-hover:scale-105 transition-transform" />
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-slate-900 text-base tracking-tight group-hover:text-emerald-700 transition">
                CampusFind
              </span>
              <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                Portal
              </span>
            </div>
            <p className="text-[10px] text-slate-400 hidden sm:block">Centralized Lost & Found Platform</p>
          </div>
        </div>
      </div>

      {/* Middle: Search bar */}
      <div className="flex-1 max-w-md hidden md:block">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="nav-search-input"
            type="text"
            placeholder="Search lost & found across campus (keys, MacBooks, IDs)..."
            value={searchQuery}
            onChange={(e) => {
              onSearch(e.target.value);
              if (window.location.hash !== '#browse') {
                onNavigate('browse');
              }
            }}
            className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100 transition text-slate-800"
          />
        </div>
      </div>

      {/* Right side: Actions */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Fast Demo Role Switcher button */}
        <div className="relative">
          <button
            id="btn-demo-roles"
            onClick={() => setShowDemoMenu(!showDemoMenu)}
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-emerald-700 hover:bg-slate-100 border border-dashed border-slate-300 transition cursor-pointer"
            title="Switch demo persona for testing"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Role Switcher</span>
          </button>

          {showDemoMenu && (
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-slate-200 p-2 z-50 text-xs">
              <div className="px-2 py-1 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                Instant 1-Click Persona
              </div>
              <button
                onClick={() => {
                  loginAsDemo('STUDENT');
                  setShowDemoMenu(false);
                }}
                className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-50 flex items-center justify-between text-slate-700 font-medium"
              >
                <span>Marcus Chen</span>
                <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded">Student</span>
              </button>
              <button
                onClick={() => {
                  loginAsDemo('STAFF');
                  setShowDemoMenu(false);
                }}
                className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-50 flex items-center justify-between text-slate-700 font-medium"
              >
                <span>Dr. Sarah Jenkins</span>
                <span className="text-[10px] bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded">Staff</span>
              </button>
              <button
                onClick={() => {
                  loginAsDemo('ADMIN');
                  setShowDemoMenu(false);
                }}
                className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-50 flex items-center justify-between text-slate-700 font-medium"
              >
                <span>Officer Eleanor Vance</span>
                <span className="text-[10px] bg-purple-100 text-purple-800 px-1.5 py-0.5 rounded">Admin</span>
              </button>
            </div>
          )}
        </div>

        {/* Notifications Popover Toggle */}
        {user && (
          <div className="relative">
            <button
              id="btn-notifications-bell"
              onClick={() => setShowNotifs(!showNotifs)}
              className="relative p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center ring-2 ring-white animate-pulse">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Notifications Dropdown */}
            {showNotifs && (
              <div
                id="notifications-dropdown"
                className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-150"
              >
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900 text-sm">Notifications</span>
                    {unreadCount > 0 && (
                      <span className="text-[10px] font-semibold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                        {unreadCount} new
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => {
                      onNavigate('notifications');
                      setShowNotifs(false);
                    }}
                    className="text-xs text-emerald-600 hover:text-emerald-700 font-medium cursor-pointer"
                  >
                    View all
                  </button>
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                  {safeNotifications.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400">
                      No notifications yet.
                    </div>
                  ) : (
                    safeNotifications.slice(0, 5).map((notif) => (
                      <div
                        key={notif.id}
                        onClick={() => {
                          onMarkNotificationRead(notif.id);
                          if (notif.linkItemId) {
                            onViewItemFromNotif(notif.linkItemId);
                          }
                          setShowNotifs(false);
                        }}
                        className={`p-3.5 hover:bg-slate-50 transition cursor-pointer flex items-start gap-3 ${
                          !notif.read ? 'bg-emerald-50/30' : ''
                        }`}
                      >
                        <div
                          className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                            !notif.read ? 'bg-emerald-500' : 'bg-transparent'
                          }`}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-slate-900 truncate">
                            {notif.title}
                          </p>
                          <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">
                            {notif.message}
                          </p>
                          <span className="text-[10px] text-slate-400 mt-1 block">
                            {new Date(notif.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* User Profile or Sign In */}
        {user ? (
          <div className="relative">
            <button
              id="btn-user-avatar"
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-slate-100 transition cursor-pointer"
            >
              <img
                src={user.avatar || user.profileImage || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(user.name)}`}
                alt={user.name}
                className="w-8 h-8 rounded-lg object-cover ring-1 ring-slate-200"
              />
              <div className="hidden lg:block text-left">
                <p className="text-xs font-semibold text-slate-900 leading-tight">{user.name}</p>
                <div className="flex items-center gap-1">
                  <Badge status={user.role} className="text-[9px] py-0 px-1.5" />
                </div>
              </div>
            </button>

            {showUserMenu && (
              <div
                id="user-profile-menu"
                className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-200 p-2 z-50"
              >
                <div className="px-3 py-2 border-b border-slate-100 mb-1">
                  <p className="text-xs font-bold text-slate-900">{user.name}</p>
                  <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                  <p className="text-[10px] text-slate-400 font-mono mt-0.5">ID: {user.studentStaffId}</p>
                </div>

                <button
                  onClick={() => {
                    onNavigate('profile');
                    setShowUserMenu(false);
                  }}
                  className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-slate-50 rounded-lg flex items-center gap-2 transition"
                >
                  <UserIcon className="w-4 h-4 text-slate-400" />
                  <span>My Profile</span>
                </button>

                {user.role === 'ADMIN' && (
                  <button
                    onClick={() => {
                      onNavigate('admin');
                      setShowUserMenu(false);
                    }}
                    className="w-full text-left px-3 py-2 text-xs text-indigo-700 hover:bg-indigo-50 rounded-lg flex items-center gap-2 transition font-medium"
                  >
                    <Shield className="w-4 h-4 text-indigo-600" />
                    <span>Admin Dashboard</span>
                  </button>
                )}

                <div className="my-1 border-t border-slate-100" />

                <button
                  onClick={() => {
                    logout();
                    setShowUserMenu(false);
                    onNavigate('landing');
                  }}
                  className="w-full text-left px-3 py-2 text-xs text-rose-600 hover:bg-rose-50 rounded-lg flex items-center gap-2 transition"
                >
                  <LogOut className="w-4 h-4 text-rose-500" />
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button
              onClick={() => onNavigate('login')}
              className="px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-emerald-700 hover:bg-slate-100 rounded-xl transition cursor-pointer"
            >
              Sign In
            </button>
            <button
              onClick={() => onNavigate('register')}
              className="px-3.5 py-1.5 text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 rounded-xl shadow-xs transition cursor-pointer"
            >
              Register
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
