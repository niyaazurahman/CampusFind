import React, { useState, useEffect } from 'react';
import { Mail, CheckCircle2, AlertCircle, ArrowRight, RefreshCw, KeyRound } from 'lucide-react';
import { api } from '../api';
import { useToast } from '../context/ToastContext';
import { CampusFindLogo } from '../components/common/CampusFindLogo';

interface VerifyEmailViewProps {
  initialToken?: string;
  initialEmail?: string;
  onNavigate: (view: string) => void;
}

export const VerifyEmailView: React.FC<VerifyEmailViewProps> = ({
  initialToken = '',
  initialEmail = '',
  onNavigate,
}) => {
  const [token, setToken] = useState(initialToken);
  const [email, setEmail] = useState(initialEmail);
  const [verifying, setVerifying] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Resend state
  const [resending, setResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState<string | null>(null);
  const [demoVerificationUrl, setDemoVerificationUrl] = useState<string | null>(null);

  const { showToast } = useToast();

  const handleVerify = async (tokenToVerify: string) => {
    if (!tokenToVerify.trim()) {
      setErrorMessage('Please enter a verification token.');
      return;
    }

    setVerifying(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    const res = await api.auth.verifyEmail(tokenToVerify.trim());
    setVerifying(false);

    if (res.success) {
      setIsVerified(true);
      setSuccessMessage(res.message || 'Email verified successfully! You can now log in.');
      showToast('Email verified successfully!', 'success');
    } else {
      setErrorMessage(res.error || 'Verification failed. The token may be expired or invalid.');
      showToast(res.error || 'Verification failed', 'error');
    }
  };

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setErrorMessage('Please enter your university email to resend the verification link.');
      return;
    }

    setResending(true);
    setErrorMessage(null);
    setResendSuccess(null);

    const res = await api.auth.resendVerification(email.trim());
    setResending(false);

    if (res.success) {
      setResendSuccess(res.message || 'A new verification email has been dispatched.');
      if (res.token) {
        setToken(res.token);
      }
      if (res.verificationUrl) {
        setDemoVerificationUrl(res.verificationUrl);
      }
      showToast('Verification email sent.', 'info');
    } else {
      setErrorMessage(res.error || 'Could not resend verification email.');
      showToast(res.error || 'Resend failed', 'error');
    }
  };

  // Auto verify if token is present in props or URL query
  useEffect(() => {
    if (initialToken && !isVerified) {
      handleVerify(initialToken);
    }
  }, [initialToken]);

  return (
    <div className="max-w-lg mx-auto py-8 sm:py-14 px-4">
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xl p-6 sm:p-8 space-y-6">
        {/* Header Badge */}
        <div className="text-center space-y-3">
          <CampusFindLogo className="w-16 h-16 rounded-2xl mx-auto shadow-md" />

          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
            {isVerified ? 'Email Address Verified' : 'Verify Your Campus Email'}
          </h2>

          <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto">
            {isVerified
              ? 'Your account is now activated. You have full access to CampusFind to report and claim items.'
              : 'To protect student privacy and campus safety, all accounts must verify email ownership before logging in.'}
          </p>
        </div>

        {/* Success State */}
        {isVerified ? (
          <div className="space-y-4">
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="text-xs text-emerald-800 leading-relaxed">
                <span className="font-semibold">{successMessage}</span>
                <p className="mt-1 text-emerald-700">
                  Your university credentials have been authenticated. You can now sign in to your dashboard.
                </p>
              </div>
            </div>

            <button
              id="btn-goto-login-verified"
              onClick={() => onNavigate('login')}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-sm transition shadow-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Sign In to Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Error Banner */}
            {errorMessage && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-2.5 text-xs text-rose-700">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                <div className="leading-relaxed">
                  <span className="font-bold">Verification Error: </span>
                  {errorMessage}
                </div>
              </div>
            )}

            {/* Manual Token Entry or Instant Verify */}
            <div className="space-y-3 bg-slate-50 border border-slate-200 rounded-2xl p-4">
              <label className="block text-xs font-bold text-slate-700">
                Verification Token / Code
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="input-verification-token"
                  type="text"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Paste 64-character token from email link"
                  className="w-full pl-10 pr-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-mono text-slate-800 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <button
                id="btn-submit-verify-token"
                type="button"
                disabled={verifying || !token.trim()}
                onClick={() => handleVerify(token)}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs sm:text-sm transition shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {verifying ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Verifying Token...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Confirm & Activate Account</span>
                  </>
                )}
              </button>
            </div>

            {/* Resend Verification Section */}
            <div className="border-t border-slate-200/80 pt-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">Didn't receive an email?</span>
                <span className="text-[11px] text-slate-400">Tokens valid for 24h</span>
              </div>

              {resendSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800">
                  {resendSuccess}
                </div>
              )}

              {demoVerificationUrl && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 space-y-2">
                  <div className="font-bold flex items-center gap-1.5 text-amber-800">
                    <span>⚡ Quick Test Delivery</span>
                  </div>
                  <p className="text-[11px] text-amber-700">
                    A verification link was generated:
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      if (token) handleVerify(token);
                    }}
                    className="w-full py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-bold text-xs transition"
                  >
                    Click to Verify Immediately
                  </button>
                </div>
              )}

              <form onSubmit={handleResend} className="space-y-2">
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="input-resend-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter registered campus email"
                    className="w-full pl-10 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
                  />
                </div>

                <button
                  id="btn-resend-verification"
                  type="submit"
                  disabled={resending || !email.trim()}
                  className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
                  <span>{resending ? 'Sending Link...' : 'Resend Verification Email'}</span>
                </button>
              </form>
            </div>

            {/* Back to Login */}
            <div className="text-center pt-2 text-xs text-slate-500">
              <span>Already verified?</span>{' '}
              <button
                onClick={() => onNavigate('login')}
                className="font-bold text-emerald-600 hover:underline cursor-pointer"
              >
                Return to Sign In
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
export default VerifyEmailView;
