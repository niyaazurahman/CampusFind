import { Router } from 'express';
import crypto from 'crypto';
import { db, hashPassword } from '../db/index.js';
import { StoredUser } from '../db/seedData.js';
import { generateToken, requireAuth, AuthenticatedRequest, toSafeUser } from '../middleware/auth.js';
import { rateLimiter } from '../middleware/rateLimit.js';
import { emailService } from '../services/emailService.js';

const router = Router();
const RESET_TOKEN_TTL_MS = 30 * 60 * 1000;

function hashResetToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function resetTokenMatches(storedHash: string | undefined, token: string): boolean {
  if (!storedHash) return false;

  const actual = Buffer.from(hashResetToken(token), 'hex');
  const expected = Buffer.from(storedHash, 'hex');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

// POST /api/auth/register
router.post('/register', rateLimiter(15, 60000), async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      confirmPassword,
      role = 'STUDENT',
      studentStaffId,
      department,
      semester,
      designation,
      phone,
    } = req.body;

    // 1. Strict validation of all required registration fields
    if (!name || !name.trim()) {
      res.status(400).json({ success: false, error: 'Full name is required.' });
      return;
    }

    if (!email || !email.trim()) {
      res.status(400).json({ success: false, error: 'Campus email address is required.' });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      res.status(400).json({ success: false, error: 'Please enter a valid email address.' });
      return;
    }

    if (!password) {
      res.status(400).json({ success: false, error: 'Password is required.' });
      return;
    }

    if (password.length < 6) {
      res.status(400).json({ success: false, error: 'Password must be at least 6 characters long.' });
      return;
    }

    if (password !== confirmPassword) {
      res.status(400).json({ success: false, error: 'Password confirmation does not match.' });
      return;
    }

    if (!department || !department.trim()) {
      res.status(400).json({ success: false, error: 'Department or branch is required.' });
      return;
    }

    if (!semester || !semester.trim()) {
      res.status(400).json({ success: false, error: 'Semester or year of study is required.' });
      return;
    }

    if (!designation || !designation.trim()) {
      res.status(400).json({ success: false, error: 'Designation (Student or Staff) is required.' });
      return;
    }

    if (!studentStaffId || !studentStaffId.trim()) {
      res.status(400).json({ success: false, error: 'Student or Staff ID number is required.' });
      return;
    }

    // 2. Check existing user
    const existing = await db.getUserByEmail(email);
    if (existing) {
      res.status(409).json({ success: false, error: 'An account with this email address already exists.' });
      return;
    }

    // 3. Generate salt and hash password
    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = hashPassword(password, salt);

    // 4. Generate time-limited, single-use verification token (24 hours)
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const verificationTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    // Prevent privilege escalation: new accounts are never ADMIN
    const sanitizedRole = role === 'STAFF' ? 'STAFF' : 'STUDENT';

    const newUser: StoredUser = {
      id: `user-${crypto.randomUUID().slice(0, 8)}`,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      passwordHash,
      salt,
      role: sanitizedRole,
      studentStaffId: studentStaffId.trim(),
      department: department.trim(),
      semester: semester.trim(),
      designation: designation.trim(),
      phone: phone?.trim() || '',
      avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}`,
      emailVerified: false,
      verificationToken,
      verificationTokenExpires,
      createdAt: new Date().toISOString(),
    };

    await db.addUser(newUser);

    // 5. Send real verification email via emailService abstraction
    const origin = req.get('origin') || `${req.protocol}://${req.get('host')}`;
    const emailResult = await emailService.sendVerificationEmail({
      to: newUser.email,
      name: newUser.name,
      token: verificationToken,
      origin,
    });

    // Do NOT auto-login: require verification before session issuance
    res.status(201).json({
      success: true,
      message: 'Registration successful! We have sent a verification link to your email address.',
      email: newUser.email,
      providerConfigured: emailResult.providerConfigured,
      verificationUrl: emailResult.verificationUrl,
      token: emailResult.token,
    });
  } catch (err: any) {
    console.error('[CampusFind Registration Error]', err);
    res.status(500).json({ success: false, error: 'Registration failed. Please try again.' });
  }
});

