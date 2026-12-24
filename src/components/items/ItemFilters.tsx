import React from 'react';
import { Filter, RotateCcw } from 'lucide-react';
import { ItemCategory } from '../../types';

export const CAMPUS_LOCATIONS = [
  'All Locations',
  'Library',
  'Canteen',
  'Classroom',
  'Laboratory',
  'Auditorium',
  'Parking Area',
  'Hostel',
  'Sports Ground',
  'Bus Area',
  'Science Library',
  'Student Union Plaza',
  'Campus Dining Commons',
  'Athletic Center & Gym',
  'Other',
];

export const CATEGORIES: ItemCategory[] = [
  'Electronics',
  'Documents',
  'Wallet/Purse',
  'Keys',
  'Bags',
  'Clothing',
  'Umbrella',
  'Books',
  'Water Bottle',
  'Accessories',
  'ID/Cards',
  'Other',
];

interface ItemFiltersProps {
  selectedType: string;
  onSelectType: (type: string) => void;
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  selectedLocation: string;
  onSelectLocation: (loc: string) => void;
  selectedStatus: string;
  onSelectStatus: (status: string) => void;
  sortBy: string;
  onSelectSort: (sort: string) => void;
  onReset: () => void;
  totalCount: number;
}

export const ItemFilters: React.FC<ItemFiltersProps> = ({
  selectedType,
  onSelectType,
  selectedCategory,
  onSelectCategory,
  selectedLocation,
  onSelectLocation,
  selectedStatus,
  onSelectStatus,
  sortBy,
  onSelectSort,
  onReset,
  totalCount,
}) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-4">
      {/* Top row: Type switcher tabs and result count */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center p-1 bg-slate-100 rounded-xl max-w-fit">
          <button
            onClick={() => onSelectType('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              selectedType === 'ALL' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            All Items
          </button>
          <button
            onClick={() => onSelectType('LOST')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              selectedType === 'LOST'
                ? 'bg-rose-50 text-rose-700 shadow-xs border border-rose-200'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Lost
          </button>
          <button
            onClick={() => onSelectType('FOUND')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              selectedType === 'FOUND'
                ? 'bg-emerald-50 text-emerald-700 shadow-xs border border-emerald-200'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Found
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-500">
          <span>Showing <strong className="text-slate-900">{totalCount}</strong> listings</span>
          <button
            onClick={onReset}
            className="inline-flex items-center gap-1 text-slate-400 hover:text-slate-700 transition cursor-pointer text-xs"
            title="Reset all filters"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Filter selectors */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Category */}
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
            Category
          </label>
          <select
            id="filter-category"
            value={selectedCategory}
            onChange={(e) => onSelectCategory(e.target.value)}
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-slate-800 focus:outline-none focus:border-emerald-500"
          >
            <option value="ALL">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* Location */}
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
            Campus Location
          </label>
          <select
            id="filter-location"
            value={selectedLocation}
            onChange={(e) => onSelectLocation(e.target.value)}
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-slate-800 focus:outline-none focus:border-emerald-500"
          >
            {CAMPUS_LOCATIONS.map((loc) => (
              <option key={loc} value={loc === 'All Locations' ? 'ALL' : loc}>
                {loc}
              </option>
            ))}
          </select>
        </div>

        {/* Status */}
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
            Status
          </label>
          <select
            id="filter-status"
            value={selectedStatus}
            onChange={(e) => onSelectStatus(e.target.value)}
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-slate-800 focus:outline-none focus:border-emerald-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="LOST">Active Lost</option>
            <option value="FOUND">Active Found</option>
            <option value="MATCHED">Matched</option>
            <option value="CLAIMED">Claim In Progress</option>
            <option value="VERIFIED">Verified</option>
            <option value="RETURNED">Returned / Recovered</option>
          </select>
        </div>

        {/* Sort */}
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
            Sort By
          </label>
          <select
            id="filter-sort"
            value={sortBy}
            onChange={(e) => onSelectSort(e.target.value)}
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-slate-800 focus:outline-none focus:border-emerald-500"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="title">Alphabetical (Title)</option>
          </select>
        </div>
      </div>
    </div>
  );
};
