import React, { useState } from 'react';
import { ShieldCheck, Lock, AlertCircle } from 'lucide-react';
import { Item } from '../../types';
import { Modal } from '../common/Modal';
import { api } from '../../api';
import { useToast } from '../../context/ToastContext';

interface ClaimModalProps {
  item: Item | null;
  isOpen: boolean;
  onClose: () => void;
  onClaimSuccess: () => void;
}

export const ClaimModal: React.FC<ClaimModalProps> = ({
  item,
  isOpen,
  onClose,
  onClaimSuccess,
}) => {
  const { showToast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [uniqueIdentifyingDetail, setUniqueDetail] = useState('');
  const [approximatePurchaseDate, setPurchaseDate] = useState('');
  const [additionalDescription, setAdditionalDesc] = useState('');
  const [supportingInformation, setSupportingInfo] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!item) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!uniqueIdentifyingDetail.trim() || uniqueIdentifyingDetail.trim().length < 8) {
      setError('Please provide specific identifying marks, stickers, engraving, or damage that only the true owner would know.');
      return;
    }

    setSubmitting(true);
    const res = await api.claims.submit({
      itemId: item.id,
      verificationDetails: {
        uniqueIdentifyingDetail: uniqueIdentifyingDetail.trim(),
        approximatePurchaseDate: approximatePurchaseDate.trim(),
        additionalDescription: additionalDescription.trim(),
        supportingInformation: supportingInformation.trim(),
      },
    });
    setSubmitting(false);

    if (res.success) {
      showToast('Claim submitted! Campus Safety officers will review your verification proof.', 'success');
      setUniqueDetail('');
      setPurchaseDate('');
      setAdditionalDesc('');
      setSupportingInfo('');
      onClaimSuccess();
      onClose();
    } else {
      setError(res.error || 'Failed to submit claim.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Submit Ownership Claim"
      subtitle={`Verifying ownership for: ${item.title}`}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Notice */}
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-2.5 text-xs text-emerald-900">
          <Lock className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Confidential Submission:</strong> The answers you write here are hidden from the
            public and the finder. Only authorized Campus Safety Administrators will inspect them to
            verify genuine ownership against the physical item.
          </p>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-xs text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* 1. Unique identifying detail */}
        <div>
          <label className="block text-xs font-bold text-slate-800 mb-1">
            Unique Identifying Marks or Details <span className="text-rose-500">*</span>
          </label>
          <p className="text-[11px] text-slate-500 mb-1.5">
            Describe unique scratches, stickers, custom engravings, passcode hints, exact contents inside, or specific marks.
          </p>
          <textarea
            id="claim-unique-details"
            rows={3}
            required
            value={uniqueIdentifyingDetail}
            onChange={(e) => setUniqueDetail(e.target.value)}
            placeholder="e.g., Small dent on the bottom right corner, sticker of React logo on the cover, initials 'MC' marked on inner tag..."
            className="w-full text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl p-3 focus:outline-none focus:border-emerald-500 focus:bg-white text-slate-800"
          />
        </div>

        {/* 2. Approximate purchase date */}
        <div>
          <label className="block text-xs font-bold text-slate-800 mb-1">
            Approximate Purchase / Acquisition Date
          </label>
          <input
            id="claim-purchase-date"
            type="text"
            value={approximatePurchaseDate}
            onChange={(e) => setPurchaseDate(e.target.value)}
            placeholder="e.g., Spring 2025, or August 2026"
            className="w-full text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
          />
        </div>

        {/* 3. Additional description */}
        <div>
          <label className="block text-xs font-bold text-slate-800 mb-1">
            Additional Item Description
          </label>
          <input
            id="claim-additional-desc"
            type="text"
            value={additionalDescription}
            onChange={(e) => setAdditionalDesc(e.target.value)}
            placeholder="e.g., Size, capacity, battery percentage, accessories that were with it"
            className="w-full text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
          />
        </div>

        {/* 4. Supporting proof */}
        <div>
          <label className="block text-xs font-bold text-slate-800 mb-1">
            Supporting Information / Receipt / Student ID
          </label>
          <input
            id="claim-supporting-info"
            type="text"
            value={supportingInformation}
            onChange={(e) => setSupportingInfo(e.target.value)}
            placeholder="e.g., Can present matching store receipt, Apple ID invoice, or unlock phone in person"
            className="w-full text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
          />
        </div>

        {/* Modal Buttons */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            id="btn-submit-claim-confirm"
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-5 py-2 text-xs sm:text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700 rounded-xl shadow-xs transition cursor-pointer disabled:opacity-50"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{submitting ? 'Submitting...' : 'Submit Claim'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