// POST /api/auth/login
router.post('/login', rateLimiter(25, 60000), async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ success: false, error: 'Email and password are required.' });
      return;
    }

    const user = await db.getUserByEmail(email);
    if (!user) {
      res.status(401).json({ success: false, error: 'Invalid email or password.' });
      return;
    }

    const calculatedHash = hashPassword(password, user.salt);
    if (calculatedHash !== user.passwordHash) {
      res.status(401).json({ success: false, error: 'Invalid email or password.' });
      return;
    }

    // Strict check: unverified users cannot access the dashboard or acquire sessions
    if (user.emailVerified === false) {
      res.status(403).json({
        success: false,
        unverified: true,
        email: user.email,
        error: 'Please verify your email address before continuing.',
      });
      return;
    }

    const token = generateToken(user);
    res.json({
      success: true,
      data: {
        user: toSafeUser(user),
        token,
      },
    });
  } catch (err: any) {
    console.error('[CampusFind Login Error]', err);
    res.status(500).json({ success: false, error: 'Login failed. Please try again.' });
  }
});

// POST /api/auth/verify-email - activate account with token
router.post('/verify-email', rateLimiter(30, 60000), async (req, res) => {
  try {
    const { token } = req.body;

    if (!token || typeof token !== 'string' || !token.trim()) {
      res.status(400).json({
        success: false,
        error: 'A valid verification token is required.',
      });
      return;
    }

    const cleanToken = token.trim();
    const user = await db.getUserByVerificationToken(cleanToken);

    if (!user) {
      res.status(400).json({
        success: false,
        error: 'This verification link is invalid or has already been used. Please request a new verification email.',
      });
      return;
    }

    // Check expiration
    if (user.verificationTokenExpires) {
      const expiresAt = new Date(user.verificationTokenExpires).getTime();
      if (Date.now() > expiresAt) {
        res.status(400).json({
          success: false,
          error: 'This verification link has expired. Please request a new verification link.',
        });
        return;
      }
    }

    // Activate user and invalidate single-use token
    await db.verifyUserEmail(user.id);

    console.log(`[CampusFind Security] User ${user.email} (${user.id}) successfully verified their email.`);

    res.json({
      success: true,
      message: 'Email verified successfully. You can now log in.',
    });
  } catch (err: any) {
    console.error('[CampusFind Verification Error]', err);
    res.status(500).json({ success: false, error: 'Verification failed. Please try again.' });
  }
});

// POST /api/auth/resend-verification - generate fresh single-use token and dispatch email
router.post('/resend-verification', rateLimiter(10, 60000), async (req, res) => {
  try {
    const { email } = req.body;

    if (!email || !email.trim()) {
      res.status(400).json({ success: false, error: 'Email address is required.' });
      return;
    }

    const user = await db.getUserByEmail(email.trim());
    if (!user) {
      // Non-revealing response to prevent user enumeration
      res.json({
        success: true,
        message: 'If an account is associated with this email address, a verification link has been sent.',
      });
      return;
    }

    if (user.emailVerified) {
      res.status(400).json({
        success: false,
        alreadyVerified: true,
        error: 'This email address is already verified. You can log in directly.',
      });
      return;
    }

    // Generate fresh single-use token and 24h expiration
    const newToken = crypto.randomBytes(32).toString('hex');
    const newExpires = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    await db.updateUser(user.id, {
      verificationToken: newToken,
      verificationTokenExpires: newExpires,
      updatedAt: new Date().toISOString(),
    });

    const origin = req.get('origin') || `${req.protocol}://${req.get('host')}`;
    const emailResult = await emailService.sendVerificationEmail({
      to: user.email,
      name: user.name,
      token: newToken,
      origin,
    });

    res.json({
      success: true,
      message: 'A fresh verification email has been dispatched. Please check your inbox.',
      providerConfigured: emailResult.providerConfigured,
      verificationUrl: emailResult.verificationUrl,
      token: emailResult.token,
    });
  } catch (err: any) {
    console.error('[CampusFind Resend Verification Error]', err);
    res.status(500).json({ success: false, error: 'Could not dispatch verification email.' });
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
  if (!req.user) {
    res.status(401).json({ success: false, error: 'Your session has expired. Please log in again.' });
    return;
  }
  res.json({
    success: true,
    data: {
      user: toSafeUser(req.user),
    },
  });
});

// POST /api/auth/forgot-password
router.post('/forgot-password', rateLimiter(10, 60000), async (req, res) => {
  const { email } = req.body;
  if (!email || typeof email !== 'string') {
    res.status(400).json({ success: false, error: 'Email is required' });
    return;
  }

  const genericMessage = 'If a matching campus account exists, password reset instructions have been dispatched.';
  const user = await db.getUserByEmail(email.trim());

  if (user) {
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenHash = hashResetToken(resetToken);
    const resetTokenExpires = new Date(Date.now() + RESET_TOKEN_TTL_MS).toISOString();

    await db.updateUser(user.id, {
      resetTokenHash,
      resetTokenExpires,
      updatedAt: new Date().toISOString(),
    });

    const origin = req.get('origin') || `${req.protocol}://${req.get('host')}`;
    const emailResult = await emailService.sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      token: resetToken,
      origin,
    });

    if (!emailResult.success) {
      console.error(`[CampusFind Password Reset] Failed to dispatch reset email to ${user.email}: ${emailResult.error}`);
    }

    const demoResetToken =
      process.env.NODE_ENV !== 'production' && !emailResult.providerConfigured
        ? emailResult.token
        : undefined;

    res.json({
      success: true,
      message: genericMessage,
      data: demoResetToken ? { demoResetToken } : undefined,
    });
    return;
  }

  res.json({
    success: true,
    message: genericMessage,
  });
});

