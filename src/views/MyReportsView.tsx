import React, { useState } from 'react';
import {
  Package,
  PlusCircle,
  Trash2,
  CheckCircle2,
  Eye,
  MapPin,
  Calendar,
  Sparkles,
  LayoutGrid,
  Table as TableIcon,
  Clock,
  XCircle,
  Edit3,
} from 'lucide-react';
import { Item, User } from '../types';
import { Badge } from '../components/common/Badge';
import { EmptyState } from '../components/common/EmptyState';
import { api } from '../api';
import { useToast } from '../context/ToastContext';

interface MyReportsViewProps {
  myItems: Item[];
  currentUser: User;
  onViewItem: (item: Item) => void;
  onRefresh: () => void;
  onNavigate: (view: string) => void;
}

export const MyReportsView: React.FC<MyReportsViewProps> = ({
  myItems = [],
  currentUser,
  onViewItem,
  onRefresh,
  onNavigate,
}) => {
  const { showToast } = useToast();
  const [filterType, setFilterType] = useState<'ALL' | 'LOST' | 'FOUND'>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  const safeMyItems = Array.isArray(myItems) ? myItems : [];

  const handleDelete = async (itemId: string) => {
    if (!confirm('Are you sure you want to withdraw this item report?')) return;
    const res = await api.items.delete(itemId);
    if (res.success) {
      showToast('Item report removed.', 'info');
      onRefresh();
    }
  };

  const handleMarkReturned = async (itemId: string) => {
    const res = await api.items.update(itemId, { status: 'Recovered' });
    if (res.success) {
      showToast('Item marked as successfully recovered and returned!', 'success');
      onRefresh();
    }
  };

  const handleCloseReport = async (itemId: string) => {
    if (!confirm('Are you sure you want to close this report?')) return;
    const res = await api.items.update(itemId, { status: 'Closed' });
    if (res.success) {
      showToast('Report marked as Closed.', 'info');
      onRefresh();
    }
  };

  const displayedItems = safeMyItems.filter((item) => {
    if (filterType !== 'ALL' && item.type !== filterType) return false;
    if (filterStatus !== 'ALL') {
      if (item.status !== filterStatus) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6 pb-16">
      {/* Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center font-bold">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              My Campus Reports
            </h1>
            <p className="text-xs text-slate-500">
              Track lifecycle statuses, review match opportunities, and update recovery status.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* View Mode Toggle */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 mr-2">
            <button
              onClick={() => setViewMode('cards')}
              className={`p-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                viewMode === 'cards' ? 'bg-white shadow-xs text-slate-900' : 'text-slate-500 hover:text-slate-900'
              }`}
              title="Card View"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                viewMode === 'table' ? 'bg-white shadow-xs text-slate-900' : 'text-slate-500 hover:text-slate-900'
              }`}
              title="Table View"
            >
              <TableIcon className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            onClick={() => onNavigate('report-lost')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Report Lost</span>
          </button>
          <button
            onClick={() => onNavigate('report-found')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Report Found</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs and Status Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2 flex-wrap">
          {(['ALL', 'LOST', 'FOUND'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setFilterType(t)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                filterType === t
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {t === 'ALL' ? 'All My Reports' : t === 'LOST' ? 'Lost Items' : 'Found Items'} (
              {t === 'ALL'
                ? safeMyItems.length
                : safeMyItems.filter((i) => i.type === t).length}
              )
            </button>
          ))}
        </div>

        {/* Status Dropdown */}
        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-400 text-[11px] font-semibold">Status:</span>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1 text-slate-800 text-xs font-medium"
          >
            <option value="ALL">All Statuses</option>
            <option value="Searching">Searching</option>
            <option value="Potential Match">Potential Match</option>
            <option value="Claim/Verification">Claim/Verification</option>
            <option value="Recovered">Recovered</option>
            <option value="Closed">Closed</option>
          </select>
        </div>
      </div>

      {/* List / Table */}
      {displayedItems.length === 0 ? (
        <EmptyState
          title="You haven't reported any items yet."
          description={
            safeMyItems.length === 0
              ? 'When you report a lost or found item, it will appear here for you to track status, view potential matches, and manage updates.'
              : 'You have no reports matching the selected filters.'
          }
          actionLabel="Report Lost Item"
          onAction={() => onNavigate('report-lost')}
        />
      ) : viewMode === 'table' ? (
        /* TABLE VIEW (Requirement 9) */
        <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-3 px-4">Item</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-center">Matches</th>
                  <th className="py-3 px-4">Created Date</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayedItems.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={item.image}
                          alt=""
                          className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                          referrerPolicy="no-referrer"
                        />
                        <div className="min-w-0">
                          <button
                            onClick={() => onViewItem(item)}
                            className="font-bold text-slate-900 hover:text-emerald-600 truncate block text-left"
                          >
                            {item.title}
                          </button>
                          <span className="text-[10px] text-slate-400 font-mono">#{item.id}</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <Badge status={item.type} />
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-700">{item.category}</td>
                    <td className="py-3 px-4 text-slate-600">{item.location}</td>
                    <td className="py-3 px-4 text-slate-600">{item.date}</td>
                    <td className="py-3 px-4">
                      <Badge status={item.status || (item.type === 'LOST' ? 'Searching' : 'FOUND')} />
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="inline-flex items-center gap-1 font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px]">
                        <Sparkles className="w-3 h-3 text-amber-500" />
                        {item.matchCount ?? (item.status === 'Potential Match' ? 1 : 0)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-400 text-[11px]">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => onViewItem(item)}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg font-semibold text-[11px] cursor-pointer"
                        >
                          Open
                        </button>
                        {item.status !== 'Closed' && (
                          <button
                            onClick={() => handleCloseReport(item.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"
                            title="Close report"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* CARD VIEW (Requirement 9) */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {displayedItems.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs flex flex-col justify-between space-y-3"
            >
              <div className="flex gap-3.5">
                <img
                  src={item.image}
                  alt=""
                  className="w-20 h-20 rounded-xl object-cover border border-slate-200 shrink-0"
                  referrerPolicy="no-referrer"
                />
                <div className="min-w-0 flex-1 space-y-1 text-xs">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Badge status={item.type} />
                    <Badge status={item.status || (item.type === 'LOST' ? 'Searching' : 'FOUND')} />
                    {(item.matchCount || item.status === 'Potential Match') && (
                      <span className="inline-flex items-center gap-1 font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px]">
                        <Sparkles className="w-2.5 h-2.5 text-amber-600" />
                        {item.matchCount || 1} match{(item.matchCount || 1) > 1 ? 'es' : ''}
                      </span>
                    )}
                  </div>
                  <h3
                    onClick={() => onViewItem(item)}
                    className="font-bold text-slate-900 text-sm hover:text-emerald-600 transition cursor-pointer truncate"
                  >
                    {item.title}
                  </h3>
                  <p className="text-slate-500 text-[11px] line-clamp-1">{item.description}</p>
                  <div className="flex items-center gap-3 text-slate-400 text-[10px] pt-1">
                    <span>📍 {item.location}</span>
                    <span>📅 {item.date}</span>
                    <span>• Created {new Date(item.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>

              {/* Action Toolbar */}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                <button
                  onClick={() => onViewItem(item)}
                  className="inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-800 font-bold cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Open Report</span>
                </button>

                <div className="flex items-center gap-2">
                  {item.status !== 'Recovered' && item.status !== 'RETURNED' && item.status !== 'Closed' && (
                    <button
                      onClick={() => handleMarkReturned(item.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg text-xs font-semibold border border-emerald-200 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Recovered</span>
                    </button>
                  )}
                  {item.status !== 'Closed' && (
                    <button
                      onClick={() => handleCloseReport(item.id)}
                      className="px-2 py-1 text-slate-500 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg text-xs font-medium cursor-pointer"
                      title="Close Report"
                    >
                      Close
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                    title="Withdraw report"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
