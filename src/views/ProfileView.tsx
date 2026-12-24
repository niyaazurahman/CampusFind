import React, { useState, useRef } from 'react';
import {
  User as UserIcon,
  Mail,
  Building,
  Phone,
  ShieldCheck,
  Sparkles,
  LogOut,
  CheckCircle2,
  Edit3,
  Camera,
  Trash2,
  Lock,
  Eye,
  EyeOff,
  Calendar,
  GraduationCap,
  Briefcase,
  KeyRound,
  AlertCircle,
  Loader2,
  X,
  Save,
  Check,
  ShieldAlert,
} from 'lucide-react';
import { User as UserType, Item, Claim } from '../types';
import { Badge } from '../components/common/Badge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../api';

interface ProfileViewProps {
  user: UserType;
  myItems?: Item[];
  myClaims?: Claim[];
  onNavigate: (view: string) => void;
}

const COMMON_DEPARTMENTS = [
  'Computer Science & Engineering',
  'School of Architecture & Design',
  'Department of Biological Sciences',
  'College of Business & Management',
  'Electrical & Electronics Engineering',
  'Mechanical & Aerospace Engineering',
  'Department of Chemistry & Biochemistry',
  'School of Law & Justice',
  'Humanities & Social Sciences',
  'School of Medicine & Health Sciences',
  'Campus Safety & Lost Property Center',
  'General Studies',
  'Other',
];

const SEMESTER_OPTIONS = [
  'Semester 1 (Year 1)',
  'Semester 2 (Year 1)',
  'Semester 3 (Year 2)',
  'Semester 4 (Year 2)',
  'Semester 5 (Year 3)',
  'Semester 6 (Year 3)',
  'Semester 7 (Year 4)',
  'Semester 8 (Year 4)',
  'Graduate / Master’s Program',
  'Doctoral / PhD Scholar',
  'Postdoctoral Fellow',
  'Faculty / Academic Staff',
  'Administrative Staff',
  'Not Applicable',
];

const DESIGNATION_OPTIONS = [
  'Undergraduate Student',
  'Graduate Student',
  'Teaching Assistant (TA)',
  'Research Assistant / Scholar',
  'Assistant Professor',
  'Associate Professor',
  'Tenured Professor / Department Chair',
  'Department Academic Staff',
  'Lab Technician / Manager',
  'Campus Safety & Security Officer',
  'University Administrative Staff',
  'Campus Member',
];