// POST /api/auth/reset-password
router.post('/reset-password', rateLimiter(10, 60000), async (req, res) => {
  const { email, token, newPassword } = req.body;
  if (!email || !token || !newPassword) {
    res.status(400).json({ success: false, error: 'Email, reset token, and new password are required.' });
    return;
  }

  if (typeof email !== 'string' || typeof token !== 'string' || typeof newPassword !== 'string') {
    res.status(400).json({ success: false, error: 'Invalid password reset request.' });
    return;
  }

  if (newPassword.length < 6) {
    res.status(400).json({ success: false, error: 'Password must be at least 6 characters long.' });
    return;
  }

  const cleanToken = token.trim();
  if (!/^[a-f0-9]{64}$/i.test(cleanToken)) {
    res.status(400).json({ success: false, error: 'The reset token is invalid or has expired.' });
    return;
  }

  const user = await db.getUserByEmail(email.trim());
  if (!user || !resetTokenMatches(user.resetTokenHash, cleanToken)) {
    res.status(400).json({ success: false, error: 'The reset token is invalid or has expired.' });
    return;
  }

  if (!user.resetTokenExpires || Date.now() > new Date(user.resetTokenExpires).getTime()) {
    res.status(400).json({ success: false, error: 'The reset token is invalid or has expired.' });
    return;
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = hashPassword(newPassword, salt);
  await db.updateUser(user.id, {
    passwordHash,
    salt,
    resetTokenHash: undefined,
    resetTokenExpires: undefined,
    updatedAt: new Date().toISOString(),
  });

  res.json({ success: true, message: 'Password has been successfully updated. You can now log in.' });
});

// PUT /api/auth/profile - update current authenticated user's profile
router.put('/profile', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!req.user) {
    res.status(401).json({ success: false, error: 'Unauthorized. Please sign in.' });
    return;
  }

  try {
    const { name, department, phone, avatar, profileImage, semester, designation } = req.body;

    // Form Validation 1: Name cannot be empty
    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim()) {
        res.status(400).json({ success: false, error: 'Name cannot be empty.' });
        return;
      }
      if (name.trim().length > 100) {
        res.status(400).json({ success: false, error: 'Name cannot exceed 100 characters.' });
        return;
      }
    }

    // Form Validation 2: Phone number format validation (if provided)
    if (phone !== undefined && phone !== null && phone.trim() !== '') {
      const trimmedPhone = phone.trim();
      // Allow formats like (555) 014-8891, +1 555-014-8891, 5550148891, etc. (min 7 digits)
      const digitsOnly = trimmedPhone.replace(/\D/g, '');
      const phoneRegex = /^[\d\s\-\+\(\)\.]{7,25}$/;
      if (digitsOnly.length < 7 || !phoneRegex.test(trimmedPhone)) {
        res.status(400).json({
          success: false,
          error: 'Please provide a valid phone number format (e.g., (555) 014-8891).',
        });
        return;
      }
    }

    // Form Validation 3: Department validation
    if (department !== undefined && typeof department === 'string' && department.trim().length > 100) {
      res.status(400).json({ success: false, error: 'Department name is too long (max 100 characters).' });
      return;
    }

    // Form Validation 4: Semester validation
    if (semester !== undefined && typeof semester === 'string' && semester.trim().length > 60) {
      res.status(400).json({ success: false, error: 'Semester selection is too long.' });
      return;
    }

    // Form Validation 5: Designation validation
    if (designation !== undefined && typeof designation === 'string' && designation.trim().length > 100) {
      res.status(400).json({ success: false, error: 'Designation is too long.' });
      return;
    }

    // Security: Explicitly forbid modifying role, email, id, passwordHash, salt
    // Only allow safe user fields
    const updates: Partial<StoredUser> = {
      updatedAt: new Date().toISOString(),
    };

    if (name !== undefined) {
      updates.name = name.trim();
    }
    if (department !== undefined) {
      updates.department = department.trim();
    }
    if (phone !== undefined) {
      updates.phone = phone ? phone.trim() : '';
    }
    if (semester !== undefined) {
      updates.semester = semester.trim();
    }
    if (designation !== undefined) {
      updates.designation = designation.trim();
    }

    // Handle avatar / profileImage (including removing avatar by setting empty string or null)
    if (avatar !== undefined || profileImage !== undefined) {
      const chosenAvatar = avatar !== undefined ? avatar : profileImage;
      updates.avatar = chosenAvatar || '';
      updates.profileImage = chosenAvatar || '';
    }

    const updated = await db.updateUser(req.user.id, updates);
    if (!updated) {
      res.status(404).json({ success: false, error: 'User record not found.' });
      return;
    }

    res.json({
      success: true,
      message: 'Profile updated successfully.',
      data: {
        user: toSafeUser(updated),
      },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to update profile.' });
  }
});

