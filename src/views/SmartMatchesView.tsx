import React from 'react';
import { Sparkles, ArrowRight, ShieldCheck, CheckCircle2, AlertCircle, X, MapPin, Calendar, Tag } from 'lucide-react';
import { Match, Item, User } from '../types';
import { EmptyState } from '../components/common/EmptyState';
import { api } from '../api';
import { useToast } from '../context/ToastContext';

interface SmartMatchesViewProps {
  matches: Match[];
  currentUser: User;
  onViewItem: (item: Item) => void;
  onClaimItem: (item: Item) => void;
  onRefreshMatches: () => void;
  onNavigate: (view: string) => void;
}

export const SmartMatchesView: React.FC<SmartMatchesViewProps> = ({
  matches = [],
  currentUser,
  onViewItem,
  onClaimItem,
  onRefreshMatches,
  onNavigate,
}) => {
  const { showToast } = useToast();
  const safeMatches = Array.isArray(matches) ? matches : [];

  const handleDismiss = async (matchId: string) => {
    const res = await api.matches.dismiss(matchId);
    if (res.success) {
      showToast('Match dismissed from your active feed.', 'info');
      onRefreshMatches();
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center font-bold">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Smart Matches & Correlation Engine
            </h1>
            <p className="text-xs text-slate-500">
              Automated cross-referencing between your reported lost belongings and items turned in by others.
            </p>
          </div>
        </div>

        <button
          onClick={onRefreshMatches}
          className="text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 px-3.5 py-2 rounded-xl transition cursor-pointer self-start sm:self-auto border border-amber-200"
        >
          Re-check Matches
        </button>
      </div>

      {/* Logic explanation banner */}
      <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200/80 rounded-2xl p-4 text-xs text-amber-900 flex items-start gap-3 shadow-2xs">
        <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold">How Match Scores are Calculated</p>
          <p className="text-amber-800/90 text-[11px] leading-relaxed">
            Our campus algorithm evaluates <strong>Category</strong> (+30%), <strong>Location Proximity</strong> (+25%),{' '}
            <strong>Date Temporal Alignment</strong> (+15%), <strong>Brand & Color</strong> (+15%), and{' '}
            <strong>Keyword Title Tokens</strong> (+15%). Items with ≥60% score are flagged for your review.
          </p>
        </div>
      </div>

      {safeMatches.length === 0 ? (
        <EmptyState
          title="No potential matches yet."
          description="As soon as another campus member or security officer reports an item matching your lost belongings, it will appear here automatically."
          actionLabel="View My Lost Reports"
          onAction={() => onNavigate('my-reports')}
        />
      ) : (
        <div className="space-y-4">
          {safeMatches.map((match) => {
            const lostItem = match.lostItem;
            const foundItem = match.foundItem;
            const isHigh = match.matchScore >= 70;

            return (
              <div
                key={match.id}
                className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-sm space-y-4 hover:border-amber-300 transition"
              >
                {/* Top Match Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <div
                      className={`px-3 py-1 rounded-full text-xs font-extrabold flex items-center gap-1.5 shadow-2xs ${
                        isHigh ? 'bg-amber-500 text-white' : 'bg-slate-800 text-white'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{match.matchScore}% Match Probability</span>
                    </div>

                    <span className="text-xs text-slate-500">
                      Identified {new Date(match.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <button
                    onClick={() => handleDismiss(match.id)}
                    className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-700 transition cursor-pointer self-start sm:self-auto"
                    title="Dismiss match"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Not my item</span>
                  </button>
                </div>

                {/* Side-by-side comparison */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Left: Your Reported Item */}
                  <div className="p-4 rounded-2xl bg-rose-50/50 border border-rose-100 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 bg-rose-100/70 px-2 py-0.5 rounded-md">
                        Your Lost Report
                      </span>
                      {lostItem && (
                        <button
                          onClick={() => onViewItem(lostItem)}
                          className="text-[11px] text-rose-700 hover:underline font-semibold"
                        >
                          View Details
                        </button>
                      )}
                    </div>

                    {lostItem ? (
                      <div className="flex gap-3">
                        <img
                          src={lostItem.image}
                          alt=""
                          className="w-16 h-16 rounded-xl object-cover border border-rose-200 shrink-0"
                        />
                        <div className="min-w-0 flex-1 space-y-1 text-xs">
                          <h4 className="font-bold text-slate-900 truncate">{lostItem.title}</h4>
                          <div className="flex items-center gap-1 text-slate-600 text-[11px]">
                            <MapPin className="w-3 h-3 text-slate-400" />
                            <span className="truncate">{lostItem.location}</span>
                          </div>
                          <div className="flex items-center gap-1 text-slate-600 text-[11px]">
                            <Calendar className="w-3 h-3 text-slate-400" />
                            <span>Lost {lostItem.date}</span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400">Item report unavailable.</p>
                    )}
                  </div>

                  {/* Right: The Discovered / Turned-In Item */}
                  <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-100 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-100/70 px-2 py-0.5 rounded-md">
                        Discovered Item in Campus Custody
                      </span>
                      {foundItem && (
                        <button
                          onClick={() => onViewItem(foundItem)}
                          className="text-[11px] text-emerald-700 hover:underline font-semibold"
                        >
                          View Details
                        </button>
                      )}
                    </div>

                    {foundItem ? (
                      <div className="flex gap-3">
                        <img
                          src={foundItem.image}
                          alt=""
                          className="w-16 h-16 rounded-xl object-cover border border-emerald-200 shrink-0"
                        />
                        <div className="min-w-0 flex-1 space-y-1 text-xs">
                          <h4 className="font-bold text-slate-900 truncate">{foundItem.title}</h4>
                          <div className="flex items-center gap-1 text-slate-600 text-[11px]">
                            <MapPin className="w-3 h-3 text-slate-400" />
                            <span className="truncate">{foundItem.location}</span>
                          </div>
                          <div className="flex items-center gap-1 text-slate-600 text-[11px]">
                            <Calendar className="w-3 h-3 text-slate-400" />
                            <span>Found {foundItem.date}</span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400">Item record unavailable.</p>
                    )}
                  </div>
                </div>

                {/* Action Bar */}
                <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <p className="text-slate-500 text-[11px]">
                    Custody status: <strong>{foundItem?.currentCustody || 'Turned in'}</strong>
                  </p>

                  <div className="flex items-center gap-2">
                    {foundItem && (
                      <button
                        onClick={() => onViewItem(foundItem)}
                        className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold transition cursor-pointer"
                      >
                        Inspect Listing
                      </button>
                    )}
                    {foundItem && (
                      <button
                        onClick={() => onClaimItem(foundItem)}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition cursor-pointer shadow-xs"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        <span>Submit Ownership Claim</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