export const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  myItems = [],
  myClaims = [],
  onNavigate,
}) => {
  const { logout, loginAsDemo, updateProfile, changePassword } = useAuth();
  const { showToast } = useToast();

  const safeMyItems = Array.isArray(myItems) ? myItems : [];
  const safeMyClaims = Array.isArray(myClaims) ? myClaims : [];
  const returnedItemsCount = safeMyItems.filter((i) => i?.status === 'RETURNED').length;

  // Edit profile state
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Form fields
  const [name, setName] = useState(user.name || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [department, setDepartment] = useState(user.department || 'Computer Science & Engineering');
  const [customDepartment, setCustomDepartment] = useState('');
  const [semester, setSemester] = useState(user.semester || 'Semester 5 (Year 3)');
  const [designation, setDesignation] = useState(
    user.designation || (user.role === 'STUDENT' ? 'Undergraduate Student' : user.role === 'STAFF' ? 'Department Staff' : 'Campus Safety Officer')
  );
  const [avatarUrl, setAvatarUrl] = useState<string>(user.avatar || user.profileImage || '');
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  // Validation errors
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // File input ref for photo upload
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({});

  // Reset form to current user values
  const resetFormToUser = () => {
    setName(user.name || '');
    setPhone(user.phone || '');
    if (COMMON_DEPARTMENTS.includes(user.department || '')) {
      setDepartment(user.department || COMMON_DEPARTMENTS[0]);
      setCustomDepartment('');
    } else if (user.department) {
      setDepartment('Other');
      setCustomDepartment(user.department);
    } else {
      setDepartment(COMMON_DEPARTMENTS[0]);
      setCustomDepartment('');
    }
    setSemester(user.semester || 'Semester 5 (Year 3)');
    setDesignation(
      user.designation || (user.role === 'STUDENT' ? 'Undergraduate Student' : user.role === 'STAFF' ? 'Department Staff' : 'Campus Safety Officer')
    );
    setAvatarUrl(user.avatar || user.profileImage || '');
    setPhotoPreview(null);
    setFormErrors({});
  };

  const handleStartEdit = () => {
    resetFormToUser();
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    resetFormToUser();
    setIsEditing(false);
  };

  // Profile photo file selection & upload
  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'];
    if (!validTypes.includes(file.type)) {
      setFormErrors((prev) => ({
        ...prev,
        photo: 'Invalid image format. Supported types: JPEG, PNG, WEBP, GIF, SVG.',
      }));
      return;
    }

    // Validate size limit (5MB)
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      setFormErrors((prev) => ({
        ...prev,
        photo: 'Image file is too large. Maximum allowed size is 5MB.',
      }));
      return;
    }

    // Clear photo error
    setFormErrors((prev) => {
      const copy = { ...prev };
      delete copy.photo;
      return copy;
    });

    // Create local preview immediately
    const previewUrl = URL.createObjectURL(file);
    setPhotoPreview(previewUrl);

    // Read as Base64 and upload to server storage system
    try {
      setUploadingPhoto(true);
      const reader = new FileReader();
      reader.onload = async () => {
        const base64Data = reader.result as string;
        try {
          const res = await api.upload.image(base64Data, file.name);
          if (res.success && res.data?.url) {
            setAvatarUrl(res.data.url);
            showToast('Profile photo uploaded. Remember to save changes.', 'info');
          } else {
            throw new Error(res.error || 'Server upload failed');
          }
        } catch (err: any) {
          setPhotoPreview(null);
          setFormErrors((prev) => ({
            ...prev,
            photo: err.message || 'Failed to upload photo to storage. Please try again.',
          }));
        } finally {
          setUploadingPhoto(false);
        }
      };
      reader.onerror = () => {
        setUploadingPhoto(false);
        setPhotoPreview(null);
        setFormErrors((prev) => ({ ...prev, photo: 'Failed to read file.' }));
      };
      reader.readAsDataURL(file);
    } catch (err: any) {
      setUploadingPhoto(false);
      setPhotoPreview(null);
      setFormErrors((prev) => ({ ...prev, photo: err.message || 'Photo upload failed.' }));
    }
  };

  const handleRemovePhoto = () => {
    setAvatarUrl('');
    setPhotoPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setFormErrors((prev) => {
      const copy = { ...prev };
      delete copy.photo;
      return copy;
    });
    showToast('Photo removed. Default avatar will be used.', 'info');
  };

  // Validate edit form
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    // 1. Name cannot be empty
    if (!name.trim()) {
      errors.name = 'Full name cannot be empty.';
    } else if (name.trim().length < 2) {
      errors.name = 'Full name must be at least 2 characters.';
    } else if (name.trim().length > 100) {
      errors.name = 'Full name cannot exceed 100 characters.';
    }

    // 2. Phone number format validation (if provided)
    if (phone.trim()) {
      const digitsOnly = phone.replace(/\D/g, '');
      const phoneRegex = /^[\d\s\-\+\(\)\.]{7,25}$/;
      if (digitsOnly.length < 7 || !phoneRegex.test(phone.trim())) {
        errors.phone = 'Please enter a valid contact phone number (e.g. (555) 014-8891).';
      }
    }

    // 3. Department validation
    const finalDepartment = department === 'Other' ? customDepartment.trim() : department.trim();
    if (!finalDepartment) {
      errors.department = 'Department / Branch cannot be empty.';
    }

    // 4. Designation validation
    if (!designation.trim()) {
      errors.designation = 'Designation cannot be empty.';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Save changes
  const handleSaveChanges = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      showToast('Please correct the errors in the profile form.', 'error');
      return;
    }

    setSaving(true);
    const finalDepartment = department === 'Other' ? customDepartment.trim() : department.trim();

    try {
      const success = await updateProfile({
        name: name.trim(),
        phone: phone.trim(),
        department: finalDepartment,
        semester: semester.trim(),
        designation: designation.trim(),
        avatar: avatarUrl,
        profileImage: avatarUrl,
      });

      if (success) {
        setIsEditing(false);
        setPhotoPreview(null);
        // Note: Success toast is handled in updateProfile or we ensure it's exact: "Profile updated successfully."
      }
    } catch (err: any) {
      showToast(err.message || 'Could not update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  // Change password handler
  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};

    if (!currentPassword) {
      errors.currentPassword = 'Enter your current password.';
    }
    if (!newPassword) {
      errors.newPassword = 'Enter a new password.';
    } else if (newPassword.length < 6) {
      errors.newPassword = 'New password must be at least 6 characters long.';
    } else if (newPassword === currentPassword) {
      errors.newPassword = 'New password must be different from current password.';
    }

    if (!confirmPassword) {
      errors.confirmPassword = 'Confirm your new password.';
    } else if (newPassword !== confirmPassword) {
      errors.confirmPassword = 'New password and confirmation do not match.';
    }

    setPasswordErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setPasswordSaving(true);
    try {
      const success = await changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });

      if (success) {
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setPasswordErrors({});
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to update password.', 'error');
    } finally {
      setPasswordSaving(false);
    }
  };

  // Clean default avatar generator
  const currentAvatarSrc =
    photoPreview ||
    avatarUrl ||
    user.avatar ||
    user.profileImage ||
    `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(user.name || 'User')}`;

  const hasCustomPhoto = Boolean(photoPreview || avatarUrl || user.avatar || user.profileImage);

  // Format account created date
  const accountCreatedFormatted = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'Active Member';

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      {/* ========================================================================= */}
      {/* 1. HERO PROFILE CARD */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-6 relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-center sm:items-start justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
            {/* Avatar with status indicator */}
            <div className="relative group">
              <img
                src={currentAvatarSrc}
                alt={user.name}
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover ring-4 ring-emerald-500/20 shadow-md bg-slate-100"
              />

              {isEditing && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute inset-0 bg-slate-950/60 rounded-2xl text-white flex flex-col items-center justify-center gap-1 opacity-90 hover:opacity-100 transition cursor-pointer"
                  title="Upload profile photo"
                >
                  <Camera className="w-5 h-5" />
                  <span className="text-[10px] font-bold">Change Photo</span>
                </button>
              )}

              <span
                className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center text-white shadow-xs"
                title="Verified Campus Identity"
              >
                <Check className="w-3.5 h-3.5 stroke-[3]" />
              </span>
            </div>

            {/* Main user heading */}
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  {user.name}
                </h1>
                <Badge status={user.role} />
              </div>

              <p className="text-sm font-medium text-slate-600">
                {user.designation || (user.role === 'STUDENT' ? 'Undergraduate Student' : user.role === 'STAFF' ? 'Department Staff' : 'Campus Safety Officer')}
                <span className="mx-2 text-slate-300">•</span>
                <span className="text-slate-500">{user.department || 'General Studies'}</span>
              </p>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                <span className="text-xs font-mono text-emerald-800 bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 rounded-lg font-semibold inline-flex items-center gap-1">
                  ID: {user.studentStaffId}
                </span>
                <span className="text-xs text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-lg inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  Joined {accountCreatedFormatted}
                </span>
              </div>
            </div>
          </div>

          {/* Action button: Edit Profile (or active edit indicator) */}
          <div className="shrink-0 flex items-center gap-2">
            {!isEditing ? (
              <button
                id="btn-edit-profile"
                type="button"
                onClick={handleStartEdit}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white text-xs font-bold shadow-sm shadow-emerald-600/20 transition cursor-pointer"
              >
                <Edit3 className="w-4 h-4" />
                <span>Edit Profile</span>
              </button>
            ) : (
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                <span>Editing Mode Active</span>
              </div>
            )}
          </div>
        </div>

        {/* Quick Activity Stats Strip */}
        <div className="grid grid-cols-3 gap-3.5 p-4 bg-slate-50/90 rounded-2xl border border-slate-200/70 text-center">
          <div>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Reports Filed</span>
            <p className="text-2xl font-black text-slate-900 mt-0.5">{safeMyItems.length}</p>
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Claims Submitted</span>
            <p className="text-2xl font-black text-blue-600 mt-0.5">{safeMyClaims.length}</p>
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Items Recovered</span>
            <p className="text-2xl font-black text-emerald-600 mt-0.5">{returnedItemsCount}</p>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. EDIT PROFILE FORM / VIEW DETAILS */}
      {/* ========================================================================= */}
      {isEditing ? (
        <form
          id="profile-edit-form"
          onSubmit={handleSaveChanges}
          className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-6"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="space-y-0.5">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-emerald-600" />
                <span>Edit Personal & Academic Profile</span>
              </h2>
              <p className="text-xs text-slate-500">
                Update your contact information, department affiliation, and profile photo.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCancelEdit}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              title="Cancel editing"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Profile Photo Management in Edit Mode */}
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-3">
            <label className="text-xs font-bold text-slate-800 block">Profile Photo</label>
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <div className="relative">
                <img
                  src={currentAvatarSrc}
                  alt="Preview"
                  className="w-20 h-20 rounded-2xl object-cover ring-2 ring-emerald-500/40 shadow-xs bg-white"
                />
                {uploadingPhoto && (
                  <div className="absolute inset-0 bg-slate-900/60 rounded-2xl flex items-center justify-center text-white">
                    <Loader2 className="w-5 h-5 animate-spin" />
                  </div>
                )}
              </div>

              <div className="space-y-2 flex-1 text-center sm:text-left">
                <input
                  id="profile-photo-input"
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
                  onChange={handlePhotoSelect}
                  className="hidden"
                />

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingPhoto}
                    className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 text-xs font-semibold shadow-2xs transition inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Camera className="w-4 h-4 text-slate-500" />
                    <span>{hasCustomPhoto ? 'Replace Photo' : 'Upload Photo'}</span>
                  </button>

                  {hasCustomPhoto && (
                    <button
                      type="button"
                      onClick={handleRemovePhoto}
                      disabled={uploadingPhoto}
                      className="px-3.5 py-2 rounded-xl bg-white border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-semibold transition inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-4 h-4 text-rose-500" />
                      <span>Remove Photo</span>
                    </button>
                  )}
                </div>

                <p className="text-[11px] text-slate-500">
                  Supported formats: JPG, PNG, WEBP, GIF, SVG. Max file size: 5MB. Stored securely in campus storage.
                </p>

                {formErrors.photo && (
                  <p className="text-xs font-medium text-rose-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{formErrors.photo}</span>
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Form Fields Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Full Name */}
            <div className="space-y-1.5">
              <label htmlFor="edit-name" className="text-xs font-bold text-slate-800 flex items-center gap-1">
                <span>Full Name</span>
                <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="edit-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (formErrors.name) {
                      setFormErrors((prev) => {
                        const copy = { ...prev };
                        delete copy.name;
                        return copy;
                      });
                    }
                  }}
                  placeholder="e.g. Marcus Chen"
                  className={`w-full pl-10 pr-3.5 py-2.5 text-xs rounded-xl bg-slate-50 border transition outline-hidden ${
                    formErrors.name
                      ? 'border-rose-400 bg-rose-50/20 focus:ring-2 focus:ring-rose-400/30'
                      : 'border-slate-200 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20'
                  }`}
                  required
                />
              </div>
              {formErrors.name && (
                <p className="text-[11px] font-medium text-rose-600 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{formErrors.name}</span>
                </p>
              )}
            </div>

            {/* Email Address (Read-Only / Non-Casually Editable) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-800 flex items-center gap-1">
                  <span>Campus Email</span>
                  <span className="text-[10px] text-slate-400 font-normal">(Read-Only)</span>
                </label>
                <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded flex items-center gap-1">
                  <Lock className="w-2.5 h-2.5" />
                  <span>Verified</span>
                </span>
              </div>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={user.email}
                  disabled
                  className="w-full pl-10 pr-3.5 py-2.5 text-xs rounded-xl bg-slate-100 border border-slate-200 text-slate-600 cursor-not-allowed select-none"
                />
              </div>
              <p className="text-[10px] text-slate-400">
                Governed by Campus Directory. Contact campus administration to request email changes.
              </p>
            </div>

            {/* Phone Number */}
            <div className="space-y-1.5">
              <label htmlFor="edit-phone" className="text-xs font-bold text-slate-800 flex items-center gap-1">
                <span>Contact Phone Number</span>
                <span className="text-[10px] text-slate-400 font-normal">(Optional)</span>
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="edit-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (formErrors.phone) {
                      setFormErrors((prev) => {
                        const copy = { ...prev };
                        delete copy.phone;
                        return copy;
                      });
                    }
                  }}
                  placeholder="(555) 014-8891"
                  className={`w-full pl-10 pr-3.5 py-2.5 text-xs rounded-xl bg-slate-50 border transition outline-hidden ${
                    formErrors.phone
                      ? 'border-rose-400 bg-rose-50/20 focus:ring-2 focus:ring-rose-400/30'
                      : 'border-slate-200 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20'
                  }`}
                />
              </div>
              {formErrors.phone && (
                <p className="text-[11px] font-medium text-rose-600 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{formErrors.phone}</span>
                </p>
              )}
            </div>

            {/* Department / Branch */}
            <div className="space-y-1.5">
              <label htmlFor="edit-department" className="text-xs font-bold text-slate-800 flex items-center gap-1">
                <span>Department / Branch</span>
                <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Building className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="edit-department"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full pl-10 pr-8 py-2.5 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition outline-hidden cursor-pointer"
                >
                  {COMMON_DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>

              {department === 'Other' && (
                <input
                  type="text"
                  value={customDepartment}
                  onChange={(e) => setCustomDepartment(e.target.value)}
                  placeholder="Enter your specific department or branch"
                  className="w-full px-3.5 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-emerald-500 outline-hidden mt-1.5"
                  required
                />
              )}
            </div>

            {/* Semester / Academic Year */}
            <div className="space-y-1.5">
              <label htmlFor="edit-semester" className="text-xs font-bold text-slate-800 flex items-center gap-1">
                <span>Semester / Academic Year</span>
              </label>
              <div className="relative">
                <GraduationCap className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="edit-semester"
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  className="w-full pl-10 pr-8 py-2.5 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition outline-hidden cursor-pointer"
                >
                  {SEMESTER_OPTIONS.map((sem) => (
                    <option key={sem} value={sem}>
                      {sem}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Student / Staff Designation */}
            <div className="space-y-1.5">
              <label htmlFor="edit-designation" className="text-xs font-bold text-slate-800 flex items-center gap-1">
                <span>Designation</span>
              </label>
              <div className="relative">
                <Briefcase className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="edit-designation"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  className="w-full pl-10 pr-8 py-2.5 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition outline-hidden cursor-pointer"
                >
                  {DESIGNATION_OPTIONS.map((desig) => (
                    <option key={desig} value={desig}>
                      {desig}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Security Notice: Roles cannot be modified by user */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start gap-2.5 text-[11px] text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-slate-700">Security & Permissions: </span>
              Your campus role (<strong className="text-slate-900">{user.role}</strong>) and Campus ID (
              <strong className="text-slate-900">{user.studentStaffId}</strong>) are securely authenticated and cannot
              be modified directly.
            </div>
          </div>

          {/* Action Buttons: Save Changes & Cancel */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              id="btn-cancel-edit"
              type="button"
              onClick={handleCancelEdit}
              disabled={saving || uploadingPhoto}
              className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 active:scale-[0.98] text-xs font-bold transition cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              id="btn-save-profile"
              type="submit"
              disabled={saving || uploadingPhoto}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white text-xs font-bold shadow-sm shadow-emerald-600/20 transition cursor-pointer disabled:opacity-50"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving Changes...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Save Changes</span>
                </>
              )}
            </button>
          </div>
        </form>
      ) : (
        /* View Mode: Grouped Profile Information Cards */
        <div className="space-y-6">
          {/* Section A: Personal & Academic Affiliation */}
          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-emerald-600" />
                <span>Academic & Campus Affiliation</span>
              </h2>
              <span className="text-[11px] font-mono text-slate-400">Section 1 of 3</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-100 space-y-1">
                <span className="text-slate-400 font-medium flex items-center gap-1.5 text-[11px]">
                  <Building className="w-3.5 h-3.5 text-slate-400" />
                  <span>Department / Branch</span>
                </span>
                <p className="font-semibold text-slate-900 text-sm">{user.department || 'General Studies'}</p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-100 space-y-1">
                <span className="text-slate-400 font-medium flex items-center gap-1.5 text-[11px]">
                  <GraduationCap className="w-3.5 h-3.5 text-slate-400" />
                  <span>Semester / Academic Year</span>
                </span>
                <p className="font-semibold text-slate-900 text-sm">{user.semester || 'Semester 5 (Year 3)'}</p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-100 space-y-1">
                <span className="text-slate-400 font-medium flex items-center gap-1.5 text-[11px]">
                  <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                  <span>Campus Designation</span>
                </span>
                <p className="font-semibold text-slate-900 text-sm">
                  {user.designation || (user.role === 'STUDENT' ? 'Undergraduate Student' : user.role === 'STAFF' ? 'Department Staff' : 'Campus Safety Officer')}
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-100 space-y-1">
                <span className="text-slate-400 font-medium flex items-center gap-1.5 text-[11px]">
                  <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
                  <span>Assigned Campus Role</span>
                </span>
                <div className="pt-0.5">
                  <Badge status={user.role} />
                </div>
              </div>
            </div>
          </div>

          {/* Section B: Contact & Account Information */}
          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Mail className="w-4 h-4 text-emerald-600" />
                <span>Contact & Communication Details</span>
              </h2>
              <span className="text-[11px] font-mono text-slate-400">Section 2 of 3</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-100 space-y-1">
                <span className="text-slate-400 font-medium flex items-center gap-1.5 text-[11px]">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  <span>Official Campus Email</span>
                </span>
                <p className="font-semibold text-slate-900 text-sm truncate">{user.email}</p>
                <span className="text-[10px] text-emerald-700 font-semibold inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  Verified Identity
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-100 space-y-1">
                <span className="text-slate-400 font-medium flex items-center gap-1.5 text-[11px]">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span>Contact Phone Number</span>
                </span>
                <p className="font-semibold text-slate-900 text-sm">
                  {user.phone ? user.phone : <span className="text-slate-400 font-normal italic">Not provided</span>}
                </p>
                <p className="text-[10px] text-slate-400">Used for item recovery & match alerts</p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-100 space-y-1">
                <span className="text-slate-400 font-medium flex items-center gap-1.5 text-[11px]">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <span>Account Creation Date</span>
                </span>
                <p className="font-semibold text-slate-900 text-sm">{accountCreatedFormatted}</p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-100 space-y-1">
                <span className="text-slate-400 font-medium flex items-center gap-1.5 text-[11px]">
                  <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
                  <span>Privacy & Visibility</span>
                </span>
                <p className="font-semibold text-slate-900 text-sm">Campus Directory Protected</p>
                <p className="text-[10px] text-slate-400">Private info is never exposed publicly to unverified users</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. CHANGE PASSWORD SECTION */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-5">
        <div className="border-b border-slate-100 pb-3">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-emerald-600" />
            <span>Change Password</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Keep your campus account safe by choosing a strong password of at least 6 characters.
          </p>
        </div>

        <form id="change-password-form" onSubmit={handlePasswordChange} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Current Password */}
            <div className="space-y-1.5">
              <label htmlFor="current-pass" className="text-xs font-bold text-slate-800 block">
                Current Password
              </label>
              <div className="relative">
                <input
                  id="current-pass"
                  type={showCurrentPass ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => {
                    setCurrentPassword(e.target.value);
                    if (passwordErrors.currentPassword) {
                      setPasswordErrors((prev) => {
                        const copy = { ...prev };
                        delete copy.currentPassword;
                        return copy;
                      });
                    }
                  }}
                  placeholder="••••••••"
                  className={`w-full pl-3.5 pr-10 py-2.5 text-xs rounded-xl bg-slate-50 border transition outline-hidden ${
                    passwordErrors.currentPassword
                      ? 'border-rose-400 bg-rose-50/20'
                      : 'border-slate-200 focus:bg-white focus:border-emerald-500'
                  }`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPass(!showCurrentPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                >
                  {showCurrentPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {passwordErrors.currentPassword && (
                <p className="text-[11px] font-medium text-rose-600 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{passwordErrors.currentPassword}</span>
                </p>
              )}
            </div>

            {/* New Password */}
            <div className="space-y-1.5">
              <label htmlFor="new-pass" className="text-xs font-bold text-slate-800 block">
                New Password
              </label>
              <div className="relative">
                <input
                  id="new-pass"
                  type={showNewPass ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    if (passwordErrors.newPassword) {
                      setPasswordErrors((prev) => {
                        const copy = { ...prev };
                        delete copy.newPassword;
                        return copy;
                      });
                    }
                  }}
                  placeholder="At least 6 characters"
                  className={`w-full pl-3.5 pr-10 py-2.5 text-xs rounded-xl bg-slate-50 border transition outline-hidden ${
                    passwordErrors.newPassword
                      ? 'border-rose-400 bg-rose-50/20'
                      : 'border-slate-200 focus:bg-white focus:border-emerald-500'
                  }`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNewPass(!showNewPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                >
                  {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {passwordErrors.newPassword && (
                <p className="text-[11px] font-medium text-rose-600 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{passwordErrors.newPassword}</span>
                </p>
              )}
            </div>

            {/* Confirm New Password */}
            <div className="space-y-1.5">
              <label htmlFor="confirm-pass" className="text-xs font-bold text-slate-800 block">
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  id="confirm-pass"
                  type={showConfirmPass ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (passwordErrors.confirmPassword) {
                      setPasswordErrors((prev) => {
                        const copy = { ...prev };
                        delete copy.confirmPassword;
                        return copy;
                      });
                    }
                  }}
                  placeholder="Repeat new password"
                  className={`w-full pl-3.5 pr-10 py-2.5 text-xs rounded-xl bg-slate-50 border transition outline-hidden ${
                    passwordErrors.confirmPassword
                      ? 'border-rose-400 bg-rose-50/20'
                      : 'border-slate-200 focus:bg-white focus:border-emerald-500'
                  }`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPass(!showConfirmPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                >
                  {showConfirmPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {passwordErrors.confirmPassword && (
                <p className="text-[11px] font-medium text-rose-600 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{passwordErrors.confirmPassword}</span>
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <p className="text-[11px] text-slate-400">
              Passwords are salted and cryptographically hashed with PBKDF2.
            </p>

            <button
              id="btn-update-password"
              type="submit"
              disabled={passwordSaving || !currentPassword || !newPassword || !confirmPassword}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 active:scale-[0.98] text-white text-xs font-bold shadow-xs transition cursor-pointer disabled:opacity-40"
            >
              {passwordSaving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Updating...</span>
                </>
              ) : (
                <>
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Update Password</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* ========================================================================= */}
      {/* 4. DEMO PERSONA SWITCHER & SIGN OUT */}
      {/* ========================================================================= */}
      <div className="p-4 bg-indigo-50/60 border border-indigo-200/80 rounded-3xl space-y-3">
        <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-950">
          <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
          <span>Switch Test Persona (Evaluation Shortcut)</span>
        </div>
        <p className="text-[11px] text-indigo-800 leading-relaxed">
          Quickly switch between personas to test reports, claims, and administrative verification workflows.
        </p>
        <div className="grid grid-cols-3 gap-2 pt-1">
          <button
            type="button"
            onClick={() => loginAsDemo('STUDENT')}
            className={`p-2 rounded-xl text-xs font-bold border transition cursor-pointer text-center ${
              user.role === 'STUDENT'
                ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                : 'bg-white text-slate-700 hover:bg-slate-50 border-slate-200'
            }`}
          >
            🎓 Student
          </button>
          <button
            type="button"
            onClick={() => loginAsDemo('STAFF')}
            className={`p-2 rounded-xl text-xs font-bold border transition cursor-pointer text-center ${
              user.role === 'STAFF'
                ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                : 'bg-white text-slate-700 hover:bg-slate-50 border-slate-200'
            }`}
          >
            🔬 Staff
          </button>
          <button
            type="button"
            onClick={() => {
              loginAsDemo('ADMIN');
              onNavigate('admin');
            }}
            className={`p-2 rounded-xl text-xs font-bold border transition cursor-pointer text-center ${
              user.role === 'ADMIN'
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                : 'bg-white text-slate-700 hover:bg-slate-50 border-slate-200'
            }`}
          >
            🛡️ Admin
          </button>
        </div>
      </div>

      {/* Sign Out */}
      <div className="pt-2 flex justify-end">
        <button
          type="button"
          onClick={() => {
            logout();
            onNavigate('landing');
          }}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 rounded-xl transition cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out of CampusFind</span>
        </button>
      </div>
    </div>
  );
};
