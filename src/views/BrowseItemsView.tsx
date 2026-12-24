import React, { useState, useMemo } from 'react';
import { Search, LayoutGrid, List, Sparkles } from 'lucide-react';
import { Item, User } from '../types';
import { ItemCard } from '../components/items/ItemCard';
import { ItemFilters } from '../components/items/ItemFilters';
import { EmptyState } from '../components/common/EmptyState';

interface BrowseItemsViewProps {
  items: Item[];
  currentUser: User | null;
  onViewItem: (item: Item) => void;
  onClaimItem: (item: Item) => void;
  onNavigate: (view: string) => void;
  initialSearch?: string;
}

export const BrowseItemsView: React.FC<BrowseItemsViewProps> = ({
  items = [],
  currentUser,
  onViewItem,
  onClaimItem,
  onNavigate,
  initialSearch = '',
}) => {
  const [search, setSearch] = useState(initialSearch);
  const [selectedType, setSelectedType] = useState('ALL');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedLocation, setSelectedLocation] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [sortBy, setSortBy] = useState('newest');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const handleReset = () => {
    setSearch('');
    setSelectedType('ALL');
    setSelectedCategory('ALL');
    setSelectedLocation('ALL');
    setSelectedStatus('ALL');
    setSortBy('newest');
  };

  const safeItems = Array.isArray(items) ? items : [];

  const filteredItems = useMemo(() => {
    return safeItems
      .filter((item) => {
        // Search
        if (search.trim()) {
          const q = search.toLowerCase();
          const match =
            item.title.toLowerCase().includes(q) ||
            item.description.toLowerCase().includes(q) ||
            item.location.toLowerCase().includes(q) ||
            (item.brand && item.brand.toLowerCase().includes(q)) ||
            (item.color && item.color.toLowerCase().includes(q)) ||
            item.category.toLowerCase().includes(q);
          if (!match) return false;
        }

        // Type
        if (selectedType !== 'ALL' && item.type !== selectedType) {
          return false;
        }

        // Category
        if (selectedCategory !== 'ALL' && item.category !== selectedCategory) {
          return false;
        }

        // Location
        if (selectedLocation !== 'ALL' && !item.location.includes(selectedLocation)) {
          return false;
        }

        // Status
        if (selectedStatus !== 'ALL' && item.status !== selectedStatus) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'newest') {
          return new Date(b.date).getTime() - new Date(a.date).getTime();
        }
        if (sortBy === 'oldest') {
          return new Date(a.date).getTime() - new Date(b.date).getTime();
        }
        if (sortBy === 'title') {
          return a.title.localeCompare(b.title);
        }
        return 0;
      });
  }, [items, search, selectedType, selectedCategory, selectedLocation, selectedStatus, sortBy]);

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Campus Lost & Found Directory
          </h1>
          <p className="text-xs text-slate-500">
            Search active reports across libraries, dorms, dining halls, and academic buildings.
          </p>
        </div>

        {/* Layout Mode Switcher */}
        <div className="flex items-center gap-2 self-end sm:self-auto">
          <div className="flex items-center p-1 bg-white border border-slate-200 rounded-xl shadow-2xs">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg transition cursor-pointer ${
                viewMode === 'grid' ? 'bg-slate-100 text-slate-900' : 'text-slate-400 hover:text-slate-700'
              }`}
              title="Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-lg transition cursor-pointer ${
                viewMode === 'list' ? 'bg-slate-100 text-slate-900' : 'text-slate-400 hover:text-slate-700'
              }`}
              title="Compact View"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Instant Search Bar */}
      <div className="relative">
        <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          id="browse-search-input"
          type="text"
          placeholder="Search items by keywords, brand, color, location..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-12 pr-4 py-3 bg-white border border-slate-200/90 rounded-2xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 shadow-xs focus:outline-none focus:border-emerald-500"
        />
        {search && (
          <button
            onClick={() => setSearch('')}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-700"
          >
            Clear
          </button>
        )}
      </div>

      {/* Filter Panel */}
      <ItemFilters
        selectedType={selectedType}
        onSelectType={setSelectedType}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        selectedLocation={selectedLocation}
        onSelectLocation={setSelectedLocation}
        selectedStatus={selectedStatus}
        onSelectStatus={setSelectedStatus}
        sortBy={sortBy}
        onSelectSort={setSortBy}
        onReset={handleReset}
        totalCount={filteredItems.length}
      />

      {/* Results Grid / List */}
      {filteredItems.length === 0 ? (
        <EmptyState
          title={
            selectedType === 'FOUND'
              ? 'No found items have been reported yet.'
              : selectedType === 'LOST'
                ? 'No missing items have been reported yet.'
                : 'No campus items have been reported yet.'
          }
          description={
            selectedType === 'FOUND'
              ? 'When items are found on campus and turned in to campus safety or reception, they will appear here.'
              : selectedType === 'LOST'
                ? 'When students or staff report lost belongings on campus, they will be listed here.'
                : 'When students or staff report lost or found belongings on campus, they will appear here.'
          }
          actionLabel={selectedType === 'FOUND' ? 'Report Found Item' : 'Report Lost Item'}
          onAction={() => onNavigate(selectedType === 'FOUND' ? 'report-found' : 'report-lost')}
        />
      ) : (
        <div
          className={
            viewMode === 'grid'
              ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5'
              : 'space-y-3'
          }
        >
          {filteredItems.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              currentUser={currentUser}
              onView={onViewItem}
              onClaim={onClaimItem}
            />
          ))}
        </div>
      )}
    </div>
  );
};
