/**
 * CampusFind – Shared TypeScript Data Types and Interfaces
 */

export type UserRole = 'STUDENT' | 'STAFF' | 'ADMIN' | 'USER';

export type ItemType = 'LOST' | 'FOUND';

export type ItemCategory =
  | 'Electronics'
  | 'Documents'
  | 'Wallet/Purse'
  | 'Keys'
  | 'Bags'
  | 'Clothing'
  | 'Umbrella'
  | 'Books'
  | 'Water Bottle'
  | 'Accessories'
  | 'ID/Cards'
  | 'Other';

export type ItemStatus =
  | 'LOST'
  | 'FOUND'
  | 'MATCHED'
  | 'CLAIMED'
  | 'VERIFIED'
  | 'RETURNED'
  | 'Searching'
  | 'Potential Match'
  | 'Claim/Verification'
  | 'Recovered'
  | 'Closed';

export type ClaimStatus =
  | 'Pending'
  | 'Under Review'
  | 'Approved'
  | 'Rejected'
  | 'Completed';

export type ContactPreference =
  | 'CAMPUS_EMAIL'
  | 'PHONE'
  | 'CAMPUS_OFFICE'
  | 'IN_APP'
  | 'EMAIL'
  | 'BOTH';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  studentStaffId: string;
  department?: string;
  phone?: string;
  avatar?: string;
  profileImage?: string;
  semester?: string;
  designation?: string;
  emailVerified: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface Item {
  id: string;
  type: ItemType;
  title: string;
  category: ItemCategory;
  description: string;
  image?: string;
  color: string;
  brand: string;
  location: string;
  specificLocation?: string;
  date: string; // YYYY-MM-DD
  lostDate?: string;
  approximateTime?: string;
  timeUnknown?: boolean;
  identifyingFeatures?: string; // Private or general details
  currentCustody?: string; // Where the found item is physically kept (e.g. "Main Security Office Desk")
  status: ItemStatus;
  userId: string;
  userName?: string;
  userRole?: UserRole;
  userEmail?: string;
  contactPreference: ContactPreference;
  createdAt: string;
  updatedAt: string;
}

export interface ClaimVerificationDetails {
  uniqueIdentifyingDetail: string; // e.g. "Scratch on back, initials JS inside collar"
  approximatePurchaseDate?: string;
  additionalDescription: string;
  supportingInformation?: string; // e.g. "Receipt number or lock screen photo info"
}

export interface Claim {
  id: string;
  itemId: string;
  item?: Item;
  claimantId: string;
  claimantName?: string;
  claimantEmail?: string;
  claimantRole?: UserRole;
  verificationDetails: ClaimVerificationDetails;
  status: ClaimStatus;
  adminRemarks?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MatchFactor {
  label: string;
  score: number;
}

export interface Match {
  id: string;
  lostItemId: string;
  foundItemId: string;
  lostItem?: Item;
  foundItem?: Item;
  matchScore: number; // e.g. 87
  matchingFactors: string[];
  status: 'POTENTIAL' | 'CONFIRMED' | 'DISMISSED';
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: 'MATCH_FOUND' | 'CLAIM_SUBMITTED' | 'CLAIM_STATUS' | 'ITEM_RETURNED' | 'SYSTEM';
  title: string;
  message: string;
  linkItemId?: string;
  read: boolean;
  createdAt: string;
}

export interface ContentReport {
  id: string;
  reporterId: string;
  reporterName?: string;
  itemId: string;
  itemTitle?: string;
  reason: string;
  status: 'PENDING' | 'RESOLVED' | 'DISMISSED';
  createdAt: string;
}

export interface PlatformStats {
  totalUsers: number;
  totalLost: number;
  totalFound: number;
  activeClaims: number;
  pendingClaims: number;
  returnedItems: number;
  recoveryRate: number; // percentage
  categoryCounts: Record<string, number>;
  locationCounts: Record<string, number>;
}

export interface PublicPlatformStats {
  totalLost: number;
  totalFound: number;
  returnedItems: number;
  recoveryRate: number;
  categoryCounts: Record<string, number>;
  locationCounts: Record<string, number>;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  unverified?: boolean;
  email?: string;
  providerConfigured?: boolean;
  verificationUrl?: string;
  token?: string;
  alreadyVerified?: boolean;
}
