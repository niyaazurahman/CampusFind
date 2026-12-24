import React, { useState } from 'react';
import { Mail, KeyRound, CheckCircle2, AlertCircle } from 'lucide-react';
import { Modal } from '../components/common/Modal';
import { api } from '../api';
import { useToast } from '../context/ToastContext';
import { CampusFindLogo } from '../components/common/CampusFindLogo';

interface ForgotPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ForgotPasswordModal: React.FC<ForgotPasswordModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [step, setStep] = useState<'REQUEST' | 'RESET'>('REQUEST');
  const [demoCode, setDemoCode] = useState('');
  const [enteredCode, setEnteredCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setError(null);
    setIsSubmitting(true);
    const res = await api.auth.forgotPassword(email);
    setIsSubmitting(false);

    if (res.success) {
      showToast(res.message || 'Reset code generated.', 'info');
      if (res.data?.demoResetToken) {
        setDemoCode(res.data.demoResetToken);
        setEnteredCode(res.data.demoResetToken);
      }
      setStep('RESET');
    } else {
      setError(res.error || 'Could not process request');
    }
  };

  const handleSetNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setError(null);
    setIsSubmitting(true);
    const res = await api.auth.resetPassword(email, enteredCode.trim(), newPassword);
    setIsSubmitting(false);

    if (res.success) {
      showToast('Your password has been successfully reset! You may now sign in.', 'success');
      onClose();
      setStep('REQUEST');
      setEmail('');
      setNewPassword('');
    } else {
      setError(res.error || 'Password reset failed');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Recover Campus Account"
      subtitle="Verify your university email to reset your access credentials"
      maxWidth="md"
    >
      {step === 'REQUEST' ? (
        <form onSubmit={handleRequestReset} className="space-y-4">
          <CampusFindLogo className="h-16 w-16 mx-auto rounded-2xl shadow-sm" />
          <p className="text-xs text-slate-500 leading-relaxed">
            Enter your university email address. We will verify your campus affiliation and generate
            a recovery verification token.
          </p>

          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Campus Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@campus.edu or staff@campus.edu"
                className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 text-xs sm:text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-xs cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? 'Verifying...' : 'Send Reset Token'}
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleSetNewPassword} className="space-y-4">
          <CampusFindLogo className="h-16 w-16 mx-auto rounded-2xl shadow-sm" />
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-2.5 text-xs text-emerald-900">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold block">Recovery Token Dispatched</span>
              <p className="text-[11px] text-emerald-800 mt-0.5">
                A reset token has been sent to <strong>{email}</strong>.
                {demoCode && (
                  <>
                    {' '}Local demo token:{' '}
                    <code className="font-bold bg-white px-1 py-0.5 rounded border border-emerald-200">
                      {demoCode}
                    </code>
                  </>
                )}
              </p>
            </div>
          </div>

          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Enter Verification Code</label>
            <input
              type="text"
              required
              value={enteredCode}
              onChange={(e) => setEnteredCode(e.target.value)}
              placeholder="e.g., A8F91B"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-emerald-500 font-mono tracking-widest"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">New Password</label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setStep('REQUEST')}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 text-xs sm:text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-xs cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
};
