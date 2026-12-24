import React from 'react';
import { FileCheck2, ShieldCheck, Clock, MapPin, Building2, CheckCircle2, AlertCircle } from 'lucide-react';
import { Claim, Item } from '../types';
import { Badge } from '../components/common/Badge';
import { EmptyState } from '../components/common/EmptyState';

interface MyClaimsViewProps {
  claims: Claim[];
  onViewItem: (item: Item) => void;
  onNavigate: (view: string) => void;
}

export const MyClaimsView: React.FC<MyClaimsViewProps> = ({
  claims = [],
  onViewItem,
  onNavigate,
}) => {
  const safeClaims = Array.isArray(claims) ? claims : [];

  return (
    <div className="space-y-6 pb-16">
      {/* Title */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
          <FileCheck2 className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            My Ownership Claims
          </h1>
          <p className="text-xs text-slate-500">
            Track ownership verification progress and campus security pickup approvals.
          </p>
        </div>
      </div>

      {safeClaims.length === 0 ? (
        <EmptyState
          title="No active claims."
          description="You have not submitted an ownership claim for any turned-in campus property yet."
          actionLabel="Browse Found Items"
          onAction={() => onNavigate('browse')}
        />
      ) : (
        <div className="space-y-4">
          {safeClaims.map((claim) => {
            const item = claim.item;
            const isApproved = claim.status === 'Approved' || claim.status === 'Completed';

            return (
              <div
                key={claim.id}
                className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-4"
              >
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-slate-900 text-sm sm:text-base">
                      {item?.title || 'Claimed Property'}
                    </span>
                    <Badge status={claim.status} />
                  </div>

                  <span className="text-xs text-slate-400">
                    Claimed on {new Date(claim.createdAt).toLocaleDateString()}
                  </span>
                </div>

                {/* Body Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  {/* Item info */}
                  {item && (
                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 flex gap-3">
                      <img
                        src={item.image}
                        alt=""
                        className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
                      />
                      <div className="space-y-1 min-w-0 flex-1">
                        <span className="font-bold text-slate-800 block truncate">{item.title}</span>
                        <p className="text-slate-500 text-[11px] flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="truncate">{item.location}</span>
                        </p>
                        <p className="text-slate-500 text-[11px] flex items-center gap-1">
                          <Building2 className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>Custody: {item.currentCustody || 'Campus Safety Vault'}</span>
                        </p>
                        <button
                          onClick={() => onViewItem(item)}
                          className="text-[11px] text-emerald-600 hover:underline font-semibold"
                        >
                          View Listing →
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Submitted Verification details */}
                  <div className="p-3.5 bg-blue-50/50 rounded-2xl border border-blue-100 space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-900 block">
                      Your Confidential Proof Submitted
                    </span>
                    <div>
                      <span className="text-slate-500 text-[11px] block">Identifying Marks:</span>
                      <p className="text-slate-800 font-medium text-xs">
                        {claim.verificationDetails.uniqueIdentifyingDetail}
                      </p>
                    </div>
                    {claim.verificationDetails.approximatePurchaseDate && (
                      <div>
                        <span className="text-slate-500 text-[11px] block">Purchase / Origin Date:</span>
                        <p className="text-slate-700">{claim.verificationDetails.approximatePurchaseDate}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Pickup Instructions if Approved */}
                {isApproved && (
                  <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-start gap-3 text-xs text-emerald-900">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-bold text-sm">Claim Approved by Campus Safety!</p>
                      <p className="text-emerald-800 leading-relaxed">
                        Please visit the <strong>Central Security Desk (Student Union Room 108)</strong> during
                        business hours (Mon–Fri, 8am – 6pm). Present your university ID card to claim your property.
                      </p>
                      {claim.adminRemarks && (
                        <p className="text-emerald-950 font-medium pt-1">
                          Officer Note: "{claim.adminRemarks}"
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Under review notice */}
                {claim.status === 'Under Review' && (
                  <div className="p-3 bg-sky-50 border border-sky-200 rounded-xl text-xs text-sky-900 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-sky-600 shrink-0" />
                    <span>
                      An officer is currently inspecting the item custody record to verify your proof.
                    </span>
                  </div>
                )}

                {/* Rejected notice */}
                {claim.status === 'Rejected' && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-900 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">Claim Not Approved</p>
                      <p className="text-[11px] text-rose-800">
                        {claim.adminRemarks ||
                          'The identifying details provided did not match the physical markings recorded in custody.'}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
