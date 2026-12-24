import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from './context/AuthContext';
import { useToast } from './context/ToastContext';
import { api } from './api';
import {
  Item,
  Claim,
  Match,
  Notification,
  PlatformStats,
  PublicPlatformStats,
  ContentReport,
} from './types';

// Layout & Common
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';
import { ItemDetailModal } from './components/items/ItemDetailModal';
import { ClaimModal } from './components/claims/ClaimModal';
import { Modal } from './components/common/Modal';

// Views
import { LandingView } from './views/LandingView';
import { LoginView } from './views/LoginView';
import { RegisterView } from './views/RegisterView';
import { VerifyEmailView } from './views/VerifyEmailView';
import { ForgotPasswordModal } from './views/ForgotPasswordModal';
import { StudentDashboard } from './views/StudentDashboard';
import { AdminDashboard } from './views/AdminDashboard';
import { ReportLostView } from './views/ReportLostView';
import { ReportFoundView } from './views/ReportFoundView';
import { BrowseItemsView } from './views/BrowseItemsView';
import { SmartMatchesView } from './views/SmartMatchesView';
import { MyReportsView } from './views/MyReportsView';
import { MyClaimsView } from './views/MyClaimsView';
import { NotificationsView } from './views/NotificationsView';
import { ProfileView } from './views/ProfileView';
import { CampusFindLogo } from './components/common/CampusFindLogo';

const ALLOWED_VIEWS = new Set([
  'landing',
  'login',
  'register',
  'verify-email',
  'dashboard',
  'admin',
  'browse',
  'report-lost',
  'report-found',
  'matches',
  'my-reports',
  'my-claims',
  'notifications',
  'profile',
]);

const AUTH_REQUIRED_VIEWS = new Set([
  'dashboard',
  'admin',
  'report-lost',
  'report-found',
  'matches',
  'my-reports',
  'my-claims',
  'notifications',
  'profile',
]);