// POST /api/auth/change-password - authenticated user updates their own password securely
router.post('/change-password', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!req.user) {
    res.status(401).json({ success: false, error: 'Unauthorized. Please sign in.' });
    return;
  }

  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmPassword) {
      res.status(400).json({
        success: false,
        error: 'Current password, new password, and confirmation are all required.',
      });
      return;
    }

    // 1. Verify current password
    const currentHash = hashPassword(currentPassword, req.user.salt);
    if (currentHash !== req.user.passwordHash) {
      res.status(400).json({
        success: false,
        error: 'Current password is incorrect. Please verify and try again.',
      });
      return;
    }

    // 2. Validate new password length
    if (newPassword.length < 6) {
      res.status(400).json({
        success: false,
        error: 'New password must be at least 6 characters long.',
      });
      return;
    }

    // 3. Ensure new password differs from current
    if (newPassword === currentPassword) {
      res.status(400).json({
        success: false,
        error: 'New password cannot be the same as your current password.',
      });
      return;
    }

    // 4. Ensure new passwords match
    if (newPassword !== confirmPassword) {
      res.status(400).json({
        success: false,
        error: 'New password and confirmation password do not match.',
      });
      return;
    }

    // 5. Hash and securely store new password with freshly generated salt
    const newSalt = crypto.randomBytes(16).toString('hex');
    const newPasswordHash = hashPassword(newPassword, newSalt);

    const updated = await db.updateUser(req.user.id, {
      passwordHash: newPasswordHash,
      salt: newSalt,
      updatedAt: new Date().toISOString(),
    });

    if (!updated) {
      res.status(404).json({ success: false, error: 'User record not found.' });
      return;
    }

    res.json({
      success: true,
      message: 'Password changed successfully.',
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to change password.' });
  }
});

export default router;
