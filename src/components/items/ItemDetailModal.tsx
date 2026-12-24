import React, { useState } from 'react';
import {
  MapPin,
  Calendar,
  Tag,
  ShieldCheck,
  Building2,
  Lock,
  Flag,
  Sparkles,
  Share2,
  CheckCircle2,
  Edit3,
  XCircle,
  Clock,
  Save,
  X,
} from 'lucide-react';
import { Item, User, ItemCategory, ItemStatus } from '../../types';
import { Modal } from '../common/Modal';
import { Badge } from '../common/Badge';
import { api } from '../../api';
import { useToast } from '../../context/ToastContext';
import { CATEGORIES, CAMPUS_LOCATIONS } from './ItemFilters';

interface ItemDetailModalProps {
  item: Item | null;
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null;
  onOpenClaim: (item: Item) => void;
  onViewMatches?: (item: Item) => void;
  onReportListing: (item: Item) => void;
  onMarkReturned?: (item: Item) => void;
  onItemUpdated?: (updatedItem: Item) => void;
}

export const ItemDetailModal: React.FC<ItemDetailModalProps> = ({
  item,
  isOpen,
  onClose,
  currentUser,
  onOpenClaim,
  onViewMatches,
  onReportListing,
  onMarkReturned,
  onItemUpdated,
}) => {
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Edit form states
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState<ItemCategory>('Other');
  const [editLocation, setEditLocation] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editBrand, setEditBrand] = useState('');
  const [editColor, setEditColor] = useState('');

  // Synchronize edit fields when entering edit mode
  const handleStartEdit = () => {
    if (!item) return;
    setEditTitle(item.title);
    setEditCategory(item.category);
    setEditLocation(item.location);
    setEditDescription(item.description);
    setEditBrand(item.brand || '');
    setEditColor(item.color || '');
    setIsEditing(true);
  };

  const handleSaveEdit = async () => {
    if (!item) return;
    if (!editTitle.trim() || !editDescription.trim()) {
      showToast('Title and description are required.', 'error');
      return;
    }

    setIsSaving(true);
    const res = await api.items.update(item.id, {
      title: editTitle.trim(),
      category: editCategory,
      location: editLocation,
      description: editDescription.trim(),
      brand: editBrand.trim() || undefined,
      color: editColor.trim() || undefined,
    });
    setIsSaving(false);

    if (res.success && res.data) {
      showToast('Report details updated successfully.', 'success');
      setIsEditing(false);
      if (onItemUpdated) onItemUpdated(res.data);
    } else {
      showToast(res.error || 'Failed to update report.', 'error');
    }
  };

  const handleCloseReport = async () => {
    if (!item) return;
    if (!confirm('Are you sure you want to close this report? It will be marked as Closed.')) return;

    const res = await api.items.update(item.id, { status: 'Closed' });
    if (res.success && res.data) {
      showToast('Report marked as Closed.', 'info');
      if (onItemUpdated) onItemUpdated(res.data);
      onClose();
    } else {
      showToast(res.error || 'Failed to close report.', 'error');
    }
  };

  const handleMarkAsRecovered = async () => {
    if (!item) return;
    const res = await api.items.update(item.id, { status: 'Recovered' });
    if (res.success && res.data) {
      showToast('Item status updated to Recovered!', 'success');
      if (onItemUpdated) onItemUpdated(res.data);
      if (onMarkReturned) onMarkReturned(res.data);
    } else {
      showToast(res.error || 'Failed to update status.', 'error');
    }
  };

  if (!item) return null;

  const isOwner = currentUser?.id === item.userId;
  const isAdmin = currentUser?.role === 'ADMIN';
  const canClaim =
    item.type === 'FOUND' &&
    !isOwner &&
    currentUser &&
    item.status !== 'RETURNED' &&
    item.status !== 'Recovered' &&
    item.status !== 'Closed' &&
    item.status !== 'VERIFIED';

  // Requirement 10: Report Timeline Stages
  // Report Created -> Searching for Match -> Potential Match Found -> Verification -> Item Recovered
  const timelineStages = [
    { key: 'created', label: 'Report Created' },
    { key: 'searching', label: 'Searching for Match' },
    { key: 'potential_match', label: 'Potential Match Found' },
    { key: 'verification', label: 'Verification' },
    { key: 'recovered', label: 'Item Recovered' },
  ];

  // Map item status to timeline active index
  const getTimelineIndex = (status: string): number => {
    if (status === 'Recovered' || status === 'RETURNED' || status === 'Completed') return 4;
    if (status === 'Claim/Verification' || status === 'CLAIMED' || status === 'VERIFIED') return 3;
    if (status === 'Potential Match' || status === 'MATCHED') return 2;
    if (status === 'Searching' || status === 'LOST' || status === 'FOUND') return 1;
    if (status === 'Closed') return -1;
    return 1;
  };

  const currentTimelineIndex = getTimelineIndex(item.status);

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={item.title}
      subtitle={`Reported ${new Date(item.createdAt).toLocaleDateString()} by ${
        item.userName || 'Campus Member'
      }`}
      maxWidth="xl"
    >
      <div className="space-y-6">
        {/* Top Media & Badges */}
        <div className="relative aspect-16/9 rounded-2xl bg-slate-100 overflow-hidden border border-slate-200">
          <img
            src={item.image}
            alt={item.title}
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
          <div className="absolute top-3 left-3 flex gap-2">
            <Badge status={item.type} />
            <Badge status={item.status} />
          </div>
          <button
            onClick={handleShare}
            className="absolute top-3 right-3 p-2 bg-slate-900/60 hover:bg-slate-900/80 text-white rounded-xl backdrop-blur-xs transition cursor-pointer text-xs flex items-center gap-1.5"
            title="Copy listing URL"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>{copied ? 'Copied!' : 'Share'}</span>
          </button>
        </div>

        {/* Requirement 10: REPORT TIMELINE */}
        <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black text-slate-500 uppercase tracking-wider">
              Report Timeline & Status
            </span>
            <span className="text-xs font-bold text-slate-700">
              Current: <strong className="text-emerald-700">{item.status}</strong>
            </span>
          </div>

          {item.status === 'Closed' ? (
            <div className="p-3 bg-slate-200/60 rounded-xl text-xs font-semibold text-slate-600 text-center flex items-center justify-center gap-2">
              <XCircle className="w-4 h-4 text-slate-500" />
              <span>This report has been marked as Closed.</span>
            </div>
          ) : (
            <div className="flex items-center justify-between relative pt-1">
              {timelineStages.map((stage, idx) => {
                const isPast = idx < currentTimelineIndex;
                const isCurrent = idx === currentTimelineIndex;

                return (
                  <div key={stage.key} className="flex flex-col items-center flex-1 text-center relative z-10 px-1">
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold transition ${
                        isCurrent
                          ? 'bg-emerald-600 text-white ring-4 ring-emerald-100 shadow-xs'
                          : isPast
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-200 text-slate-400'
                      }`}
                    >
                      {isPast ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                    </div>
                    <span
                      className={`text-[10px] font-semibold mt-1.5 leading-tight ${
                        isCurrent ? 'text-emerald-700 font-extrabold' : isPast ? 'text-slate-700' : 'text-slate-400'
                      }`}
                    >
                      {stage.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* EDIT FORM (When user clicked 'Edit Report') */}
        {isEditing ? (
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <span className="font-bold text-slate-800 text-sm">Edit Report Details</span>
              <button
                onClick={() => setIsEditing(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Item Title</label>
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-800"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Category</label>
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value as ItemCategory)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-2 text-slate-800"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Location</label>
                <select
                  value={editLocation}
                  onChange={(e) => setEditLocation(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-2 text-slate-800"
                >
                  {CAMPUS_LOCATIONS.filter((l) => l !== 'All Locations').map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Brand</label>
                <input
                  type="text"
                  value={editBrand}
                  onChange={(e) => setEditBrand(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-800"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Color</label>
                <input
                  type="text"
                  value={editColor}
                  onChange={(e) => setEditColor(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-800"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Description</label>
              <textarea
                rows={3}
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-800"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-3 py-1.5 text-slate-600 hover:bg-slate-200 rounded-xl font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={handleSaveEdit}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow-xs cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>
          </div>
        ) : (
          /* CORE DETAILS VIEW */
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-white border border-slate-200 rounded-xl flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <span className="text-slate-400 block text-[10px] font-semibold uppercase">Location</span>
                  <span className="font-semibold text-slate-800">
                    {item.location}
                    {item.specificLocation ? ` (${item.specificLocation})` : ''}
                  </span>
                </div>
              </div>

              <div className="p-3 bg-white border border-slate-200 rounded-xl flex items-start gap-2.5">
                <Calendar className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <span className="text-slate-400 block text-[10px] font-semibold uppercase">
                    {item.type === 'LOST' ? 'Date Lost' : 'Date Found'}
                  </span>
                  <span className="font-semibold text-slate-800">
                    {item.date} {item.approximateTime ? `• ${item.approximateTime}` : ''}
                  </span>
                </div>
              </div>

              <div className="p-3 bg-white border border-slate-200 rounded-xl flex items-start gap-2.5">
                <Tag className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="text-slate-400 block text-[10px] font-semibold uppercase">Category</span>
                  <span className="font-semibold text-slate-800">{item.category}</span>
                </div>
              </div>

              <div className="p-3 bg-white border border-slate-200 rounded-xl flex items-start gap-2.5">
                <Building2 className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                <div>
                  <span className="text-slate-400 block text-[10px] font-semibold uppercase">Physical Custody</span>
                  <span className="font-semibold text-slate-800">{item.currentCustody || 'With Reporter'}</span>
                </div>
              </div>
            </div>

            {/* Description */}
            <div>
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-1.5">
                Description
              </h4>
              <p className="text-xs sm:text-sm text-slate-600 bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 leading-relaxed">
                {item.description}
              </p>
            </div>

            {/* Brand and Color */}
            <div className="flex flex-wrap gap-4 text-xs">
              {item.brand && (
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold">Brand</span>
                  <span className="font-semibold text-slate-800">{item.brand}</span>
                </div>
              )}
              {item.color && (
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold">Color</span>
                  <span className="font-semibold text-slate-800">{item.color}</span>
                </div>
              )}
              {item.contactPreference && (
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold">Contact Preference</span>
                  <span className="font-semibold text-slate-800 capitalize">
                    {item.contactPreference.replace('_', ' ').toLowerCase()}
                  </span>
                </div>
              )}
            </div>

            {/* Security / Confidentiality Box */}
            <div className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-xl flex items-start gap-3 text-xs text-amber-900">
              <Lock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold block">Campus Anti-Fraud Protocol</span>
                <p className="text-[11px] text-amber-800 mt-0.5 leading-relaxed">
                  Confidential identifying features are protected from unauthorized public views to ensure honest recovery.
                </p>
                {(isOwner || isAdmin) && item.identifyingFeatures && (
                  <div className="mt-2 pt-2 border-t border-amber-200/60">
                    <span className="font-semibold text-[11px] text-amber-950">
                      {isAdmin ? 'Admin View of Secret Features:' : 'Your Secret Verification Note:'}
                    </span>
                    <p className="font-mono text-[11px] text-amber-900 mt-0.5 bg-amber-100/50 p-2 rounded-lg">
                      {item.identifyingFeatures}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Actions Bar */}
        <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => onReportListing(item)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>Flag</span>
            </button>

            {onViewMatches && (
              <button
                onClick={() => onViewMatches(item)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs text-amber-800 bg-amber-100 hover:bg-amber-200 transition cursor-pointer font-bold"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                <span>Check Potential Matches</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Requirement 10: Allow the user to edit and close their report */}
            {isOwner && !isEditing && item.status !== 'Closed' && (
              <>
                <button
                  id="btn-edit-report"
                  onClick={handleStartEdit}
                  className="inline-flex items-center gap-1 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs transition cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Report</span>
                </button>

                <button
                  id="btn-close-report"
                  onClick={handleCloseReport}
                  className="inline-flex items-center gap-1 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-rose-600 font-semibold rounded-xl text-xs transition cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Close Report</span>
                </button>
              </>
            )}

            {canClaim && (
              <button
                id="btn-modal-claim"
                onClick={() => {
                  onClose();
                  onOpenClaim(item);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-xs sm:text-sm shadow-xs transition cursor-pointer active:scale-98"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Submit Ownership Claim</span>
              </button>
            )}

            {(isOwner || isAdmin) && item.status !== 'Recovered' && item.status !== 'RETURNED' && item.status !== 'Closed' && (
              <button
                onClick={handleMarkAsRecovered}
                className="inline-flex items-center gap-2 px-3.5 py-2 bg-teal-600 hover:bg-teal-700 text-white font-semibold rounded-xl text-xs transition cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Mark Recovered</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};
