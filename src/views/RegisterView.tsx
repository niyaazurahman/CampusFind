import React, { useState } from 'react';
import { UserPlus, Lock, Mail, User, Building, Phone, Hash, AlertCircle, GraduationCap, Calendar, CheckCircle2, ArrowRight, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { CampusFindLogo } from '../components/common/CampusFindLogo';

interface RegisterViewProps {
  onNavigate: (view: string, extra?: any) => void;
}

export const RegisterView: React.FC<RegisterViewProps> = ({ onNavigate }) => {
  const { register, loading } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<'STUDENT' | 'STAFF'>('STUDENT');
  const [studentStaffId, setStudentStaffId] = useState('');
  const [department, setDepartment] = useState('');
  const [semester, setSemester] = useState('Semester 1');
  const [designation, setDesignation] = useState('Undergraduate Student');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Registration success state (no auto-login)
  const [registrationComplete, setRegistrationComplete] = useState<{
    email: string;
    token?: string;
    verificationUrl?: string;
    providerConfigured?: boolean;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validation
    if (!name.trim()) {
      setError('Please provide your full legal or campus name.');
      return;
    }

    if (!email.trim() || !email.includes('@')) {
      setError('Please provide a valid university email address.');
      return;
    }

    if (!department.trim()) {
      setError('Please enter your academic department or branch.');
      return;
    }

    if (!semester.trim()) {
      setError('Please select or specify your semester or year.');
      return;
    }

    if (!designation.trim()) {
      setError('Please specify your student or staff designation.');
      return;
    }

    if (!studentStaffId.trim()) {
      setError('Please provide your university student or staff ID number.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    const result = await register({
      name: name.trim(),
      email: email.trim(),
      password,
      confirmPassword,
      role,
      studentStaffId: studentStaffId.trim(),
      department: department.trim(),
      semester: semester.trim(),
      designation: designation.trim(),
      phone: phone.trim() || undefined,
    });
    setIsSubmitting(false);

    if (result.success) {
      // Show verification requirement screen
      setRegistrationComplete({
        email: result.email || email,
        token: result.token,
        verificationUrl: result.verificationUrl,
        providerConfigured: result.providerConfigured,
      });
    } else {
      setError(result.error || 'Registration failed. Please check your information and try again.');
    }
  };

  // If successfully registered, show verification guidance screen
  if (registrationComplete) {
    return (
      <div className="max-w-xl mx-auto py-8 sm:py-14 px-4">
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xl p-6 sm:p-8 space-y-6 text-center">
          <div className="w-14 h-14 rounded-2xl bg-emerald-600 text-white flex items-center justify-center mx-auto shadow-md">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
              Registration Successful!
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
              Please verify your email address to activate your account. We have dispatched a secure verification link to:
            </p>
            <div className="inline-block px-3.5 py-1.5 bg-slate-100 border border-slate-200 rounded-xl font-mono text-xs text-slate-800 font-bold">
              {registrationComplete.email}
            </div>
          </div>

          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-left text-xs text-emerald-800 space-y-2">
            <div className="flex items-center gap-2 font-bold text-emerald-900">
              <ShieldAlert className="w-4 h-4 text-emerald-700" />
              <span>Email Verification Required</span>
            </div>
            <p className="text-emerald-800 leading-relaxed">
              In accordance with campus security policies, you cannot log in or access the student dashboard until your university email address has been verified.
            </p>
          </div>

          {registrationComplete.verificationUrl && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-left space-y-2">
              <div className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                <span>⚡ Instant Verification Link (Sandbox Mode)</span>
              </div>
              <p className="text-[11px] text-amber-800">
                A verification token was registered on the server:
              </p>
              <div className="p-2 bg-white/80 rounded-lg border border-amber-200 font-mono text-[10px] text-amber-900 break-all select-all">
                Token: {registrationComplete.token}
              </div>
              <button
                type="button"
                onClick={() => onNavigate('verify-email', { token: registrationComplete.token, email: registrationComplete.email })}
                className="w-full py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer flex items-center justify-center gap-1.5"
              >
                <span>Verify Token & Activate Now</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <button
              id="btn-goto-verify-email"
              type="button"
              onClick={() => onNavigate('verify-email', { email: registrationComplete.email, token: registrationComplete.token })}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs sm:text-sm transition shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>Enter Verification Code</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              id="btn-goto-login-from-reg"
              type="button"
              onClick={() => onNavigate('login')}
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs sm:text-sm transition cursor-pointer"
            >
              <span>Back to Sign In</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto py-8 sm:py-12 px-4">
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xl p-6 sm:p-8 space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <CampusFindLogo className="w-16 h-16 rounded-2xl mx-auto shadow-md" />
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
            Create CampusFind Account
          </h2>
          <p className="text-xs text-slate-500">
            Join the verified campus network to report, trace, and claim lost belongings securely.
          </p>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-xs text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Role selection pill */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Campus Affiliation</label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setRole('STUDENT');
                  setDesignation('Undergraduate Student');
                }}
                className={`py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
                  role === 'STUDENT'
                    ? 'bg-white text-emerald-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                🎓 Student
              </button>
              <button
                type="button"
                onClick={() => {
                  setRole('STAFF');
                  setDesignation('Faculty Professor');
                }}
                className={`py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
                  role === 'STAFF'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                🔬 Faculty / Staff
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Full Name */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Full Name <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="reg-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Alex Rivera"
                  className="w-full pl-10 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>
            </div>

            {/* University ID */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {role === 'STUDENT' ? 'Student ID Number' : 'Staff Employee ID'} <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Hash className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="reg-id"
                  type="text"
                  required
                  value={studentStaffId}
                  onChange={(e) => setStudentStaffId(e.target.value)}
                  placeholder={role === 'STUDENT' ? 'STU-2026-9921' : 'STF-8820'}
                  className="w-full pl-10 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>
            </div>
          </div>

          {/* Email */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Campus Email Address <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="yourname@campus.edu"
                className="w-full pl-10 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              A single-use verification link will be delivered to this address.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Department/Branch */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Department / Branch <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Building className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="reg-dept"
                  type="text"
                  required
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="e.g., Computer Science & Eng."
                  className="w-full pl-10 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>
            </div>

            {/* Semester / Year */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Semester / Year <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <select
                  id="reg-semester"
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
                >
                  <option value="Semester 1">Semester 1 (Year 1)</option>
                  <option value="Semester 2">Semester 2 (Year 1)</option>
                  <option value="Semester 3">Semester 3 (Year 2)</option>
                  <option value="Semester 4">Semester 4 (Year 2)</option>
                  <option value="Semester 5">Semester 5 (Year 3)</option>
                  <option value="Semester 6">Semester 6 (Year 3)</option>
                  <option value="Semester 7">Semester 7 (Year 4)</option>
                  <option value="Semester 8">Semester 8 (Year 4)</option>
                  <option value="Graduate / Postgrad">Graduate / Postgrad</option>
                  <option value="Faculty / Permanent Staff">Faculty / Permanent Staff</option>
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Student/Staff Designation */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Designation <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <GraduationCap className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="reg-designation"
                  type="text"
                  required
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  placeholder={role === 'STUDENT' ? 'e.g., Undergraduate Student' : 'e.g., Assistant Professor'}
                  className="w-full pl-10 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>
            </div>

            {/* Phone Number (Optional) */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number (Optional)</label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="reg-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(555) 019-2834"
                  className="w-full pl-10 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Password */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Password <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="reg-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full pl-10 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Confirm Password <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="reg-confirm-password"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                  className="w-full pl-10 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>
            </div>
          </div>

          <button
            id="btn-register-submit"
            type="submit"
            disabled={isSubmitting || loading}
            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-sm transition shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-2"
          >
            <UserPlus className="w-4 h-4" />
            <span>{isSubmitting ? 'Creating Account...' : 'Register Campus Account'}</span>
          </button>
        </form>

        <div className="text-center pt-2 border-t border-slate-100 text-xs text-slate-500">
          <span>Already registered?</span>{' '}
          <button
            onClick={() => onNavigate('login')}
            className="font-bold text-emerald-600 hover:underline cursor-pointer"
          >
            Sign In Instead
          </button>
        </div>
      </div>
    </div>
  );
};
export default RegisterView;
