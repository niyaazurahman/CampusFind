import React, { useState } from 'react';
import {
  FileText,
  Upload,
  Lock,
  Sparkles,
  Check,
  Image as ImageIcon,
  ArrowRight,
  Eye,
  Edit3,
  Clock,
  MapPin,
  HelpCircle,
  X,
  AlertCircle,
  Calendar,
  Tag,
  CheckCircle2,
} from 'lucide-react';
import { ItemCategory, ContactPreference, Item } from '../types';
import { CAMPUS_LOCATIONS } from '../components/items/ItemFilters';
import { api } from '../api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';

interface ReportLostViewProps {
  onSuccess: (newItemId: string) => void;
  onCancel: () => void;
  onNavigate: (view: string) => void;
  onViewItem?: (item: Item) => void;
}

const LOST_CATEGORIES: ItemCategory[] = [
  'Electronics',
  'Documents',
  'Wallet/Purse',
  'Keys',
  'Bags',
  'Clothing',
  'Umbrella',
  'Books',
  'Water Bottle',
  'Accessories',
  'ID/Cards',
  'Other',
];

const LOST_CAMPUS_LOCATIONS = [
  'Library',
  'Canteen',
  'Classroom',
  'Laboratory',
  'Auditorium',
  'Parking Area',
  'Hostel',
  'Sports Ground',
  'Bus Area',
  'Other',
];

const SAMPLE_LOST_IMAGES: Record<string, string> = {
  Umbrella:
    'https://images.unsplash.com/photo-1517404215738-15263e9f9178?w=800&auto=format&fit=crop&q=80',
  'Water Bottle':
    'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=800&auto=format&fit=crop&q=80',
  'Wallet/Purse':
    'https://images.unsplash.com/photo-1627123424574-724758594e93?w=800&auto=format&fit=crop&q=80',
  Electronics:
    'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&auto=format&fit=crop&q=80',
  Keys:
    'https://images.unsplash.com/photo-1582139329536-e7284fece509?w=800&auto=format&fit=crop&q=80',
  Bags:
    'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&auto=format&fit=crop&q=80',
  Books:
    'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800&auto=format&fit=crop&q=80',
  Clothing:
    'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800&auto=format&fit=crop&q=80',
  Accessories:
    'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=800&auto=format&fit=crop&q=80',
  'ID/Cards':
    'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=800&auto=format&fit=crop&q=80',
  Documents:
    'https://images.unsplash.com/photo-1568667256549-094345857637?w=800&auto=format&fit=crop&q=80',
  Other:
    'https://images.unsplash.com/photo-1584438784894-089d6a62b8fa?w=800&auto=format&fit=crop&q=80',
};

