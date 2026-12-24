import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  FileCheck2,
  Users,
  Package,
  RotateCcw,
  AlertTriangle,
  TrendingUp,
  MapPin,
  Tag,
  Eye,
  Trash2,
  Search,
  Filter,
  Sparkles,
} from 'lucide-react';
import { Item, Claim, User, PlatformStats, ContentReport, ClaimStatus, ItemStatus } from '../types';
import { StatCard } from '../components/common/StatCard';
import { Badge } from '../components/common/Badge';
import { api } from '../api';
import { useToast } from '../context/ToastContext';
import confetti from 'canvas-confetti';
import { CampusFindLogo } from '../components/common/CampusFindLogo';

interface AdminDashboardProps {
  stats: PlatformStats | null;
  allItems: Item[];
  allClaims: Claim[];
  allUsers: User[];
  allReports: ContentReport[];
  onRefreshData: () => void;
  onViewItem: (item: Item) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  stats,
  allItems = [],
  allClaims = [],
  allUsers = [],
  allReports = [],
  onRefreshData,
  onViewItem,
}) => {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<'overview' | 'claims' | 'items' | 'users' | 'reports'>('claims');
  const [claimRemark, setClaimRemark] = useState<Record<string, string>>({});
  const [updatingClaimId, setUpdatingClaimId] = useState<string | null>(null);
  const [itemSearch, setItemSearch] = useState('');

  const safeAllItems = Array.isArray(allItems) ? allItems : [];
  const safeAllClaims = Array.isArray(allClaims) ? allClaims : [];
  const safeAllUsers = Array.isArray(allUsers) ? allUsers : [];
  const safeAllReports = Array.isArray(allReports) ? allReports : [];
  const [userSearch, setUserSearch] = useState('');

  const handleUpdateClaim = async (claimId: string, status: ClaimStatus) => {
    setUpdatingClaimId(claimId);
    const remark = claimRemark[claimId] || (status === 'Approved' ? 'Ownership verified with matching proof' : undefined);
    const res = await api.claims.updateStatus(claimId, status, remark);
    setUpdatingClaimId(null);

    if (res.success) {
      if (status === 'Approved' || status === 'Completed') {
        confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 } });
      }
      showToast(`Claim status updated to "${status}".`, 'success');
      onRefreshData();
    } else {
      showToast(res.error || 'Failed to update claim', 'error');
    }
  };

  const handleUpdateItemStatus = async (itemId: string, status: ItemStatus) => {
    const res = await api.items.update(itemId, { status });
    if (res.success) {
      showToast(`Item updated to "${status}".`, 'success');
      onRefreshData();
    } else {
      showToast(res.error || 'Failed to update item', 'error');
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    if (!confirm('Are you sure you want to remove this item listing?')) return;
    const res = await api.items.delete(itemId);
    if (res.success) {
      showToast('Item listing removed successfully.', 'info');
      onRefreshData();
    } else {
      showToast(res.error || 'Failed to delete item', 'error');
    }
  };

  const handleUserRoleChange = async (userId: string, newRole: string) => {
    const res = await api.admin.updateUserRole(userId, newRole);
    if (res.success) {
      showToast(`User role updated to ${newRole}`, 'success');
      onRefreshData();
    } else {
      showToast(res.error || 'Failed to update user role', 'error');
    }
  };

  const handleResetSeed = async () => {
    if (!confirm('Reset campus database to initial demonstration dataset?')) return;
    const res = await api.admin.resetDatabase();
    if (res.success) {
      showToast('Campus database reset to initial verified seed state.', 'success');
      onRefreshData();
    }
  };

  const pendingClaimsCount = safeAllClaims.filter(
    (c) => c?.status === 'Pending' || c?.status === 'Under Review'
  ).length;

  return (
    <div className="space-y-6 pb-16">
      {/* Admin Title & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 text-white p-6 rounded-3xl border border-slate-800 shadow-md">
        <div className="flex items-center gap-3">
          <CampusFindLogo className="w-14 h-14 rounded-2xl shadow-md" />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black tracking-tight">Campus Safety Command Center</h1>
              <span className="text-[10px] font-bold uppercase tracking-wider bg-indigo-500/30 text-indigo-200 px-2 py-0.5 rounded border border-indigo-400/30">
                Administrator
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Lost & Found Central Administration, Claim Adjudication, & Property Vault Management
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleResetSeed}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold border border-slate-700 transition cursor-pointer"
            title="Reset database to initial campus seed"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Demo DB</span>
          </button>
          <button
            onClick={onRefreshData}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-xs transition cursor-pointer"
          >
            <span>Sync Live Data</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        <StatCard
          title="Total Users"
          value={stats?.totalUsers || allUsers.length}
          icon={Users}
          variant="slate"
          description="Campus roster"
        />
        <StatCard
          title="Lost Reports"
          value={stats?.totalLost || 0}
          icon={Package}
          variant="rose"
          description="Awaiting match"
        />
        <StatCard
          title="Found in Vault"
          value={stats?.totalFound || 0}
          icon={CheckCircle2}
          variant="emerald"
          description="In custody"
        />
        <StatCard
          title="Pending Claims"
          value={pendingClaimsCount}
          icon={FileCheck2}
          variant="amber"
          description="Needs officer review"
        />
        <StatCard
          title="Items Returned"
          value={stats?.returnedItems || 0}
          icon={TrendingUp}
          variant="blue"
          description={`${stats?.recoveryRate || 0}% recovery rate`}
        />
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 overflow-x-auto pb-1">
        <button
          onClick={() => setActiveTab('claims')}
          className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-xl transition cursor-pointer whitespace-nowrap flex items-center gap-2 ${
            activeTab === 'claims'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <FileCheck2 className="w-4 h-4" />
          <span>Claim Verification Queue</span>
          {pendingClaimsCount > 0 && (
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-400 text-slate-950 font-bold">
              {pendingClaimsCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('items')}
          className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-xl transition cursor-pointer whitespace-nowrap flex items-center gap-2 ${
            activeTab === 'items'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Campus Inventory ({allItems.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-xl transition cursor-pointer whitespace-nowrap flex items-center gap-2 ${
            activeTab === 'overview'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          <span>Analytics & Hotspots</span>
        </button>

        <button
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-xl transition cursor-pointer whitespace-nowrap flex items-center gap-2 ${
            activeTab === 'users'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Campus Directory ({allUsers.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('reports')}
          className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-xl transition cursor-pointer whitespace-nowrap flex items-center gap-2 ${
            activeTab === 'reports'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
          <span>Flagged Content ({allReports.length})</span>
        </button>
      </div>

      {/* Tab 1: Claims Review Queue */}
      {activeTab === 'claims' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Submitted Ownership Claims</h2>
              <p className="text-xs text-slate-500">
                Inspect claimant statements against physical item identifying features before granting recovery approval.
              </p>
            </div>
          </div>

          {allClaims.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 text-xs text-slate-400">
              No ownership claims have been submitted yet.
            </div>
          ) : (
            <div className="space-y-4">
              {allClaims.map((claim) => {
                const item = allItems.find((i) => i.id === claim.itemId);
                return (
                  <div
                    key={claim.id}
                    className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4"
                  >
                    {/* Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 text-sm sm:text-base">
                            Claim on: {item?.title || claim.itemId}
                          </span>
                          <Badge status={claim.status} />
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Claimant: <strong className="text-slate-800">{claim.claimantName}</strong> ({claim.claimantEmail}) •{' '}
                          Submitted {new Date(claim.createdAt).toLocaleString()}
                        </p>
                      </div>

                      {item && (
                        <button
                          onClick={() => onViewItem(item)}
                          className="text-xs text-indigo-600 hover:underline font-semibold self-start sm:self-auto"
                        >
                          Inspect Physical Item Listing →
                        </button>
                      )}
                    </div>

                    {/* Verification Comparison Box */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      {/* Left: What the claimant provided */}
                      <div className="p-3.5 bg-blue-50/60 rounded-xl border border-blue-200 space-y-2">
                        <div className="font-bold text-blue-950 flex items-center gap-1.5">
                          <span>Claimant's Confidential Proof</span>
                        </div>
                        <div>
                          <span className="text-slate-400 text-[10px] uppercase font-bold block">
                            Unique Identifying Details:
                          </span>
                          <p className="font-medium text-slate-800 text-xs mt-0.5">
                            {claim.verificationDetails.uniqueIdentifyingDetail}
                          </p>
                        </div>
                        {claim.verificationDetails.approximatePurchaseDate && (
                          <div>
                            <span className="text-slate-400 text-[10px] uppercase font-bold block">
                              Approximate Purchase Date:
                            </span>
                            <p className="text-slate-700">{claim.verificationDetails.approximatePurchaseDate}</p>
                          </div>
                        )}
                        {claim.verificationDetails.additionalDescription && (
                          <div>
                            <span className="text-slate-400 text-[10px] uppercase font-bold block">
                              Additional Description:
                            </span>
                            <p className="text-slate-700">{claim.verificationDetails.additionalDescription}</p>
                          </div>
                        )}
                        {claim.verificationDetails.supportingInformation && (
                          <div>
                            <span className="text-slate-400 text-[10px] uppercase font-bold block">
                              Receipt / Supporting Proof:
                            </span>
                            <p className="text-slate-700">{claim.verificationDetails.supportingInformation}</p>
                          </div>
                        )}
                      </div>

                      {/* Right: Actual Physical Item's Secret Marks recorded by Finder/Officer */}
                      <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                        <div className="font-bold text-slate-800 flex items-center gap-1.5">
                          <span>Physical Item Record (Confidential Vault Log)</span>
                        </div>
                        <div>
                          <span className="text-slate-400 text-[10px] uppercase font-bold block">
                            Recorded Identifying Marks:
                          </span>
                          <p className="font-medium text-slate-800 text-xs mt-0.5">
                            {item?.identifyingFeatures || 'None recorded'}
                          </p>
                        </div>
                        <div>
                          <span className="text-slate-400 text-[10px] uppercase font-bold block">
                            Current Custody:
                          </span>
                          <p className="text-slate-700">{item?.currentCustody || 'Central Safety Vault'}</p>
                        </div>
                        <div>
                          <span className="text-slate-400 text-[10px] uppercase font-bold block">
                            Found Location:
                          </span>
                          <p className="text-slate-700">{item?.location}</p>
                        </div>
                      </div>
                    </div>

                    {/* Officer Action Bar */}
                    <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                      <div className="flex-1 max-w-md">
                        <input
                          type="text"
                          placeholder="Add officer remark or verification note..."
                          value={claimRemark[claim.id] || ''}
                          onChange={(e) =>
                            setClaimRemark({ ...claimRemark, [claim.id]: e.target.value })
                          }
                          className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-indigo-500"
                        />
                      </div>

                      <div className="flex items-center gap-2 justify-end">
                        <button
                          disabled={updatingClaimId === claim.id}
                          onClick={() => handleUpdateClaim(claim.id, 'Under Review')}
                          className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-sky-50 text-sky-700 hover:bg-sky-100 border border-sky-200 transition cursor-pointer"
                        >
                          Mark Under Review
                        </button>
                        <button
                          disabled={updatingClaimId === claim.id}
                          onClick={() => handleUpdateClaim(claim.id, 'Approved')}
                          className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition cursor-pointer shadow-2xs flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Approve Claim</span>
                        </button>
                        <button
                          disabled={updatingClaimId === claim.id}
                          onClick={() => handleUpdateClaim(claim.id, 'Completed')}
                          className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-teal-600 text-white hover:bg-teal-700 transition cursor-pointer shadow-2xs"
                        >
                          Mark Picked Up (Returned)
                        </button>
                        <button
                          disabled={updatingClaimId === claim.id}
                          onClick={() => handleUpdateClaim(claim.id, 'Rejected')}
                          className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 transition cursor-pointer"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Campus Inventory Moderation */}
      {activeTab === 'items' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Campus Inventory Moderation</h2>
              <p className="text-xs text-slate-500">
                Inspect, update recovery statuses, or delete inappropriate listings across all campus zones.
              </p>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Filter items..."
                value={itemSearch}
                onChange={(e) => setItemSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px] bg-slate-50/50">
                  <th className="p-3">Item</th>
                  <th className="p-3">Type</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Location</th>
                  <th className="p-3">Date</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {safeAllItems
                  .filter((i) =>
                    itemSearch
                      ? i.title.toLowerCase().includes(itemSearch.toLowerCase()) ||
                        i.category.toLowerCase().includes(itemSearch.toLowerCase())
                      : true
                  )
                  .map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/60 transition">
                      <td className="p-3">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={item.image}
                            alt=""
                            className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                          />
                          <div className="min-w-0">
                            <span
                              onClick={() => onViewItem(item)}
                              className="font-bold text-slate-900 hover:text-indigo-600 transition cursor-pointer truncate block max-w-[200px]"
                            >
                              {item.title}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono block">
                              ID: {item.id}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="p-3">
                        <Badge status={item.type} />
                      </td>
                      <td className="p-3 text-slate-600">{item.category}</td>
                      <td className="p-3 text-slate-600 truncate max-w-[150px]">{item.location}</td>
                      <td className="p-3 text-slate-500 whitespace-nowrap">{item.date}</td>
                      <td className="p-3">
                        <select
                          value={item.status}
                          onChange={(e) => handleUpdateItemStatus(item.id, e.target.value as ItemStatus)}
                          className="text-[11px] font-semibold bg-slate-100 border border-slate-200 rounded-lg px-2 py-1 text-slate-800"
                        >
                          <option value="LOST">LOST</option>
                          <option value="FOUND">FOUND</option>
                          <option value="MATCHED">MATCHED</option>
                          <option value="CLAIMED">CLAIMED</option>
                          <option value="VERIFIED">VERIFIED</option>
                          <option value="RETURNED">RETURNED</option>
                        </select>
                      </td>
                      <td className="p-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => onViewItem(item)}
                            className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition"
                            title="Inspect details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteItem(item.id)}
                            className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition"
                            title="Remove listing"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Analytics & Hotspots */}
      {activeTab === 'overview' && stats && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Category breakdown */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
                <Tag className="w-4 h-4 text-indigo-600" />
                <span>Lost & Found Items by Category</span>
              </h3>
              <div className="space-y-2.5 text-xs">
                {Object.entries(stats.categoryCounts).map(([category, count]) => {
                  const numCount = Number(count) || 0;
                  const total = allItems.length || 1;
                  const percentage = Math.round((numCount / total) * 100);
                  return (
                    <div key={category} className="space-y-1">
                      <div className="flex items-center justify-between text-slate-700">
                        <span className="font-medium">{category}</span>
                        <span className="font-bold">{numCount} items ({percentage}%)</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-indigo-600 h-2 rounded-full transition-all"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Campus Hotspots */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-emerald-600" />
                <span>Report Hotspots by Campus Location</span>
              </h3>
              <div className="space-y-2.5 text-xs">
                {Object.entries(stats.locationCounts).map(([location, count]) => {
                  const numCount = Number(count) || 0;
                  const total = allItems.length || 1;
                  const percentage = Math.round((numCount / total) * 100);
                  return (
                    <div key={location} className="space-y-1">
                      <div className="flex items-center justify-between text-slate-700">
                        <span className="font-medium">{location}</span>
                        <span className="font-bold">{numCount} reports</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-emerald-500 h-2 rounded-full transition-all"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: User Directory */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Campus User Management</h2>
              <p className="text-xs text-slate-500">
                Manage roles and permissions for students, staff, and campus safety officers.
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by name or email..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px] bg-slate-50/50">
                  <th className="p-3">User</th>
                  <th className="p-3">Campus ID</th>
                  <th className="p-3">Department</th>
                  <th className="p-3">Role</th>
                  <th className="p-3">Created</th>
                  <th className="p-3 text-right">Assign Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {safeAllUsers
                  .filter((u) =>
                    userSearch
                      ? u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
                        u.email.toLowerCase().includes(userSearch.toLowerCase())
                      : true
                  )
                  .map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/60 transition">
                      <td className="p-3">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={u.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${u.name}`}
                            alt=""
                            className="w-8 h-8 rounded-lg object-cover border border-slate-200"
                          />
                          <div>
                            <span className="font-bold text-slate-900 block">{u.name}</span>
                            <span className="text-[11px] text-slate-500">{u.email}</span>
                          </div>
                        </div>
                      </td>
                      <td className="p-3 font-mono text-slate-600">{u.studentStaffId}</td>
                      <td className="p-3 text-slate-600">{u.department || 'N/A'}</td>
                      <td className="p-3">
                        <Badge status={u.role} />
                      </td>
                      <td className="p-3 text-slate-400">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                      <td className="p-3 text-right">
                        <select
                          value={u.role}
                          onChange={(e) => handleUserRoleChange(u.id, e.target.value)}
                          className="text-xs bg-slate-100 border border-slate-200 rounded-lg px-2 py-1 text-slate-800"
                        >
                          <option value="STUDENT">Student</option>
                          <option value="STAFF">Faculty/Staff</option>
                          <option value="ADMIN">Administrator</option>
                        </select>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 5: Flagged Content */}
      {activeTab === 'reports' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">User Flagged Content & Inappropriate Reports</h2>
            <p className="text-xs text-slate-500">
              Community moderation flags for duplicates, spam, or inappropriate posts.
            </p>
          </div>

          {allReports.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">
              No flagged content reported by students or staff.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {allReports.map((report) => (
                <div key={report.id} className="py-3 flex items-start justify-between gap-4 text-xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{report.itemTitle || report.itemId}</span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 font-bold">
                        {report.status}
                      </span>
                    </div>
                    <p className="text-slate-600 mt-0.5">Reason: "{report.reason}"</p>
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      Reported by {report.reporterName || report.reporterId} on{' '}
                      {new Date(report.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={async () => {
                        await api.admin.updateReportStatus(report.id, 'RESOLVED');
                        showToast('Report marked as resolved', 'success');
                        onRefreshData();
                      }}
                      className="px-2.5 py-1 text-xs bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg border border-emerald-200 font-medium"
                    >
                      Resolve
                    </button>
                    <button
                      onClick={async () => {
                        await api.admin.updateReportStatus(report.id, 'DISMISSED');
                        showToast('Report dismissed', 'info');
                        onRefreshData();
                      }}
                      className="px-2.5 py-1 text-xs bg-slate-100 text-slate-600 hover:bg-slate-200 rounded-lg font-medium"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
