import React from 'react';
import {
  Search,
  PlusCircle,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  Building2,
  Clock,
  ArrowRight,
  HelpCircle,
  Laptop,
  CreditCard,
  Key,
} from 'lucide-react';
import { Item, PublicPlatformStats } from '../types';
import { ItemCard } from '../components/items/ItemCard';
import { useAuth } from '../context/AuthContext';
import { CampusFindLogo } from '../components/common/CampusFindLogo';

interface LandingViewProps {
  stats: PublicPlatformStats | null;
  statsLoading: boolean;
  statsError: string | null;
  recentFoundItems: Item[];
  onNavigate: (view: string) => void;
  onViewItem: (item: Item) => void;
  onQuickSearch: (query: string) => void;
}

export const LandingView: React.FC<LandingViewProps> = ({
  stats,
  statsLoading,
  statsError,
  recentFoundItems = [],
  onNavigate,
  onViewItem,
  onQuickSearch,
}) => {
  const { user, loginAsDemo } = useAuth();
  const [heroSearch, setHeroSearch] = React.useState('');

  const safeRecentFoundItems = Array.isArray(recentFoundItems) ? recentFoundItems : [];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (heroSearch.trim()) {
      onQuickSearch(heroSearch.trim());
      onNavigate('browse');
    }
  };

  return (
    <div className="space-y-12 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 text-white p-8 sm:p-12 lg:p-16 border border-slate-800 shadow-xl">
        {/* Background decorative glow */}
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl mx-auto text-center space-y-6">
          <CampusFindLogo className="h-24 w-24 sm:h-28 sm:w-28 mx-auto rounded-3xl shadow-2xl" />
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-semibold border border-emerald-500/30">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Official University Central Lost & Found Network</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
            Lost something on campus? <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-200">
              We help you find it fast.
            </span>
          </h1>

          <p className="text-slate-300 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
            Report lost possessions, log discovered items, check automated smart matches,
            and safely recover your belongings with secure ownership verification.
          </p>

          {/* Instant Search Bar */}
          <form
            onSubmit={handleSearchSubmit}
            className="flex flex-col sm:flex-row items-center gap-2 p-2 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 max-w-xl mx-auto shadow-2xl"
          >
            <div className="relative flex-1 w-full">
              <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search MacBook, Hydro Flask, dorm keys, student ID..."
                value={heroSearch}
                onChange={(e) => setHeroSearch(e.target.value)}
                className="w-full pl-11 pr-4 py-3 bg-transparent text-sm text-white placeholder-slate-400 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="w-full sm:w-auto px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-900 font-bold rounded-xl text-xs sm:text-sm transition flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
            >
              <span>Search Campus</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Quick CTAs */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              id="landing-btn-report-lost"
              onClick={() => onNavigate(user ? 'report-lost' : 'login')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs sm:text-sm font-semibold transition cursor-pointer shadow-xs"
            >
              <PlusCircle className="w-4 h-4" />
              <span>I Lost an Item</span>
            </button>
            <button
              id="landing-btn-report-found"
              onClick={() => onNavigate(user ? 'report-found' : 'login')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold transition cursor-pointer shadow-xs"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>I Found an Item</span>
            </button>
            <button
              id="landing-btn-browse"
              onClick={() => onNavigate('browse')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-semibold border border-white/20 transition cursor-pointer"
            >
              <span>Browse All Listings</span>
            </button>
          </div>

          {/* 1-Click Persona Evaluator Bar */}
          {!user && (
            <div className="pt-4 text-xs text-slate-400 border-t border-slate-800/80">
              <span className="mr-2">Quick Test Sign-In:</span>
              <button
                onClick={() => loginAsDemo('STUDENT')}
                className="text-emerald-400 hover:underline mx-1.5 font-medium"
              >
                Student (Marcus)
              </button>
              •
              <button
                onClick={() => loginAsDemo('STAFF')}
                className="text-blue-400 hover:underline mx-1.5 font-medium"
              >
                Staff (Dr. Jenkins)
              </button>
              •
              <button
                onClick={() => loginAsDemo('ADMIN')}
                className="text-purple-400 hover:underline mx-1.5 font-medium"
              >
                Campus Admin (Officer Vance)
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Metrics Banner */}
      {statsLoading ? (
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Loading campus statistics">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs animate-pulse">
              <div className="h-3 w-20 bg-slate-200 rounded" />
              <div className="h-8 w-16 bg-slate-200 rounded mt-3" />
              <div className="h-3 w-32 bg-slate-100 rounded mt-2" />
            </div>
          ))}
        </section>
      ) : statsError ? (
        <section className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
          {statsError}
        </section>
      ) : stats ? (
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Lost Reports
            </span>
            <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">{stats.totalLost}</p>
            <p className="text-xs text-slate-500 mt-0.5">Active across all campus zones</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Items Turned In
            </span>
            <p className="text-2xl sm:text-3xl font-extrabold text-emerald-600 mt-1">{stats.totalFound}</p>
            <p className="text-xs text-slate-500 mt-0.5">Safely held at campus hubs</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Successful Returns
            </span>
            <p className="text-2xl sm:text-3xl font-extrabold text-teal-600 mt-1">{stats.returnedItems}</p>
            <p className="text-xs text-slate-500 mt-0.5">Reunited with verified owners</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Recovery Rate
            </span>
            <p className="text-2xl sm:text-3xl font-extrabold text-indigo-600 mt-1">{stats.recoveryRate}%</p>
            <p className="text-xs text-slate-500 mt-0.5">Higher than traditional offices</p>
          </div>
        </section>
      ) : null}

      {/* How Campus Recovery Works */}
      <section className="bg-white rounded-3xl border border-slate-200/80 p-8 sm:p-10 shadow-xs">
        <div className="text-center max-w-lg mx-auto mb-10">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">How CampusFind Works</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1.5">
            A secure 4-step recovery workflow designed with student safety in mind.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100 flex flex-col items-center text-center">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center font-bold text-base mb-3 shadow-xs">
              1
            </div>
            <h3 className="font-bold text-slate-900 text-sm mb-1">Report Item</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Submit your lost item details or log an item you found with location, date, and general photos.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100 flex flex-col items-center text-center">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center font-bold text-base mb-3 shadow-xs">
              2
            </div>
            <h3 className="font-bold text-slate-900 text-sm mb-1">Smart Match</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Our automated matching algorithm instantly cross-references brand, color, location, and date to generate a Match Score.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100 flex flex-col items-center text-center">
            <div className="w-12 h-12 rounded-2xl bg-sky-100 text-sky-600 flex items-center justify-center font-bold text-base mb-3 shadow-xs">
              3
            </div>
            <h3 className="font-bold text-slate-900 text-sm mb-1">Claim & Verify</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Claimants submit private ownership details (scratches, passcode hints, receipts) verified by campus officers.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100 flex flex-col items-center text-center">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center font-bold text-base mb-3 shadow-xs">
              4
            </div>
            <h3 className="font-bold text-slate-900 text-sm mb-1">Safe Pick-up</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Retrieve your item at the Central Safety Desk or department vault with your Student ID card.
            </p>
          </div>
        </div>
      </section>

      {/* Recently Found Items Showcase */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">Recently Turned-In Items</h2>
            <p className="text-xs text-slate-500">
              Found on campus within the last 48 hours awaiting claim.
            </p>
          </div>
          <button
            onClick={() => onNavigate('browse')}
            className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 cursor-pointer"
          >
            <span>View All ({safeRecentFoundItems.length})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {safeRecentFoundItems.slice(0, 4).map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              currentUser={user}
              onView={onViewItem}
            />
          ))}
        </div>
      </section>

      {/* Campus Hubs & Offices Directory */}
      <section className="bg-slate-900 text-white rounded-3xl p-8 sm:p-10 border border-slate-800">
        <div className="max-w-xl mb-6">
          <h2 className="text-xl font-bold">Campus Drop-Off & Recovery Hubs</h2>
          <p className="text-xs text-slate-400 mt-1">
            If you find valuable items (electronics, wallets, ID cards), turn them into any official campus location.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700 space-y-1.5">
            <div className="flex items-center gap-2 text-emerald-400 font-bold">
              <Building2 className="w-4 h-4" />
              <span>Main Security Desk</span>
            </div>
            <p className="text-slate-300">Student Union Plaza, Room 108</p>
            <p className="text-slate-400">Open 24/7 • Vault Storage</p>
            <p className="text-[11px] text-slate-500">Ext: 4401 • safety@campus.edu</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700 space-y-1.5">
            <div className="flex items-center gap-2 text-blue-400 font-bold">
              <Building2 className="w-4 h-4" />
              <span>Science Library Circulation</span>
            </div>
            <p className="text-slate-300">1st Floor Main Desk</p>
            <p className="text-slate-400">Mon–Fri: 7:30 AM – 11:00 PM</p>
            <p className="text-[11px] text-slate-500">Holds library study room items</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700 space-y-1.5">
            <div className="flex items-center gap-2 text-purple-400 font-bold">
              <Building2 className="w-4 h-4" />
              <span>Athletic Center Reception</span>
            </div>
            <p className="text-slate-300">East Gym Lobby</p>
            <p className="text-slate-400">Daily: 6:00 AM – 10:00 PM</p>
            <p className="text-[11px] text-slate-500">Locker room & court recovery</p>
          </div>
        </div>
      </section>
    </div>
  );
};