// Natural language extraction helper
function parseNaturalLossPhrase(input: string): {
  suggestedTitle: string;
  suggestedCategory?: ItemCategory;
  suggestedColor?: string;
} {
  const lower = input.toLowerCase().trim();
  let suggestedColor = '';
  let suggestedCategory: ItemCategory | undefined;

  const colorList = ['black', 'blue', 'red', 'brown', 'white', 'green', 'yellow', 'gray', 'silver', 'gold', 'purple', 'pink', 'teal', 'orange'];
  for (const c of colorList) {
    if (new RegExp(`\\b${c}\\b`, 'i').test(lower)) {
      suggestedColor = c.charAt(0).toUpperCase() + c.slice(1);
      break;
    }
  }

  // Detect category keywords
  if (lower.includes('umbrella')) suggestedCategory = 'Umbrella';
  else if (lower.includes('bottle') || lower.includes('flask') || lower.includes('cup')) suggestedCategory = 'Water Bottle';
  else if (lower.includes('wallet') || lower.includes('purse') || lower.includes('billfold')) suggestedCategory = 'Wallet/Purse';
  else if (lower.includes('key') || lower.includes('keychain') || lower.includes('fob')) suggestedCategory = 'Keys';
  else if (lower.includes('bag') || lower.includes('backpack') || lower.includes('tote') || lower.includes('pouch')) suggestedCategory = 'Bags';
  else if (lower.includes('calculator') || lower.includes('macbook') || lower.includes('laptop') || lower.includes('phone') || lower.includes('earbuds') || lower.includes('airpods') || lower.includes('ipad') || lower.includes('tablet')) suggestedCategory = 'Electronics';
  else if (lower.includes('book') || lower.includes('textbook') || lower.includes('notebook')) suggestedCategory = 'Books';
  else if (lower.includes('jacket') || lower.includes('hoodie') || lower.includes('coat') || lower.includes('sweater') || lower.includes('scarf') || lower.includes('hat')) suggestedCategory = 'Clothing';
  else if (lower.includes('id') || lower.includes('card') || lower.includes('badge') || lower.includes('license')) suggestedCategory = 'ID/Cards';
  else if (lower.includes('document') || lower.includes('notes') || lower.includes('folder') || lower.includes('passport')) suggestedCategory = 'Documents';
  else if (lower.includes('watch') || lower.includes('glasses') || lower.includes('sunglasses') || lower.includes('necklace') || lower.includes('ring')) suggestedCategory = 'Accessories';

  // Clean title phrase
  let cleaned = lower
    .replace(/^i\s+lost\s+my\s+/i, '')
    .replace(/^i\s+lost\s+/i, '')
    .replace(/^my\s+/i, '')
    .replace(/^lost\s+/i, '')
    .replace(/\s+is\s+missing$/i, '')
    .replace(/\s+is\s+lost$/i, '')
    .replace(/\s+missing$/i, '')
    .trim();

  if (cleaned.length === 0) {
    cleaned = input.trim();
  }

  // Capitalize words
  const words = cleaned.split(/\s+/).map((w) => w.charAt(0).toUpperCase() + w.slice(1));
  const suggestedTitle = words.join(' ');

  return {
    suggestedTitle,
    suggestedCategory,
    suggestedColor,
  };
}

