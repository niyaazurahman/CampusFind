import React from 'react';
import {
  LayoutDashboard,
  Search,
  PlusCircle,
  CheckCircle2,
  Package,
  FileCheck2,
  Sparkles,
  Bell,
  User,
  ShieldAlert,
  LogOut,
  X,
  Building2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { CampusFindLogo } from '../common/CampusFindLogo';

interface SidebarProps {
  currentView: string;
  onNavigate: (view: string) => void;
  isOpen: boolean;
  onClose: () => void;
  unreadNotifsCount: number;
  myReportsCount: number;
  myClaimsCount: number;
  matchesCount: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  onNavigate,
  isOpen,
  onClose,
  unreadNotifsCount,
  myReportsCount,
  myClaimsCount,
  matchesCount,
}) => {
  const { user, logout } = useAuth();

  const navItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      roles: ['STUDENT', 'STAFF', 'ADMIN'],
    },
    {
      id: 'report-lost',
      label: 'Report Lost',
      icon: PlusCircle,
      roles: ['STUDENT', 'STAFF', 'ADMIN'],
      color: 'text-rose-500',
    },
    {
      id: 'report-found',
      label: 'Report Found',
      icon: CheckCircle2,
      roles: ['STUDENT', 'STAFF', 'ADMIN'],
      color: 'text-emerald-500',
    },
    {
      id: 'browse',
      label: 'Browse Items',
      icon: Search,
      roles: ['STUDENT', 'STAFF', 'ADMIN'],
    },
    {
      id: 'matches',
      label: 'Smart Matches',
      icon: Sparkles,
      roles: ['STUDENT', 'STAFF', 'ADMIN'],
      badge: matchesCount > 0 ? matchesCount : undefined,
      badgeColor: 'bg-amber-100 text-amber-800',
    },
    {
      id: 'my-reports',
      label: 'My Reports',
      icon: Package,
      roles: ['STUDENT', 'STAFF', 'ADMIN'],
      badge: myReportsCount > 0 ? myReportsCount : undefined,
    },
    {
      id: 'my-claims',
      label: 'My Claims',
      icon: FileCheck2,
      roles: ['STUDENT', 'STAFF', 'ADMIN'],
      badge: myClaimsCount > 0 ? myClaimsCount : undefined,
    },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: Bell,
      roles: ['STUDENT', 'STAFF', 'ADMIN'],
      badge: unreadNotifsCount > 0 ? unreadNotifsCount : undefined,
      badgeColor: 'bg-rose-100 text-rose-800',
    },
    {
      id: 'profile',
      label: 'Profile & Account',
      icon: User,
      roles: ['STUDENT', 'STAFF', 'ADMIN'],
    },
  ];

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-40 lg:hidden"
        />
      )}

      <aside
        id="app-sidebar"
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-slate-900 text-slate-300 flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Sidebar Header */}
        <div className="h-16 px-6 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <CampusFindLogo className="w-9 h-9 rounded-lg shadow-xs" />
            <div>
              <span className="font-bold text-white tracking-tight text-sm">CampusFind</span>
              <p className="text-[10px] text-emerald-400 font-medium">Campus Recovery System</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white lg:hidden"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User Card */}
        {user && (
          <div className="p-4 mx-3 my-3 rounded-xl bg-slate-800/80 border border-slate-700/60 flex items-center gap-3">
            <img
              src={user.avatar || user.profileImage || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(user.name)}`}
              alt={user.name}
              className="w-9 h-9 rounded-lg object-cover ring-1 ring-emerald-500/40"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate">{user.name}</p>
              <p className="text-[10px] text-slate-400 truncate">{user.department || user.role}</p>
              <div className="flex items-center gap-1 mt-0.5">
                <span className="text-[9px] font-mono uppercase px-1.5 py-0.2 rounded bg-emerald-950 text-emerald-300 border border-emerald-800/50">
                  {user.role}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Navigation list */}
        <nav className="flex-1 px-3 space-y-1 overflow-y-auto py-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                id={`sidebar-link-${item.id}`}
                onClick={() => {
                  onNavigate(item.id);
                  onClose();
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition cursor-pointer ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-xs font-semibold'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={`w-4 h-4 ${
                      isActive ? 'text-white' : item.color || 'text-slate-400'
                    }`}
                  />
                  <span>{item.label}</span>
                </div>
                {item.badge !== undefined && (
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                      isActive ? 'bg-white/20 text-white' : item.badgeColor || 'bg-slate-700 text-slate-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          {/* Admin Command Center Link */}
          {user?.role === 'ADMIN' && (
            <div className="pt-3 mt-3 border-t border-slate-800">
              <div className="px-3 pb-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                Administration
              </div>
              <button
                id="sidebar-link-admin"
                onClick={() => {
                  onNavigate('admin');
                  onClose();
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition cursor-pointer ${
                  currentView === 'admin'
                    ? 'bg-indigo-600 text-white shadow-xs font-semibold'
                    : 'text-indigo-300 hover:bg-indigo-950/60 hover:text-white border border-indigo-900/50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <ShieldAlert className="w-4 h-4 text-indigo-400" />
                  <span>Admin Center</span>
                </div>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-500/30 text-indigo-200">
                  STAFF/ADM
                </span>
              </button>
            </div>
          )}
        </nav>

        {/* Campus Info & Logout */}
        <div className="p-3 border-t border-slate-800 space-y-2">
          <div className="px-3 py-2 rounded-xl bg-slate-800/40 text-[11px] text-slate-400 flex items-start gap-2">
            <Building2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-200">Central L&F Office</p>
              <p className="text-[10px] text-slate-400">Student Union, Rm 108</p>
              <p className="text-[10px] text-slate-500">Mon–Fri: 8am – 6pm</p>
            </div>
          </div>

          {user && (
            <button
              id="sidebar-btn-logout"
              onClick={() => {
                logout();
                onClose();
                onNavigate('landing');
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-400 hover:text-rose-300 hover:bg-rose-950/30 rounded-xl transition cursor-pointer"
            >
              <LogOut className="w-4 h-4 text-slate-400" />
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </aside>
    </>
  );
};
