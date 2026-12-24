import React from 'react';
import { ItemStatus, ClaimStatus, ItemCategory, UserRole } from '../../types';

interface BadgeProps {
  status?: ItemStatus | ClaimStatus | UserRole | string;
  category?: ItemCategory;
  variant?: 'solid' | 'subtle' | 'outline';
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  status,
  category,
  variant = 'subtle',
  className = '',
}) => {
  if (category) {
    return (
      <span
        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200/80 ${className}`}
      >
        {category}
      </span>
    );
  }

  // Color mappings
  let colorStyles = 'bg-gray-100 text-gray-800 border-gray-200';

  switch (status) {
    case 'LOST':
    case 'Searching':
      colorStyles = 'bg-rose-50 text-rose-700 border-rose-200';
      break;
    case 'FOUND':
      colorStyles = 'bg-emerald-50 text-emerald-700 border-emerald-200';
      break;
    case 'MATCHED':
    case 'Potential Match':
      colorStyles = 'bg-amber-50 text-amber-800 border-amber-300 animate-pulse';
      break;
    case 'CLAIMED':
    case 'Claim/Verification':
      colorStyles = 'bg-indigo-50 text-indigo-700 border-indigo-200';
      break;
    case 'VERIFIED':
      colorStyles = 'bg-purple-50 text-purple-700 border-purple-200';
      break;
    case 'RETURNED':
    case 'Recovered':
    case 'Completed':
      colorStyles = 'bg-teal-50 text-teal-800 border-teal-200';
      break;
    case 'Closed':
      colorStyles = 'bg-slate-100 text-slate-600 border-slate-300';
      break;

    // Claims
    case 'Pending':
      colorStyles = 'bg-amber-50 text-amber-700 border-amber-200';
      break;
    case 'Under Review':
      colorStyles = 'bg-sky-50 text-sky-700 border-sky-200';
      break;
    case 'Approved':
      colorStyles = 'bg-emerald-50 text-emerald-700 border-emerald-200';
      break;
    case 'Rejected':
      colorStyles = 'bg-rose-50 text-rose-700 border-rose-200';
      break;

    // Roles
    case 'ADMIN':
      colorStyles = 'bg-indigo-100 text-indigo-800 border-indigo-300 font-semibold';
      break;
    case 'STAFF':
      colorStyles = 'bg-blue-50 text-blue-700 border-blue-200';
      break;
    case 'STUDENT':
      colorStyles = 'bg-emerald-50 text-emerald-700 border-emerald-200';
      break;
  }

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${colorStyles} ${className}`}
    >
      <span className="w-1.5 h-1.5 rounded-full mr-1.5 bg-current opacity-70" />
      {status}
    </span>
  );
};
