import crypto from 'crypto';
import { Item, Match, Claim, Notification, ContentReport } from '../../src/types.js';

export function hashPassword(password: string, salt: string): string {
  return crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
}

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  salt: string;
  role: 'STUDENT' | 'STAFF' | 'ADMIN';
  studentStaffId: string;
  department?: string;
  phone?: string;
  avatar?: string;
  profileImage?: string;
  semester?: string;
  designation?: string;
  emailVerified: boolean;
  verificationToken?: string;
  verificationTokenExpires?: string;
  resetTokenHash?: string;
  resetTokenExpires?: string;
  createdAt: string;
  updatedAt?: string;
}

const salt1 = 'campusfind_salt_student_01';
const salt2 = 'campusfind_salt_staff_02';
const salt3 = 'campusfind_salt_admin_03';

export const initialUsers: StoredUser[] = [
  {
    id: 'user-admin-01',
    name: 'Officer Eleanor Vance',
    email: 'admin@campus.edu',
    passwordHash: hashPassword('Admin123!', salt3),
    salt: salt3,
    role: 'ADMIN',
    studentStaffId: 'ADM-8804',
    department: 'Campus Safety & Lost Property Center',
    phone: '(555) 019-2834',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&q=80',
    emailVerified: true,
    createdAt: '2026-08-01T09:00:00Z',
  },
  {
    id: 'user-student-01',
    name: 'Marcus Chen',
    email: 'student@campus.edu',
    passwordHash: hashPassword('Password123!', salt1),
    salt: salt1,
    role: 'STUDENT',
    studentStaffId: 'STU-2024-9182',
    department: 'Computer Science & Engineering',
    phone: '(555) 014-8891',
    avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=256&q=80',
    emailVerified: true,
    createdAt: '2026-08-15T10:30:00Z',
  },
  {
    id: 'user-staff-01',
    name: 'Dr. Sarah Jenkins',
    email: 'staff@campus.edu',
    passwordHash: hashPassword('Password123!', salt2),
    salt: salt2,
    role: 'STAFF',
    studentStaffId: 'STF-4419',
    department: 'Department of Biological Sciences',
    phone: '(555) 017-3392',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=256&q=80',
    emailVerified: true,
    createdAt: '2026-08-20T14:15:00Z',
  },
  {
    id: 'user-student-02',
    name: 'Aaliyah Patel',
    email: 'aaliyah.patel@campus.edu',
    passwordHash: hashPassword('Password123!', salt1),
    salt: salt1,
    role: 'STUDENT',
    studentStaffId: 'STU-2025-1044',
    department: 'School of Architecture',
    phone: '(555) 012-7741',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=256&q=80',
    emailVerified: true,
    createdAt: '2026-08-25T11:00:00Z',
  },
];

export const initialItems: Item[] = [];

export const initialMatches: Match[] = [];

export const initialClaims: Claim[] = [];

export const initialNotifications: Notification[] = [];

export const initialReports: ContentReport[] = [];
