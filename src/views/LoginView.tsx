import React, { useState } from 'react';
import { LogIn, Lock, Mail, Sparkles, ArrowRight, AlertCircle, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';
import { CampusFindLogo } from '../components/common/CampusFindLogo';

interface LoginViewProps {
  onNavigate: (view: string, extra?: any) => void;
  onOpenForgotPassword: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  onNavigate,
  onOpenForgotPassword,
}) => {
  const { login, loginAsDemo, loading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [unverifiedState, setUnverifiedState] = useState<{ isUnverified: boolean; email: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setLoginError(null);
    setUnverifiedState(null);
    setIsSubmitting(true);

    const result = await login(email.trim(), password);
    setIsSubmitting(false);

    if (result.success) {
      onNavigate('dashboard');
    } else if (result.unverified) {
      setUnverifiedState({
        isUnverified: true,
        email: result.email || email,
      });
      setLoginError('Please verify your email address before continuing.');
    } else {
      setLoginError(result.error || 'Invalid email or password.');
    }
  };

  const handleDemo = async (role: UserRole) => {
    setLoginError(null);
    setUnverifiedState(null);
    setIsSubmitting(true);
    const ok = await loginAsDemo(role);
    setIsSubmitting(false);
    if (ok) {
      onNavigate(role === 'ADMIN' ? 'admin' : 'dashboard');
    }
  };

  return (
    <div className="max-w-md mx-auto py-8 sm:py-12 px-4">
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xl p-6 sm:p-8 space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <CampusFindLogo className="w-16 h-16 rounded-2xl mx-auto shadow-md" />
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Sign In to CampusFind</h2>
          <p className="text-xs text-slate-500">
            Use your official campus credentials to access your dashboard.
          </p>
        </div>

        {/* Demo Accounts Bar */}
        <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5 space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Instant Demo Accounts</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => handleDemo('STUDENT')}
              className="px-2 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-emerald-500 text-[11px] font-medium text-slate-700 hover:text-emerald-700 transition shadow-2xs text-center cursor-pointer"
            >
              🎓 Student
            </button>
            <button
              type="button"
              onClick={() => handleDemo('STAFF')}
              className="px-2 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-blue-500 text-[11px] font-medium text-slate-700 hover:text-blue-700 transition shadow-2xs text-center cursor-pointer"
            >
              🔬 Staff
            </button>
            <button
              type="button"
              onClick={() => handleDemo('ADMIN')}
              className="px-2 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-purple-500 text-[11px] font-medium text-slate-700 hover:text-purple-700 transition shadow-2xs text-center font-semibold cursor-pointer"
            >
              🛡️ Admin
            </button>
          </div>
        </div>

        {/* Unverified Email Warning Banner */}
        {unverifiedState && (
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-xs space-y-2.5">
            <div className="flex items-center gap-2 font-bold text-amber-900">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Please verify your email address before continuing</span>
            </div>
            <p className="text-amber-800 leading-relaxed">
              Your account for <strong className="font-semibold">{unverifiedState.email}</strong> is not yet verified. An active email verification link was sent to your inbox.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('verify-email', { email: unverifiedState.email })}
              className="w-full py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold transition shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>Verify Email Address Now</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Standard Error Message */}
        {loginError && !unverifiedState && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-xs text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{loginError}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Campus Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@campus.edu or staff@campus.edu"
                className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-slate-700">Password</label>
              <button
                type="button"
                onClick={onOpenForgotPassword}
                className="text-[11px] text-emerald-600 hover:underline cursor-pointer"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>
          </div>

          <button
            id="btn-login-submit"
            type="submit"
            disabled={isSubmitting || loading}
            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-sm transition shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <LogIn className="w-4 h-4" />
            <span>{isSubmitting ? 'Authenticating...' : 'Sign In'}</span>
          </button>
        </form>

        {/* Register footer */}
        <div className="text-center pt-2 border-t border-slate-100 text-xs text-slate-500">
          <span>New to CampusFind?</span>{' '}
          <button
            onClick={() => onNavigate('register')}
            className="font-bold text-emerald-600 hover:underline cursor-pointer"
          >
            Create an Account
          </button>
        </div>
      </div>
    </div>
  );
};
export default LoginView;