export default function App() {
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();

  // Navigation state
  const [currentView, setCurrentView] = useState<string>('landing');
  const [navigationExtra, setNavigationExtra] = useState<any>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [quickSearchQuery, setQuickSearchQuery] = useState('');

  // Data states
  const [publicStats, setPublicStats] = useState<PublicPlatformStats | null>(null);
  const [adminStats, setAdminStats] = useState<PlatformStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [allItems, setAllItems] = useState<Item[]>([]);
  const [myItems, setMyItems] = useState<Item[]>([]);
  const [myClaims, setMyClaims] = useState<Claim[]>([]);
  const [allClaims, setAllClaims] = useState<Claim[]>([]);
  const [myMatches, setMyMatches] = useState<Match[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [allReports, setAllReports] = useState<ContentReport[]>([]);

  // Modals state
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [claimTargetItem, setClaimTargetItem] = useState<Item | null>(null);
  const [isClaimModalOpen, setIsClaimModalOpen] = useState(false);
  const [isForgotPasswordOpen, setIsForgotPasswordOpen] = useState(false);

  // Flag report modal state
  const [flaggingItem, setFlaggingItem] = useState<Item | null>(null);
  const [flagReason, setFlagReason] = useState('');
  const [isFlagModalOpen, setIsFlagModalOpen] = useState(false);

  // Load public stats & recent items
  const loadPublicData = useCallback(async () => {
    setStatsLoading(true);
    setStatsError(null);
    const [statsRes, itemsRes] = await Promise.all([
      api.stats.get(),
      api.items.getAll(),
    ]);

    if (statsRes.success && statsRes.data) {
      setPublicStats(statsRes.data);
    } else {
      setPublicStats(null);
      setStatsError(statsRes.error || 'Campus statistics are temporarily unavailable.');
    }

    if (itemsRes.success && itemsRes.data) {
      setAllItems(itemsRes.data);
    }
    setStatsLoading(false);
  }, []);

  // Load user private data
  const loadUserData = useCallback(async () => {
    if (!user) return;
    const [itemsRes, claimsRes, matchesRes, notifsRes] = await Promise.all([
      api.items.getMy(),
      api.claims.getMy(),
      api.matches.getMy(),
      api.notifications.getAll(),
    ]);

    if (itemsRes.success && Array.isArray(itemsRes.data)) {
      setMyItems(itemsRes.data);
    } else {
      setMyItems([]);
      showToast(itemsRes.error || 'Could not load your reports.', 'error');
    }
    if (claimsRes.success && claimsRes.data) setMyClaims(claimsRes.data);
    if (matchesRes.success && matchesRes.data) setMyMatches(matchesRes.data);
    if (notifsRes.success && notifsRes.data) setNotifications(notifsRes.data);

    // If Admin, also load admin specific lists
    if (user.role === 'ADMIN') {
      const [adminClaimsRes, usersRes, reportsRes, adminStatsRes] = await Promise.all([
        api.claims.getAll(),
        api.admin.getUsers(),
        api.admin.getReports(),
        api.admin.getStats(),
      ]);
      if (adminClaimsRes.success && adminClaimsRes.data) setAllClaims(adminClaimsRes.data);
      if (usersRes.success && usersRes.data) setAllUsers(usersRes.data);
      if (reportsRes.success && reportsRes.data) setAllReports(reportsRes.data);
      if (adminStatsRes.success && adminStatsRes.data) setAdminStats(adminStatsRes.data);
    }
  }, [user, showToast]);

  // Initial load
  useEffect(() => {
    loadPublicData();
  }, [loadPublicData]);

  useEffect(() => {
    if (user) {
      loadUserData();
    } else {
      setMyItems([]);
      setMyClaims([]);
      setMyMatches([]);
      setNotifications([]);
    }
  }, [user, loadUserData]);

  // Check URL query params for verification tokens or deep links
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const token = params.get('token');
      const view = params.get('view');
      const email = params.get('email');
      if (token) {
        setNavigationExtra({ token, email: email || '' });
        setCurrentView('verify-email');
      } else if (view && ALLOWED_VIEWS.has(view)) {
        setCurrentView(view);
      } else if (view) {
        setCurrentView('landing');
      }
    } catch {
      // ignore
    }
  }, []);

  // Enforce protected deep links after session restoration completes.
  useEffect(() => {
    if (authLoading) return;

    if (!user && AUTH_REQUIRED_VIEWS.has(currentView)) {
      setCurrentView('login');
      return;
    }

    if (currentView === 'admin' && user?.role !== 'ADMIN') {
      setCurrentView('dashboard');
    }
  }, [authLoading, user, currentView]);

  const handleNavigate = (view: string, extra?: any) => {
    if (extra !== undefined) {
      setNavigationExtra(extra);
    }
    // Role guard for admin
    if (view === 'admin' && user?.role !== 'ADMIN') {
      showToast('Administrator privileges required.', 'error');
      return;
    }
    // Auth guard for protected routes
    if (!user && ['report-lost', 'report-found', 'matches', 'my-reports', 'my-claims', 'notifications', 'profile', 'admin'].includes(view)) {
      showToast('Please sign in to access this feature.', 'info');
      setCurrentView('login');
      return;
    }
    setCurrentView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleViewItem = (item: Item) => {
    setSelectedItem(item);
    setIsDetailModalOpen(true);
  };

  const handleOpenClaim = (item: Item) => {
    if (!user) {
      showToast('Please sign in to submit an ownership claim.', 'info');
      setCurrentView('login');
      return;
    }
    setClaimTargetItem(item);
    setIsClaimModalOpen(true);
  };

  const handleReportListing = (item: Item) => {
    setFlaggingItem(item);
    setFlagReason('');
    setIsFlagModalOpen(true);
  };

  const handleSubmitFlag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!flaggingItem || !flagReason.trim()) return;
    const res = await api.reports.create(flaggingItem.id, flagReason.trim());
    if (res.success) {
      showToast('Report submitted for campus moderation review.', 'success');
      setIsFlagModalOpen(false);
      setFlaggingItem(null);
    } else {
      showToast(res.error || 'Failed to submit report', 'error');
    }
  };

  const handleMarkReturned = async (item: Item) => {
    const res = await api.items.update(item.id, { status: 'RETURNED' });
    if (res.success) {
      showToast(`"${item.title}" marked as recovered and returned!`, 'success');
      setIsDetailModalOpen(false);
      loadPublicData();
      if (user) loadUserData();
    }
  };

  const unreadNotifsCount = Array.isArray(notifications)
    ? notifications.filter((n) => !n?.read).length
    : 0;
  const recentFoundItems = Array.isArray(allItems)
    ? allItems.filter((i) => i?.type === 'FOUND')
    : [];

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col antialiased selection:bg-emerald-500 selection:text-white">
      {/* Top Navigation */}
      <Navbar
        currentView={currentView}
        onNavigate={handleNavigate}
        notifications={notifications}
        unreadNotifsCount={unreadNotifsCount}
        onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        isSidebarOpen={sidebarOpen}
        searchQuery={quickSearchQuery}
        onSearch={(q) => {
          setQuickSearchQuery(q);
          if (currentView !== 'browse') {
            handleNavigate('browse');
          }
        }}
        onMarkNotificationRead={async (id) => {
          await api.notifications.markAsRead(id);
          loadUserData();
        }}
        onViewItemFromNotif={(itemId) => {
          const found = allItems.find((i) => i.id === itemId);
          if (found) handleViewItem(found);
        }}
      />

      {/* Main Container with Sidebar */}
      <div className="flex-1 flex w-full">
        {/* Persistent Desktop / Mobile Sidebar */}
        <Sidebar
          currentView={currentView}
          onNavigate={handleNavigate}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          unreadNotifsCount={unreadNotifsCount}
          myReportsCount={myItems.length}
          myClaimsCount={myClaims.length}
          matchesCount={myMatches.length}
        />

        {/* Dynamic Content Area (Offset by sidebar on desktop) */}
        <main className="flex-1 lg:pl-64 min-w-0 flex flex-col justify-between">
          <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 flex-1">
            {/* View Switching */}
            {currentView === 'landing' && (
              <LandingView
                stats={publicStats}
                statsLoading={statsLoading}
                statsError={statsError}
                recentFoundItems={recentFoundItems}
                onNavigate={handleNavigate}
                onViewItem={handleViewItem}
                onQuickSearch={(q) => setQuickSearchQuery(q)}
              />
            )}

            {currentView === 'login' && (
              <LoginView
                onNavigate={handleNavigate}
                onOpenForgotPassword={() => setIsForgotPasswordOpen(true)}
              />
            )}

            {currentView === 'register' && (
              <RegisterView onNavigate={handleNavigate} />
            )}

            {currentView === 'verify-email' && (
              <VerifyEmailView
                initialToken={navigationExtra?.token || ''}
                initialEmail={navigationExtra?.email || ''}
                onNavigate={handleNavigate}
              />
            )}

            {currentView === 'dashboard' && user && (
              <StudentDashboard
                user={user}
                myItems={myItems}
                allRecentItems={allItems}
                myClaims={myClaims}
                myMatches={myMatches}
                notifications={notifications}
                onNavigate={handleNavigate}
                onViewItem={handleViewItem}
                onClaimItem={handleOpenClaim}
              />
            )}

            {currentView === 'admin' && user?.role === 'ADMIN' && (
              <AdminDashboard
                stats={adminStats}
                allItems={allItems}
                allClaims={allClaims}
                allUsers={allUsers}
                allReports={allReports}
                onRefreshData={() => {
                  loadPublicData();
                  loadUserData();
                }}
                onViewItem={handleViewItem}
              />
            )}

            {currentView === 'browse' && (
              <BrowseItemsView
                items={allItems}
                currentUser={user}
                onViewItem={handleViewItem}
                onClaimItem={handleOpenClaim}
                onNavigate={handleNavigate}
                initialSearch={quickSearchQuery}
              />
            )}

            {currentView === 'report-lost' && (
              <ReportLostView
                onSuccess={(id) => {
                  loadPublicData();
                  loadUserData();
                  handleNavigate('matches');
                }}
                onCancel={() => handleNavigate(user ? 'dashboard' : 'browse')}
              />
            )}

            {currentView === 'report-found' && (
              <ReportFoundView
                onSuccess={(id) => {
                  loadPublicData();
                  loadUserData();
                }}
                onCancel={() => handleNavigate(user ? 'dashboard' : 'browse')}
                onNavigate={handleNavigate}
                onViewItem={handleViewItem}
              />
            )}

            {currentView === 'matches' && user && (
              <SmartMatchesView
                matches={myMatches}
                currentUser={user}
                onViewItem={handleViewItem}
                onClaimItem={handleOpenClaim}
                onRefreshMatches={loadUserData}
                onNavigate={handleNavigate}
              />
            )}

            {currentView === 'my-reports' && user && (
              <MyReportsView
                myItems={myItems}
                currentUser={user}
                onViewItem={handleViewItem}
                onRefresh={() => {
                  loadPublicData();
                  loadUserData();
                }}
                onNavigate={handleNavigate}
              />
            )}

            {currentView === 'my-claims' && user && (
              <MyClaimsView
                claims={myClaims}
                onViewItem={handleViewItem}
                onNavigate={handleNavigate}
              />
            )}

            {currentView === 'notifications' && user && (
              <NotificationsView
                notifications={notifications}
                onRefresh={loadUserData}
                onNavigate={handleNavigate}
              />
            )}

            {currentView === 'profile' && user && (
              <ProfileView
                user={user}
                myItems={myItems}
                myClaims={myClaims}
                onNavigate={handleNavigate}
              />
            )}
          </div>

          {/* Campus Footer */}
          <footer className="border-t border-slate-200 bg-white py-6 px-4 sm:px-8 mt-12 text-xs text-slate-500">
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <CampusFindLogo className="w-6 h-6 rounded-md" />
                <span className="font-bold text-slate-800">CampusFind Platform</span>
                <span>• University Property & Recovery Division</span>
              </div>
              <div className="flex items-center gap-4 text-[11px]">
                <span>Emergency: (555) 911-CAMPUS</span>
                <span>•</span>
                <span>Security Desk: Student Union Rm 108</span>
                <span>•</span>
                <button
                  onClick={() => handleNavigate('admin')}
                  className="hover:text-indigo-600 underline cursor-pointer"
                >
                  Admin Center
                </button>
              </div>
            </div>
          </footer>
        </main>
      </div>

      {/* Global Modals */}
      <ItemDetailModal
        item={selectedItem}
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        currentUser={user}
        onOpenClaim={handleOpenClaim}
        onViewMatches={(item) => {
          setIsDetailModalOpen(false);
          handleNavigate('matches');
        }}
        onReportListing={handleReportListing}
        onMarkReturned={handleMarkReturned}
        onItemUpdated={(updated) => {
          setSelectedItem(updated);
          loadPublicData();
          loadUserData();
        }}
      />

      <ClaimModal
        item={claimTargetItem}
        isOpen={isClaimModalOpen}
        onClose={() => setIsClaimModalOpen(false)}
        onClaimSuccess={() => {
          loadPublicData();
          loadUserData();
          handleNavigate('my-claims');
        }}
      />

      <ForgotPasswordModal
        isOpen={isForgotPasswordOpen}
        onClose={() => setIsForgotPasswordOpen(false)}
      />

      {/* Flag Inappropriate Content Modal */}
      <Modal
        isOpen={isFlagModalOpen}
        onClose={() => setIsFlagModalOpen(false)}
        title="Report Inappropriate Listing"
        subtitle={`Flagging: ${flaggingItem?.title || 'Listing'}`}
        maxWidth="md"
      >
        <form onSubmit={handleSubmitFlag} className="space-y-4">
          <p className="text-xs text-slate-500 leading-relaxed">
            Please let Campus Safety know why this listing violates campus guidelines (e.g., prohibited items, duplicate post, harassment, or fake item).
          </p>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Reason for Flagging</label>
            <textarea
              required
              rows={3}
              value={flagReason}
              onChange={(e) => setFlagReason(e.target.value)}
              placeholder="e.g., Duplicate item or violates campus prohibited items policy..."
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-3 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsFlagModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-xs cursor-pointer"
            >
              Submit Report
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