export const ReportLostView: React.FC<ReportLostViewProps> = ({
  onSuccess,
  onCancel,
  onNavigate,
  onViewItem,
}) => {
  const { user } = useAuth();
  const { showToast } = useToast();

  // Natural language query input
  const [naturalQuery, setNaturalQuery] = useState('');
  const [suggestionApplied, setSuggestionApplied] = useState(false);

  // Form states
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ItemCategory>('Umbrella');
  const [brand, setBrand] = useState('');
  const [color, setColor] = useState('');
  const [description, setDescription] = useState('');

  // Location states
  const [location, setLocation] = useState('Library');
  const [specificLocation, setSpecificLocation] = useState('');

  // Date & time states
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [approximateTime, setApproximateTime] = useState('');
  const [timeUnknown, setTimeUnknown] = useState(false);

  // Identifying features & contact
  const [identifyingFeatures, setIdentifyingFeatures] = useState('');
  const [contactPreference, setContactPreference] = useState<ContactPreference>('BOTH');

  // Image handling
  const [image, setImage] = useState<string>(SAMPLE_LOST_IMAGES.Umbrella);
  const [imageFileName, setImageFileName] = useState<string>('');
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  // Preview & Submission states
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedItem, setSubmittedItem] = useState<Item | null>(null);

  // Handle Natural Language Input Change
  const handleNaturalInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setNaturalQuery(val);

    if (val.trim().length > 3) {
      const parsed = parseNaturalLossPhrase(val);
      if (parsed.suggestedTitle) {
        setTitle(parsed.suggestedTitle);
      }
      if (parsed.suggestedCategory) {
        setCategory(parsed.suggestedCategory);
        if (SAMPLE_LOST_IMAGES[parsed.suggestedCategory]) {
          setImage(SAMPLE_LOST_IMAGES[parsed.suggestedCategory]);
        }
      }
      if (parsed.suggestedColor) {
        setColor(parsed.suggestedColor);
      }
      setSuggestionApplied(true);
    }
  };

  const handleApplyPresetQuery = (phrase: string) => {
    setNaturalQuery(phrase);
    const parsed = parseNaturalLossPhrase(phrase);
    if (parsed.suggestedTitle) setTitle(parsed.suggestedTitle);
    if (parsed.suggestedCategory) {
      setCategory(parsed.suggestedCategory);
      if (SAMPLE_LOST_IMAGES[parsed.suggestedCategory]) {
        setImage(SAMPLE_LOST_IMAGES[parsed.suggestedCategory]);
      }
    }
    if (parsed.suggestedColor) setColor(parsed.suggestedColor);
    setSuggestionApplied(true);
  };

  // Image upload handler
  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file (JPG, PNG, WebP).', 'error');
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      showToast('Image size exceeds 8MB limit. Please choose a smaller photo.', 'error');
      return;
    }

    setIsUploadingImage(true);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = reader.result as string;
        // Upload to backend storage
        const res = await api.upload.image(base64, file.name);
        if (res.success && res.data?.url) {
          setImage(res.data.url);
          setImageFileName(file.name);
          showToast('Photo uploaded successfully!', 'success');
        } else {
          // Fallback to data URI
          setImage(base64);
          setImageFileName(file.name);
          showToast('Photo attached.', 'info');
        }
        setIsUploadingImage(false);
      };
      reader.readAsDataURL(file);
    } catch (err: any) {
      setIsUploadingImage(false);
      showToast('Could not process image. Please try again.', 'error');
    }
  };

  const handleRemoveImage = () => {
    setImage('');
    setImageFileName('');
    showToast('Photo removed.', 'info');
  };

  const handleResetToPreset = () => {
    const preset = SAMPLE_LOST_IMAGES[category] || SAMPLE_LOST_IMAGES.Other;
    setImage(preset);
    setImageFileName('');
    showToast('Applied sample category image.', 'info');
  };

  // Validation
  const validateForm = (): boolean => {
    if (!title.trim()) {
      showToast('Please specify the item name or title.', 'error');
      return false;
    }
    if (!category) {
      showToast('Please select an item category.', 'error');
      return false;
    }
    if (!location.trim()) {
      showToast('Please select where you lost the item.', 'error');
      return false;
    }
    if (!date) {
      showToast('Please specify the date when the item was lost.', 'error');
      return false;
    }
    if (!description.trim()) {
      showToast('Please provide a brief description of the item.', 'error');
      return false;
    }
    return true;
  };

  const handleFormSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);

    const payload = {
      type: 'LOST',
      title: title.trim(),
      category,
      brand: brand.trim() || undefined,
      color: color.trim() || undefined,
      description: description.trim(),
      location: location === 'Other' && specificLocation ? specificLocation : location,
      specificLocation: specificLocation.trim() || undefined,
      date,
      lostDate: date,
      approximateTime: timeUnknown ? 'Time Unknown' : approximateTime.trim() || undefined,
      timeUnknown,
      identifyingFeatures: identifyingFeatures.trim() || undefined,
      contactPreference,
      image: image || SAMPLE_LOST_IMAGES[category] || SAMPLE_LOST_IMAGES.Other,
      status: 'Searching',
    };

    const res = await api.items.create(payload);
    setIsSubmitting(false);

    if (res.success && res.data) {
      setSubmittedItem(res.data);
      setShowPreviewModal(false);
      showToast('Missing-item report published! Automated matching is actively scanning.', 'success');
      onSuccess(res.data.id);
    } else {
      showToast(res.error || 'Failed to submit report. Please try again.', 'error');
    }
  };

  // -------------------------------------------------------------
  // POST-SUBMISSION SUCCESS SCREEN
  // -------------------------------------------------------------
  if (submittedItem) {
    return (
      <div className="max-w-2xl mx-auto py-10 px-4">
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-xs">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              Your missing-item report has been posted.
            </h1>
            <p className="text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
              We’ve registered your lost possession in the campus database and triggered our smart matching engine.
            </p>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl text-left space-y-2 max-w-md mx-auto text-xs">
            <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
              <span className="text-slate-500 font-medium">Report Reference ID:</span>
              <span className="font-mono font-bold text-slate-800">{submittedItem.id}</span>
            </div>
            <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
              <span className="text-slate-500 font-medium">Item Name:</span>
              <span className="font-bold text-slate-800">{submittedItem.title}</span>
            </div>
            <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
              <span className="text-slate-500 font-medium">Current Status:</span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 font-bold border border-rose-200 text-[11px]">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                {submittedItem.status || 'Searching'}
              </span>
            </div>
            <div className="flex justify-between items-center py-1">
              <span className="text-slate-500 font-medium">Reported Date:</span>
              <span className="text-slate-700">{new Date(submittedItem.createdAt).toLocaleDateString()}</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              id="btn-view-submitted-report"
              onClick={() => {
                if (onViewItem) onViewItem(submittedItem);
                else onNavigate('my-reports');
              }}
              className="w-full sm:w-auto px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition cursor-pointer shadow-xs flex items-center justify-center gap-2"
            >
              <Eye className="w-4 h-4" />
              <span>View Report</span>
            </button>
            <button
              id="btn-browse-potential-matches"
              onClick={() => onNavigate('matches')}
              className="w-full sm:w-auto px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl text-xs transition cursor-pointer shadow-xs flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>Browse Potential Matches</span>
            </button>
            <button
              id="btn-back-dashboard"
              onClick={() => onNavigate('dashboard')}
              className="w-full sm:w-auto px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs transition cursor-pointer"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // MAIN REPORT FORM
  // -------------------------------------------------------------
  return (
    <div className="max-w-4xl mx-auto py-6 pb-20 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 text-xs font-bold border border-rose-200 mb-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-600" />
            LOST PROPERTY REPORT
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Report a Missing Item
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Complete this quick report in under 2 minutes. Our campus system will automatically check recent findings.
          </p>
        </div>
        <button
          onClick={onCancel}
          className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-200/70 rounded-xl transition cursor-pointer"
        >
          Cancel
        </button>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); setShowPreviewModal(true); }} className="space-y-6">
        {/* STEP 1: NATURAL INPUT */}
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <span className="w-6 h-6 rounded-full bg-rose-100 text-rose-600 text-xs flex items-center justify-center font-black">
              1
            </span>
            <label htmlFor="natural-input" className="text-base font-extrabold text-slate-900">
              What did you lose?
            </label>
          </div>
          <p className="text-xs text-slate-500">
            Type naturally in your own words. We’ll auto-populate the details for you to review and edit.
          </p>

          <div className="relative">
            <input
              id="natural-input"
              type="text"
              value={naturalQuery}
              onChange={handleNaturalInputChange}
              placeholder="e.g., My black umbrella is missing, or I lost my blue water bottle"
              className="w-full text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3 text-slate-900 font-medium focus:outline-none focus:border-rose-500 focus:bg-white transition"
            />
          </div>

          {/* Quick Click Prompts */}
          <div className="pt-1">
            <span className="text-[11px] font-semibold text-slate-400 block mb-1.5">Try an example:</span>
            <div className="flex flex-wrap gap-1.5">
              {[
                'My black umbrella is missing',
                'I lost my brown wallet',
                'My blue water bottle is missing',
                'I lost my calculator',
              ].map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => handleApplyPresetQuery(example)}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer font-medium"
                >
                  “{example}”
                </button>
              ))}
            </div>
          </div>

          {suggestionApplied && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-xs text-emerald-800">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  Suggested: <strong>{title || 'Item'}</strong> • Category: <strong>{category}</strong>
                  {color ? ` • Color: ${color}` : ''}
                </span>
              </div>
              <span className="text-[10px] text-emerald-600 font-semibold">Editable below</span>
            </div>
          )}
        </div>

        {/* STEP 2: ITEM PHOTO */}
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-rose-100 text-rose-600 text-xs flex items-center justify-center font-black">
                2
              </span>
              <h2 className="text-base font-extrabold text-slate-900">What does it look like?</h2>
            </div>
            <span className="text-[11px] font-semibold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
              Optional, but strongly encouraged
            </span>
          </div>
          <p className="text-xs text-slate-500">
            A photo helps campus staff and students instantly recognize your possession. Upload your own photo, or use a realistic category reference.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
            {/* Image Preview Box */}
            <div className="relative aspect-4/3 sm:aspect-square bg-slate-100 rounded-2xl overflow-hidden border border-slate-200 flex items-center justify-center group">
              {image ? (
                <>
                  <img
                    src={image}
                    alt="Uploaded item"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 p-2">
                    <label
                      htmlFor="photo-upload-overlay"
                      className="px-2.5 py-1.5 bg-white text-slate-900 text-xs font-bold rounded-lg shadow-sm cursor-pointer hover:bg-slate-100 transition"
                    >
                      Replace
                    </label>
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      className="px-2.5 py-1.5 bg-rose-600 text-white text-xs font-bold rounded-lg shadow-sm cursor-pointer hover:bg-rose-700 transition"
                    >
                      Remove
                    </button>
                  </div>
                </>
              ) : (
                <div className="text-center p-4 text-slate-400 space-y-2">
                  <ImageIcon className="w-8 h-8 mx-auto stroke-1 text-slate-300" />
                  <p className="text-xs">No photo attached yet</p>
                </div>
              )}
            </div>

            {/* Upload Controls */}
            <div className="sm:col-span-2 space-y-3">
              <div className="border-2 border-dashed border-slate-200 hover:border-rose-400 rounded-2xl p-4 sm:p-5 text-center transition bg-slate-50/50">
                <input
                  id="photo-upload-input"
                  type="file"
                  accept="image/png, image/jpeg, image/webp"
                  onChange={handleImageFileChange}
                  className="hidden"
                />
                <input
                  id="photo-upload-overlay"
                  type="file"
                  accept="image/png, image/jpeg, image/webp"
                  onChange={handleImageFileChange}
                  className="hidden"
                />

                <label
                  htmlFor="photo-upload-input"
                  className="cursor-pointer flex flex-col items-center gap-1.5"
                >
                  <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                    <Upload className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold text-slate-800">
                    {isUploadingImage ? 'Uploading & saving...' : 'Click or drag photo here to upload'}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Supports PNG, JPG, WebP up to 8MB.
                  </span>
                </label>
              </div>

              {/* Alternative Photo Preset Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                {imageFileName ? (
                  <span className="text-emerald-700 font-semibold text-[11px] flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> File: {imageFileName}
                  </span>
                ) : (
                  <span className="text-slate-400 text-[11px]">Don't have a photo right now?</span>
                )}

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleResetToPreset}
                    className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg text-xs transition cursor-pointer"
                  >
                    Use Sample {category} Photo
                  </button>
                  {image && (
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      className="px-2.5 py-1 text-rose-600 hover:bg-rose-50 rounded-lg text-xs font-semibold transition cursor-pointer"
                    >
                      Remove Photo
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* STEP 3: MISSING ITEM DETAILS */}
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-rose-100 text-rose-600 text-xs flex items-center justify-center font-black">
              3
            </span>
            <h2 className="text-base font-extrabold text-slate-900">Missing Item Details</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Item Name */}
            <div>
              <label htmlFor="item-name" className="block text-xs font-bold text-slate-700 mb-1">
                Item Name / Title <span className="text-rose-500">*</span>
              </label>
              <input
                id="item-name"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Black Umbrella or TI-84 Plus CE"
                className="w-full text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 focus:outline-none focus:border-rose-500 focus:bg-white"
              />
            </div>

            {/* Category */}
            <div>
              <label htmlFor="item-category" className="block text-xs font-bold text-slate-700 mb-1">
                Category <span className="text-rose-500">*</span>
              </label>
              <select
                id="item-category"
                value={category}
                onChange={(e) => {
                  const newCat = e.target.value as ItemCategory;
                  setCategory(newCat);
                  // Update preset photo if using default
                  if (!imageFileName && SAMPLE_LOST_IMAGES[newCat]) {
                    setImage(SAMPLE_LOST_IMAGES[newCat]);
                  }
                }}
                className="w-full text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-900 focus:outline-none focus:border-rose-500 focus:bg-white"
              >
                {LOST_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Brand */}
            <div>
              <label htmlFor="item-brand" className="block text-xs font-bold text-slate-700 mb-1">
                Brand / Make
              </label>
              <input
                id="item-brand"
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="e.g., Totes, Apple, Hydro Flask, Nike"
                className="w-full text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 focus:outline-none focus:border-rose-500 focus:bg-white"
              />
            </div>

            {/* Color */}
            <div>
              <label htmlFor="item-color" className="block text-xs font-bold text-slate-700 mb-1">
                Color
              </label>
              <input
                id="item-color"
                type="text"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                placeholder="e.g., Black, Navy Blue, Silver"
                className="w-full text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 focus:outline-none focus:border-rose-500 focus:bg-white"
              />
            </div>
          </div>

          {/* Public Description */}
          <div>
            <label htmlFor="item-description" className="block text-xs font-bold text-slate-700 mb-1">
              Description <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="item-description"
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the general look, material, size, or accessories (e.g., Black automatic umbrella with a curved wooden handle and silver release button)."
              className="w-full text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 focus:outline-none focus:border-rose-500 focus:bg-white"
            />
          </div>

          <div className="border-t border-slate-100 pt-4 space-y-4">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Where & When did you lose it?
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Campus Location */}
              <div>
                <label htmlFor="item-location" className="block text-xs font-bold text-slate-700 mb-1">
                  Campus Location <span className="text-rose-500">*</span>
                </label>
                <select
                  id="item-location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-900 focus:outline-none focus:border-rose-500 focus:bg-white"
                >
                  {LOST_CAMPUS_LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>

              {/* Specific Area / Description */}
              <div>
                <label htmlFor="specific-area" className="block text-xs font-bold text-slate-700 mb-1">
                  Specific Area / Description
                </label>
                <input
                  id="specific-area"
                  type="text"
                  value={specificLocation}
                  onChange={(e) => setSpecificLocation(e.target.value)}
                  placeholder="e.g., Near the second-floor library entrance or Table #4"
                  className="w-full text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 focus:outline-none focus:border-rose-500 focus:bg-white"
                />
              </div>

              {/* Date Lost */}
              <div>
                <label htmlFor="item-date" className="block text-xs font-bold text-slate-700 mb-1">
                  Date Lost <span className="text-rose-500">*</span>
                </label>
                <input
                  id="item-date"
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 focus:outline-none focus:border-rose-500 focus:bg-white"
                />
              </div>

              {/* Approximate Time */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="item-time" className="text-xs font-bold text-slate-700">
                    Approximate Time
                  </label>
                  <label className="text-[11px] text-slate-500 flex items-center gap-1 cursor-pointer">
                    <input
                      id="checkbox-time-unknown"
                      type="checkbox"
                      checked={timeUnknown}
                      onChange={(e) => setTimeUnknown(e.target.checked)}
                      className="rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                    />
                    <span>I’m not sure about the exact time</span>
                  </label>
                </div>
                <input
                  id="item-time"
                  type="text"
                  disabled={timeUnknown}
                  value={timeUnknown ? '' : approximateTime}
                  onChange={(e) => setApproximateTime(e.target.value)}
                  placeholder={timeUnknown ? 'Exact time not specified' : 'e.g., ~2:30 PM or After lunch class'}
                  className="w-full text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 focus:outline-none focus:border-rose-500 focus:bg-white disabled:bg-slate-100 disabled:text-slate-400"
                />
              </div>
            </div>
          </div>
        </div>

        {/* STEP 4: IDENTIFYING FEATURES (PROTECTED) */}
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-rose-100 text-rose-600 text-xs flex items-center justify-center font-black">
              4
            </span>
            <h2 className="text-base font-extrabold text-slate-900">
              Anything that makes your item easy to identify?
            </h2>
          </div>

          <div className="p-3.5 bg-amber-50/80 border border-amber-200/80 rounded-2xl flex items-start gap-2.5 text-xs text-amber-900">
            <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="font-bold">Protected Information:</span>
              <p className="text-[11px] text-amber-800 leading-relaxed">
                Identifying details are <strong>kept confidential</strong> and are NOT displayed publicly.
                Campus safety and administrators use this to verify true ownership before handing over turned-in property.
              </p>
            </div>
          </div>

          <textarea
            id="identifying-features"
            rows={2}
            value={identifyingFeatures}
            onChange={(e) => setIdentifyingFeatures(e.target.value)}
            placeholder="e.g., Small scratch near the handle, sticker on the back, blue ribbon attached, initials or name written inside, or custom keychain."
            className="w-full text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 focus:outline-none focus:border-amber-500 focus:bg-white"
          />
        </div>

        {/* STEP 5: CONTACT PREFERENCE */}
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-rose-100 text-rose-600 text-xs flex items-center justify-center font-black">
              5
            </span>
            <h2 className="text-base font-extrabold text-slate-900">Contact Preference</h2>
          </div>
          <p className="text-xs text-slate-500">
            Choose how you would like to be notified when a match or claim update occurs.
          </p>

          <div className="grid grid-cols-3 gap-2.5 max-w-md">
            {[
              { id: 'IN_APP', label: 'In-app notification' },
              { id: 'EMAIL', label: 'Email' },
              { id: 'BOTH', label: 'Both' },
            ].map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setContactPreference(option.id as ContactPreference)}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition cursor-pointer text-center ${
                  contactPreference === option.id
                    ? 'bg-rose-50 border-rose-400 text-rose-700 shadow-xs'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-slate-400">
            🔒 Private contact details are never exposed to other students on public listings.
          </p>
        </div>

        {/* SUBMIT OR PREVIEW ACTIONS */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="w-full sm:w-auto px-5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-200/80 rounded-xl transition cursor-pointer"
          >
            Cancel & Discard
          </button>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              id="btn-preview-report"
              type="button"
              onClick={() => {
                if (validateForm()) setShowPreviewModal(true);
              }}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl text-xs transition cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              <span>Preview Report</span>
            </button>

            <button
              id="btn-submit-missing-report"
              type="button"
              disabled={isSubmitting}
              onClick={() => handleFormSubmit()}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-black rounded-xl text-xs sm:text-sm shadow-xs transition cursor-pointer disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              <span>{isSubmitting ? 'Posting...' : 'Submit Missing Report'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* ------------------------------------------------------------- */}
      {/* REPORT PREVIEW MODAL (Requirement 7) */}
      {/* ------------------------------------------------------------- */}
      {showPreviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-lg w-full shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider bg-rose-100 text-rose-700 px-2 py-0.5 rounded-md">
                  Report Preview
                </span>
                <span className="text-xs text-slate-500">Review before publishing</span>
              </div>
              <button
                onClick={() => setShowPreviewModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Preview Card Content */}
            <div className="p-6 space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                {image && (
                  <div className="aspect-16/9 bg-slate-100 overflow-hidden relative">
                    <img
                      src={image}
                      alt={title}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute top-3 left-3 flex gap-1.5">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-rose-600 text-white shadow-xs">
                        MISSING ITEM
                      </span>
                    </div>
                  </div>
                )}

                <div className="p-5 space-y-3">
                  <div>
                    <h3 className="text-xl font-extrabold text-slate-900">{title || 'Untitled Missing Item'}</h3>
                    <div className="flex flex-wrap gap-2 text-xs text-slate-600 mt-2">
                      <span className="inline-flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-lg">
                        <strong>Category:</strong> {category}
                      </span>
                      {color && (
                        <span className="inline-flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-lg">
                          <strong>Color:</strong> {color}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-lg">
                        <strong>Last seen:</strong> {location}
                        {specificLocation ? ` (${specificLocation})` : ''}
                      </span>
                      <span className="inline-flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-lg">
                        <strong>Date:</strong> {date}
                      </span>
                    </div>
                  </div>

                  <div className="text-xs text-slate-600 space-y-1 pt-2 border-t border-slate-100">
                    <span className="font-bold text-slate-800 block">Description:</span>
                    <p className="text-slate-600 leading-relaxed">
                      {description || 'No description provided.'}
                    </p>
                  </div>

                  {identifyingFeatures && (
                    <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 space-y-1">
                      <span className="font-bold flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5 text-amber-600" />
                        Confidential Identifying Detail (Hidden Publicly):
                      </span>
                      <p className="text-amber-800">{identifyingFeatures}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200 rounded-xl transition cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Report</span>
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleFormSubmit()}
                className="inline-flex items-center gap-1.5 px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs shadow-xs transition cursor-pointer disabled:opacity-50"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{isSubmitting ? 'Submitting...' : 'Submit Missing Report'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
