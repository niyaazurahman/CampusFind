import React from 'react';
import { MapPin, Calendar, Tag, ShieldCheck } from 'lucide-react';
import { Item, User } from '../../types';
import { Badge } from '../common/Badge';

interface ItemCardProps {
  item: Item;
  currentUser: User | null;
  onView: (item: Item) => void;
  onClaim?: (item: Item) => void;
  matchScore?: number;
}

export const ItemCard: React.FC<ItemCardProps> = ({
  item,
  currentUser,
  onView,
  onClaim,
  matchScore,
}) => {
  const isOwner = currentUser?.id === item.userId;
  const canClaim =
    item.type === 'FOUND' &&
    !isOwner &&
    currentUser &&
    item.status !== 'RETURNED' &&
    item.status !== 'VERIFIED';

  return (
    <div
      id={`item-card-${item.id}`}
      className="group bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md hover:border-slate-300 transition-all duration-200 overflow-hidden flex flex-col"
    >
      {/* Image and Header Badges */}
      <div className="relative aspect-16/10 bg-slate-100 overflow-hidden">
        <img
          src={item.image}
          alt={item.title}
          className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
          loading="lazy"
        />

        {/* Top Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 z-10">
          <Badge status={item.type} />
          <Badge status={item.status} />
        </div>

        {/* Potential Match Score Ribbon */}
        {matchScore !== undefined && matchScore > 0 && (
          <div className="absolute top-3 right-3 z-10 bg-amber-500/95 text-white text-[11px] font-bold px-2 py-0.5 rounded-full shadow-sm flex items-center gap-1 backdrop-blur-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
            {matchScore}% Match
          </div>
        )}

        <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between text-[11px] text-white/90 drop-shadow-md font-medium">
          <span className="bg-slate-900/60 px-2 py-0.5 rounded-md backdrop-blur-xs">
            {item.category}
          </span>
          {item.brand && (
            <span className="bg-slate-900/60 px-2 py-0.5 rounded-md backdrop-blur-xs truncate max-w-[120px]">
              {item.brand}
            </span>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <h3
            onClick={() => onView(item)}
            className="font-bold text-slate-900 text-sm sm:text-base leading-snug line-clamp-1 hover:text-emerald-600 transition cursor-pointer"
            title={item.title}
          >
            {item.title}
          </h3>

          <p className="text-xs text-slate-500 line-clamp-2 mt-1.5 leading-relaxed">
            {item.description}
          </p>

          <div className="mt-3 space-y-1.5 text-xs text-slate-600">
            <div className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{item.location}</span>
            </div>

            <div className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>
                {item.type === 'LOST' ? 'Lost on' : 'Found on'}{' '}
                {new Date(item.date).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </span>
            </div>

            {item.color && (
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <Tag className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>Color: {item.color}</span>
              </div>
            )}
          </div>
        </div>

        {/* Actions Footer */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
          <button
            id={`btn-view-item-${item.id}`}
            onClick={() => onView(item)}
            className="flex-1 py-1.5 px-3 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition text-center cursor-pointer"
          >
            Details
          </button>

          {canClaim && onClaim && (
            <button
              id={`btn-claim-item-${item.id}`}
              onClick={() => onClaim(item)}
              className="py-1.5 px-3 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 transition flex items-center gap-1 cursor-pointer shadow-xs"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Claim</span>
            </button>
          )}

          {isOwner && (
            <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-1 rounded-lg">
              Your Report
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
