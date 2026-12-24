import React, { useState, useMemo } from 'react';
import {
  Sparkles,
  FileCheck2,
  Package,
  Search,
  ArrowRight,
  ShieldCheck,
  Bell,
  Clock,
  MapPin,
  Tag,
  Calendar,
  AlertCircle,
  Eye,
  Plus,
  Check,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { Item, Claim, Match, Notification, User, ItemCategory, ItemStatus } from '../types';
import { StatCard } from '../components/common/StatCard';
import { ItemCard } from '../components/items/ItemCard';
import { Badge } from '../components/common/Badge';
import { CATEGORIES, CAMPUS_LOCATIONS } from '../components/items/ItemFilters';
import { CampusFindLogo } from '../components/common/CampusFindLogo';

interface StudentDashboardProps {
  user: User;
  myItems: Item[];
  allRecentItems: Item[];
  myClaims: Claim[];
  myMatches: Match[];
  notifications: Notification[];
  onNavigate: (view: string) => void;
  onViewItem: (item: Item) => void;
  onClaimItem: (item: Item) => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  user,
  myItems = [],
  allRecentItems = [],
  myClaims = [],
  myMatches = [],
  notifications = [],
  onNavigate,
  onViewItem,
  onClaimItem,
}) => {
  const safeMyItems = Array.isArray(myItems) ? myItems : [];
  const safeMyClaims = Array.isArray(myClaims) ? myClaims : [];
  const safeMyMatches = Array.isArray(myMatches) ? myMatches : [];
  const safeRecentItems = Array.isArray(allRecentItems) ? allRecentItems : [];

  // Active reports by user (Lost and Found)
  const myActiveReports = useMemo(() => {
    return safeMyItems.filter((i) => i.status !== 'Closed' && i.status !== 'CLAIMED');
  }, [safeMyItems]);

  // Recently found items on campus
  const recentlyFoundItems = useMemo(() => {
    return safeRecentItems.filter((i) => i.type === 'FOUND' && i.status !== 'Closed');
  }, [safeRecentItems]);

  // Dashboard statistics
  const dashboardStats = useMemo(() => {
    const lost = safeRecentItems.filter((i) => i.type === 'LOST').length;
    const found = safeRecentItems.filter((i) => i.type === 'FOUND').length;
    const matches = safeMyMatches.length;
    const claims = safeMyClaims.length;
    const recovered = safeRecentItems.filter(
      (i) => i.status === 'RETURNED' || i.status === 'Recovered'
    ).length;
    return { lost, found, matches, claims, recovered };
  }, [safeRecentItems, safeMyMatches, safeMyClaims]);

  // Search and filter states on Dashboard
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');
  const [filterLocation, setFilterLocation] = useState('All');
  const [filterType, setFilterType] = useState('All'); // All, LOST, FOUND
  const [filterStatus, setFilterStatus] = useState('All');
  const [showFilters, setShowFilters] = useState(false);

  // Filtered recent items based on search query and filters
  const filteredDashboardItems = useMemo(() => {
    return safeRecentItems.filter((item) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchText =
          (item.title && item.title.toLowerCase().includes(q)) ||
          (item.description && item.description.toLowerCase().includes(q)) ||
          (item.category && item.category.toLowerCase().includes(q)) ||
          (item.location && item.location.toLowerCase().includes(q)) ||
          (item.brand && item.brand.toLowerCase().includes(q)) ||
          (item.color && item.color.toLowerCase().includes(q));
        if (!matchText) return false;
      }
      if (filterType !== 'All' && item.type !== filterType) return false;
      if (filterCategory !== 'All' && item.category !== filterCategory) return false;
      if (filterLocation !== 'All' && item.location !== filterLocation) return false;
      if (filterStatus !== 'All' && item.status !== filterStatus) return false;
      return true;
    });
  }, [safeRecentItems, searchQuery, filterType, filterCategory, filterLocation, filterStatus]);

  const hasActiveSearchOrFilter =
    searchQuery.trim().length > 0 ||
    filterCategory !== 'All' ||
    filterLocation !== 'All' ||
    filterType !== 'All' ||
    filterStatus !== 'All';

  const resetFilters = () => {
    setSearchQuery('');
    setFilterCategory('All');
    setFilterLocation('All');
    setFilterType('All');
    setFilterStatus('All');
  };

  return (
    <div className="space-y-8 pb-16">
      {/* ------------------------------------------------------------- */}
      {/* 1. TOP HEADER & PRIMARY ACTIONS (🔴 I Lost Something & 🟢 I Found Something) */}
      {/* ------------------------------------------------------------- */}
      <div className="bg-gradient-to-b from-white to-slate-50/80 rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 text-center space-y-5 relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <CampusFindLogo className="h-12 w-12 rounded-xl shadow-sm" />
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>CampusFind Directory</span> • <span>Welcome back, {user.name}</span>
          </div>
        </div>

        <div className="max-w-xl mx-auto space-y-2">
          <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Lost something? Let’s help you find it.
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
            Report missing possessions in seconds, cross-reference turned-in items, or help a fellow student by registering property you found.
          </p>
        </div>

        {/* PRIMARY ACTION BUTTONS */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 max-w-lg mx-auto pt-2">
          {/* 🔴 I Lost Something Button */}
          <button
            id="btn-i-lost-something"
            onClick={() => onNavigate('report-lost')}
            className="w-full sm:w-1/2 group relative flex items-center justify-between p-4 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl shadow-md hover:shadow-lg transition cursor-pointer text-left overflow-hidden active:scale-98"
          >
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-white/20 text-white flex items-center justify-center font-black text-lg group-hover:scale-110 transition shrink-0">
                🔴
              </span>
              <div>
                <span className="text-xs font-bold text-rose-200 block uppercase tracking-wider">
                  Need Help?
                </span>
                <span className="text-base font-extrabold text-white block">
                  I Lost Something
                </span>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-rose-200 group-hover:translate-x-1 transition shrink-0" />
          </button>

          {/* 🟢 I Found Something Button */}
          <button
            id="btn-i-found-something"
            onClick={() => onNavigate('report-found')}
            className="w-full sm:w-1/2 group relative flex items-center justify-between p-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl shadow-md hover:shadow-lg transition cursor-pointer text-left overflow-hidden active:scale-98"
          >
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-white/20 text-white flex items-center justify-center font-black text-lg group-hover:scale-110 transition shrink-0">
                🟢
              </span>
              <div>
                <span className="text-xs font-bold text-emerald-200 block uppercase tracking-wider">
                  Be a Good Citizen
                </span>
                <span className="text-base font-extrabold text-white block">
                  I Found Something
                </span>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-emerald-200 group-hover:translate-x-1 transition shrink-0" />
          </button>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* DASHBOARD STATISTICS (Lost: 0 | Found: 0 | Matches: 0 | Claims: 0 | Recovered: 0) */}
      {/* ------------------------------------------------------------- */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div id="stat-lost-items" className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs text-center transition hover:border-slate-300">
          <span className="text-xs font-semibold text-slate-500 block">Lost</span>
          <span className="text-2xl font-black text-rose-600 block mt-0.5">{dashboardStats.lost}</span>
        </div>
        <div id="stat-found-items" className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs text-center transition hover:border-slate-300">
          <span className="text-xs font-semibold text-slate-500 block">Found</span>
          <span className="text-2xl font-black text-emerald-600 block mt-0.5">{dashboardStats.found}</span>
        </div>
        <div id="stat-potential-matches" className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs text-center transition hover:border-slate-300">
          <span className="text-xs font-semibold text-slate-500 block">Matches</span>
          <span className="text-2xl font-black text-amber-600 block mt-0.5">{dashboardStats.matches}</span>
        </div>
        <div id="stat-claims" className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs text-center transition hover:border-slate-300">
          <span className="text-xs font-semibold text-slate-500 block">Claims</span>
          <span className="text-2xl font-black text-blue-600 block mt-0.5">{dashboardStats.claims}</span>
        </div>
        <div id="stat-recovered" className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs text-center transition hover:border-slate-300 col-span-2 sm:col-span-1">
          <span className="text-xs font-semibold text-slate-500 block">Recovered</span>
          <span className="text-2xl font-black text-indigo-600 block mt-0.5">{dashboardStats.recovered}</span>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 2. SEARCH EXPERIENCE & FILTERS (Requirement 11) */}
      {/* ------------------------------------------------------------- */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              Quick Search Campus Records
            </h2>
            <p className="text-xs text-slate-500">
              Search real database records across all lost and turned-in campus belongings.
            </p>
          </div>

          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
              showFilters || hasActiveSearchOrFilter
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters</span>
            {hasActiveSearchOrFilter && (
              <span className="w-2 h-2 rounded-full bg-emerald-600" />
            )}
          </button>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
          <input
            id="dashboard-search-input"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search for something you lost or found... (e.g., umbrella, black wallet, calculator, water bottle)"
            className="w-full text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded-2xl pl-10 pr-10 py-3 text-slate-900 focus:outline-none focus:border-emerald-500 focus:bg-white transition"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Quick Example Search Tags */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-slate-400 text-[11px] font-medium mr-1">Popular searches:</span>
          {['umbrella', 'black wallet', 'calculator', 'water bottle', 'keys', 'airpods'].map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setSearchQuery(tag)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition cursor-pointer ${
                searchQuery.toLowerCase() === tag
                  ? 'bg-emerald-600 text-white font-bold'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>

        {/* Filter Controls Accordion */}
        {showFilters && (
          <div className="pt-3 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            {/* Type */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Type</label>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-slate-800"
              >
                <option value="All">All Types</option>
                <option value="LOST">Lost Only</option>
                <option value="FOUND">Found Only</option>
              </select>
            </div>

            {/* Category */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Category</label>
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-slate-800"
              >
                <option value="All">All Categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* Location */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Location</label>
              <select
                value={filterLocation}
                onChange={(e) => setFilterLocation(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-slate-800"
              >
                <option value="All">All Locations</option>
                {CAMPUS_LOCATIONS.filter((l) => l !== 'All Locations').map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>

            {/* Status */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Status</label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-slate-800"
              >
                <option value="All">All Statuses</option>
                <option value="Searching">Searching</option>
                <option value="Potential Match">Potential Match</option>
                <option value="Claim/Verification">Claim/Verification</option>
                <option value="Recovered">Recovered</option>
                <option value="Closed">Closed</option>
                <option value="LOST">Active Lost</option>
                <option value="FOUND">Active Found</option>
              </select>
            </div>
          </div>
        )}

        {/* Filter Results Counter / Reset */}
        {hasActiveSearchOrFilter && (
          <div className="flex items-center justify-between text-xs bg-emerald-50/70 p-3 rounded-xl border border-emerald-200">
            <span className="text-emerald-900 font-semibold">
              Found <strong>{filteredDashboardItems.length}</strong> matching item
              {filteredDashboardItems.length === 1 ? '' : 's'}.
            </span>
            <button
              onClick={resetFilters}
              className="text-emerald-700 font-bold hover:underline cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>

      {/* If Search/Filters are Active, Show Direct Search Results First */}
      {hasActiveSearchOrFilter && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              Search Results ({filteredDashboardItems.length})
            </h2>
            <button
              onClick={() => onNavigate('browse')}
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 cursor-pointer"
            >
              <span>Open in Full Catalog</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {filteredDashboardItems.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-slate-500 text-xs space-y-2">
              <Package className="w-8 h-8 mx-auto text-slate-400" />
              <p className="font-bold text-slate-700">No items match your search criteria</p>
              <p>Try searching with broader keywords, or report your missing item so we can alert you when it appears.</p>
              <button
                onClick={() => onNavigate('report-lost')}
                className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 bg-rose-600 text-white font-bold rounded-xl text-xs"
              >
                Report Missing Item
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {filteredDashboardItems.slice(0, 8).map((item) => (
                <ItemCard
                  key={item.id}
                  item={item}
                  currentUser={user}
                  onView={onViewItem}
                  onClaim={onClaimItem}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 3. MY ACTIVE REPORTS SECTION (Requirement 1 & 9) */}
      {/* ------------------------------------------------------------- */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-extrabold text-slate-900">My Active Reports</h2>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                {myActiveReports.length}
              </span>
            </div>
            <p className="text-xs text-slate-500">Track items you have reported lost or found</p>
          </div>

          <button
            id="btn-view-all-my-reports"
            onClick={() => onNavigate('my-reports')}
            className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 cursor-pointer"
          >
            <span>Manage All Reports</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {myActiveReports.length === 0 ? (
          <div className="p-6 text-center border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/50 space-y-3">
            <Package className="w-8 h-8 mx-auto text-slate-400 stroke-1" />
            <div className="space-y-1">
              <p className="text-xs font-bold text-slate-700">You haven't reported any items yet.</p>
              <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
                Have you lost an umbrella, wallet, water bottle, or calculator? File a report and our automated engine will start matching.
              </p>
            </div>
            <div className="flex justify-center gap-2 pt-1">
              <button
                onClick={() => onNavigate('report-lost')}
                className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs transition cursor-pointer"
              >
                Report Lost Item
              </button>
              <button
                onClick={() => onNavigate('report-found')}
                className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition cursor-pointer"
              >
                Report Found Item
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {myActiveReports.slice(0, 3).map((item) => (
              <div
                key={item.id}
                onClick={() => onViewItem(item)}
                className="p-3.5 bg-slate-50/80 hover:bg-slate-100/90 rounded-2xl border border-slate-200/80 transition cursor-pointer flex gap-3 group"
              >
                <div className="w-16 h-16 rounded-xl bg-slate-200 overflow-hidden shrink-0 border border-slate-200">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="flex-1 min-w-0 space-y-1 text-xs">
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`text-[10px] font-black px-1.5 py-0.5 rounded ${
                        item.type === 'LOST'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {item.type}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700">
                      {item.status || (item.type === 'LOST' ? 'Searching' : 'FOUND')}
                    </span>
                  </div>
                  <h4 className="font-bold text-slate-900 truncate">{item.title}</h4>
                  <p className="text-[11px] text-slate-500 truncate">
                    📍 {item.location} • 📅 {item.date}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 4. POTENTIAL MATCHES SPOTLIGHT (If available) */}
      {/* ------------------------------------------------------------- */}
      {safeMyMatches.length > 0 && (
        <div className="bg-amber-50/90 border border-amber-200 rounded-3xl p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Sparkles className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-amber-950 text-base">
                  {safeMyMatches.length} Potential Match{safeMyMatches.length > 1 ? 'es' : ''} Identified!
                </h3>
                <span className="text-[10px] font-black uppercase bg-amber-200 text-amber-900 px-2.5 py-0.5 rounded-full">
                  Automated Match Engine
                </span>
              </div>
              <p className="text-xs text-amber-800/90 leading-relaxed max-w-xl">
                We cross-referenced your missing belongings with newly turned-in campus items based on category, location, and keywords.
              </p>
            </div>
          </div>
          <button
            id="btn-review-matches"
            onClick={() => onNavigate('matches')}
            className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs transition cursor-pointer shadow-xs whitespace-nowrap"
          >
            Review Potential Matches
          </button>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 5. TWO COLUMN SECTION: RECENTLY FOUND ITEMS & NOTIFICATIONS */}
      {/* ------------------------------------------------------------- */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Recently Found Items on Campus */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Recently Found on Campus
              </h2>
              <p className="text-xs text-slate-500">
                Turned-in items safely stored or reported across libraries, dining halls, and academic buildings.
              </p>
            </div>
            <button
              onClick={() => onNavigate('browse')}
              className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 cursor-pointer"
            >
              <span>View Catalog</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentlyFoundItems.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-2xl border border-slate-200/90 text-slate-500 text-xs space-y-2">
              <Package className="w-8 h-8 mx-auto text-slate-400 stroke-1" />
              <p className="font-bold text-slate-800 text-sm">No found items have been reported yet.</p>
              <p className="text-slate-500 max-w-sm mx-auto">
                Turned-in items safely stored or reported across libraries, dining halls, and academic buildings will appear here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {recentlyFoundItems.slice(0, 4).map((item) => (
                <ItemCard
                  key={item.id}
                  item={item}
                  currentUser={user}
                  onView={onViewItem}
                  onClaim={onClaimItem}
                />
              ))}
            </div>
          )}
        </div>

        {/* Right 1 Col: Recent Notifications & Quick Status */}
        <div className="space-y-6">
          {/* Notifications Card */}
          <div className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-emerald-600" />
                <h3 className="font-extrabold text-slate-900 text-sm">Recent Notifications</h3>
              </div>
              <button
                onClick={() => onNavigate('notifications')}
                className="text-xs text-emerald-600 hover:underline font-semibold"
              >
                All ({notifications.length})
              </button>
            </div>

            {notifications.length === 0 ? (
              <div className="p-5 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                No recent activity alerts.
              </div>
            ) : (
              <div className="space-y-2.5">
                {notifications.slice(0, 3).map((n) => (
                  <div
                    key={n.id}
                    className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 transition ${
                      !n.read ? 'bg-emerald-50/40 border-emerald-200' : 'bg-slate-50 border-slate-100'
                    }`}
                  >
                    <div className="w-2 h-2 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-slate-900 truncate">{n.title}</p>
                      <p className="text-slate-500 text-[11px] line-clamp-2 mt-0.5">{n.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Active Claims Card */}
          <div className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-blue-600" />
                <h3 className="font-extrabold text-slate-900 text-sm">My Claims</h3>
              </div>
              <button
                onClick={() => onNavigate('my-claims')}
                className="text-xs text-emerald-600 hover:underline font-semibold"
              >
                View all ({safeMyClaims.length})
              </button>
            </div>

            {safeMyClaims.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                No active claims.
              </div>
            ) : (
              <div className="space-y-2.5">
                {safeMyClaims.slice(0, 3).map((claim) => (
                  <div
                    key={claim.id}
                    className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 space-y-1 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-800 truncate max-w-[150px]">
                        {claim.item?.title || 'Claimed Item'}
                      </span>
                      <Badge status={claim.status} />
                    </div>
                    <p className="text-[11px] text-slate-500 truncate">
                      Detail: {claim.verificationDetails.uniqueIdentifyingDetail}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
