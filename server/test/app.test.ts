import test, { after, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import fs from 'fs';
import os from 'os';
import path from 'path';
import type { AddressInfo } from 'node:net';

type JsonResponse = {
  status: number;
  json: any;
};

let baseUrl = '';
let server: ReturnType<express.Express['listen']>;
let db: typeof import('../db/index.js')['db'];
let tempDir = '';
let apiModule: typeof import('../../src/api.js');

function requestJson(
  method: string,
  endpoint: string,
  token?: string,
  body?: unknown
): Promise<JsonResponse> {
  return fetch(`${baseUrl}${endpoint}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  }).then(async (response) => ({
    status: response.status,
    json: await response.json(),
  }));
}

async function login(email: string, password: string): Promise<string> {
  const response = await requestJson('POST', '/api/auth/login', undefined, {
    email,
    password,
  });
  assert.equal(response.status, 200);
  assert.ok(response.json.data.token);
  return response.json.data.token;
}

async function register(
  email: string,
  role: 'STUDENT' | 'STAFF',
  name: string
): Promise<{ token: string; email: string }> {
  const response = await requestJson('POST', '/api/auth/register', undefined, {
    name,
    email,
    password: 'Password123!',
    confirmPassword: 'Password123!',
    role,
    studentStaffId: role === 'STUDENT' ? 'STU-TEST-01' : 'STF-TEST-01',
    department: 'Testing Department',
    semester: role === 'STUDENT' ? 'Semester 1' : 'N/A',
    designation: role === 'STUDENT' ? 'Student' : 'Staff',
  });

  assert.equal(response.status, 201);
  assert.ok(response.json.token);
  return { token: response.json.token, email: response.json.email };
}

async function createItem(
  token: string,
  type: 'LOST' | 'FOUND',
  title: string,
  location = 'Library'
): Promise<any> {
  const response = await requestJson('POST', '/api/items', token, {
    type,
    title,
    category: 'Electronics',
    description: `${title} with silver finish`,
    color: 'Silver',
    brand: 'Apple',
    location,
    date: '2026-12-24',
    contactPreference: 'CAMPUS_EMAIL',
  });
  assert.equal(response.status, 201);
  return response.json.data;
}

before(async () => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'campusfind-tests-'));
  process.env.CAMPUSFIND_DB_FILE = path.join(tempDir, 'campusfind-db.json');

  const dbModule = await import('../db/index.js');
  db = dbModule.db;

  const [
    authModule,
    itemsModule,
    claimsModule,
    matchesModule,
    notificationsModule,
    adminModule,
    uploadModule,
    usersModule,
    statsModule,
    apiImport,
  ] = await Promise.all([
    import('../routes/auth.js'),
    import('../routes/items.js'),
    import('../routes/claims.js'),
    import('../routes/matches.js'),
    import('../routes/notifications.js'),
    import('../routes/admin.js'),
    import('../routes/upload.js'),
    import('../routes/users.js'),
    import('../routes/stats.js'),
    import('../../src/api.js'),
  ]);

  apiModule = apiImport;

  const app = express();
  app.use(express.json({ limit: '10mb' }));
  app.use('/api/auth', authModule.default);
  app.use('/api/items', itemsModule.default);
  app.use('/api/claims', claimsModule.default);
  app.use('/api/matches', matchesModule.default);
  app.use('/api/notifications', notificationsModule.default);
  app.use('/api/admin', adminModule.default);
  app.use('/api/upload', uploadModule.default);
  app.use('/api/users', usersModule.default);
  app.use('/api/stats', statsModule.default);

  server = app.listen(0);
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  baseUrl = `http://127.0.0.1:${(address as AddressInfo).port}`;
});

beforeEach(async () => {
  await db.resetToSeed();
});

after(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
  fs.rmSync(tempDir, { recursive: true, force: true });
});

test('registers and verifies student and staff accounts', async () => {
  const student = await register('student.test@campus.edu', 'STUDENT', 'Test Student');
  const staff = await register('staff.test@campus.edu', 'STAFF', 'Test Staff');

  const studentVerification = await requestJson(
    'POST',
    '/api/auth/verify-email',
    undefined,
    { token: student.token }
  );
  const staffVerification = await requestJson(
    'POST',
    '/api/auth/verify-email',
    undefined,
    { token: staff.token }
  );

  assert.equal(studentVerification.status, 200);
  assert.equal(staffVerification.status, 200);
  assert.ok(await login(student.email, 'Password123!'));
  assert.ok(await login(staff.email, 'Password123!'));
});

test('authenticates administrators and rejects invalid credentials', async () => {
  assert.ok(await login('admin@campus.edu', 'Admin123!'));

  const invalid = await requestJson('POST', '/api/auth/login', undefined, {
    email: 'admin@campus.edu',
    password: 'wrong-password',
  });
  assert.equal(invalid.status, 401);
});

test('rejects expired verification tokens', async () => {
  const account = await register('expired@campus.edu', 'STUDENT', 'Expired Student');
  const user = await db.getUserByEmail(account.email);
  assert.ok(user);
  await db.updateUser(user.id, {
    verificationTokenExpires: new Date(Date.now() - 1000).toISOString(),
  });

  const response = await requestJson(
    'POST',
    '/api/auth/verify-email',
    undefined,
    { token: account.token }
  );
  assert.equal(response.status, 400);
});

test('restores valid sessions and rejects invalid sessions', async () => {
  const token = await login('student@campus.edu', 'Password123!');
  const valid = await requestJson('GET', '/api/auth/me', token);
  assert.equal(valid.status, 200);
  assert.equal(valid.json.data.user.email, 'student@campus.edu');

  const invalid = await requestJson('GET', '/api/auth/me', 'invalid-token');
  assert.equal(invalid.status, 401);

  const storage = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
      clear: () => storage.clear(),
      key: (index: number) => [...storage.keys()][index] ?? null,
      get length() {
        return storage.size;
      },
    } as Storage,
  });

  apiModule.tokenStorage.set('test-token');
  assert.equal(apiModule.tokenStorage.get(), 'test-token');
  apiModule.tokenStorage.clear();
  assert.equal(apiModule.tokenStorage.get(), null);
});

test('creates, browses, filters, sorts, and retrieves lost/found items', async () => {
  const studentToken = await login('student@campus.edu', 'Password123!');
  const staffToken = await login('staff@campus.edu', 'Password123!');

  const lost = await createItem(studentToken, 'LOST', 'Silver MacBook Pro');
  const found = await createItem(staffToken, 'FOUND', 'Apple MacBook');
  await createItem(studentToken, 'LOST', 'Blue Umbrella', 'Student Union');

  const browse = await requestJson(
    'GET',
    '/api/items?type=LOST&category=Electronics&location=Library&sortBy=title'
  );
  assert.equal(browse.status, 200);
  assert.ok(browse.json.data.some((item: any) => item.id === lost.id));
  assert.ok(!browse.json.data.some((item: any) => item.id === found.id));

  const search = await requestJson('GET', '/api/items?search=MacBook');
  assert.equal(search.status, 200);
  assert.equal(search.json.data.length, 2);

  const sorted = await requestJson('GET', '/api/items?type=LOST&sortBy=title');
  assert.deepEqual(
    sorted.json.data.map((item: any) => item.title),
    ['Blue Umbrella', 'Silver MacBook Pro']
  );

  const details = await requestJson('GET', `/api/items/${lost.id}`);
  assert.equal(details.status, 200);
  assert.equal(details.json.data.title, lost.title);

  const missing = await requestJson('GET', '/api/items/missing-item');
  assert.equal(missing.status, 404);

  const myReports = await requestJson('GET', '/api/items?userId=ME', studentToken);
  assert.equal(myReports.status, 200);
  assert.ok(myReports.json.data.every((item: any) => item.userId === 'user-student-01'));
  assert.equal(myReports.json.data.length, 2);

  const otherUserQuery = await requestJson(
    'GET',
    '/api/items?userId=user-staff-01',
    studentToken
  );
  assert.equal(otherUserQuery.status, 403);

  const unauthenticatedMyReports = await requestJson(
    'GET',
    '/api/items?userId=ME'
  );
  assert.equal(unauthenticatedMyReports.status, 401);
});

test('generates explainable smart matches and protects match updates', async () => {
  const studentToken = await login('student@campus.edu', 'Password123!');
  const staffToken = await login('staff@campus.edu', 'Password123!');
  const otherToken = await login('aaliyah.patel@campus.edu', 'Password123!');

  const lost = await createItem(studentToken, 'LOST', 'Silver MacBook Pro');
  const found = await createItem(staffToken, 'FOUND', 'Apple MacBook');

  const matcherModule = await import('../services/matcher.js');
  const score = matcherModule.calculateMatchScore(lost, found);
  assert.equal(score.matchScore, 98);
  assert.ok(score.matchingFactors.length > 0);

  const matchResponse = await requestJson('GET', `/api/items/${lost.id}/matches`);
  assert.equal(matchResponse.status, 200);
  assert.equal(matchResponse.json.data.length, 1);
  assert.ok(matchResponse.json.data[0].matchScore >= 45);
  assert.ok(matchResponse.json.data[0].matchingFactors.includes(
    'Identical Category (Electronics): +30%'
  ));

  const notifications = await db.getNotifications('user-student-01');
  assert.ok(notifications.some((notification) => notification.type === 'MATCH_FOUND'));

  const matchId = matchResponse.json.data[0].id;
  const unauthorized = await requestJson(
    'PUT',
    `/api/matches/${matchId}/status`,
    otherToken,
    { status: 'CONFIRMED' }
  );
  assert.equal(unauthorized.status, 403);

  const authorized = await requestJson(
    'PUT',
    `/api/matches/${matchId}/status`,
    studentToken,
    { status: 'CONFIRMED' }
  );
  assert.equal(authorized.status, 200);
  assert.equal(authorized.json.data.status, 'CONFIRMED');
});

test('validates uploaded image MIME types and size', async () => {
  const token = await login('student@campus.edu', 'Password123!');
  const png = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  ]);

  const valid = await requestJson('POST', '/api/upload', token, {
    image: `data:image/png;base64,${png.toString('base64')}`,
    filename: 'test.png',
  });
  assert.equal(valid.status, 200);
  assert.equal(valid.json.data.mimeType, 'image/png');

  const uploadedPath = path.join(process.cwd(), 'public', 'uploads', valid.json.data.filename);
  fs.unlinkSync(uploadedPath);

  const svg = Buffer.from('<svg onload="alert(1)"></svg>').toString('base64');
  const invalid = await requestJson('POST', '/api/upload', token, {
    image: `data:image/svg+xml;base64,${svg}`,
  });
  assert.equal(invalid.status, 500);

  const mismatch = await requestJson('POST', '/api/upload', token, {
    image: `data:image/jpeg;base64,${png.toString('base64')}`,
  });
  assert.equal(mismatch.status, 500);

  const oversized = await requestJson('POST', '/api/upload', token, {
    image: `data:image/png;base64,${Buffer.alloc(5 * 1024 * 1024 + 1).toString('base64')}`,
  });
  assert.equal(oversized.status, 500);
});

test('submits, reviews, approves, rejects, and completes claims', async () => {
  const studentToken = await login('student@campus.edu', 'Password123!');
  const staffToken = await login('staff@campus.edu', 'Password123!');
  const adminToken = await login('admin@campus.edu', 'Admin123!');

  const approvedItem = await createItem(staffToken, 'FOUND', 'Approved Laptop');
  const claimResponse = await requestJson('POST', '/api/claims', studentToken, {
    itemId: approvedItem.id,
    verificationDetails: {
      uniqueIdentifyingDetail: 'Scratch on the left hinge',
      additionalDescription: 'Silver laptop with a blue sticker',
    },
  });
  assert.equal(claimResponse.status, 201);
  const claimId = claimResponse.json.data.id;

  const unauthorized = await requestJson(
    'PUT',
    `/api/claims/${claimId}/status`,
    studentToken,
    { status: 'Approved' }
  );
  assert.equal(unauthorized.status, 403);

  const underReview = await requestJson(
    'PUT',
    `/api/claims/${claimId}/status`,
    adminToken,
    { status: 'Under Review' }
  );
  assert.equal(underReview.status, 200);

  const approved = await requestJson(
    'PUT',
    `/api/claims/${claimId}/status`,
    adminToken,
    { status: 'Approved' }
  );
  assert.equal(approved.status, 200);
  assert.equal((await db.getItemById(approvedItem.id))?.status, 'VERIFIED');

  const completed = await requestJson(
    'PUT',
    `/api/claims/${claimId}/status`,
    adminToken,
    { status: 'Completed' }
  );
  assert.equal(completed.status, 200);
  assert.equal((await db.getItemById(approvedItem.id))?.status, 'RETURNED');

  const rejectedItem = await createItem(staffToken, 'FOUND', 'Rejected Laptop');
  const rejectedClaimResponse = await requestJson('POST', '/api/claims', studentToken, {
    itemId: rejectedItem.id,
    verificationDetails: {
      uniqueIdentifyingDetail: 'No matching detail',
      additionalDescription: 'No matching description',
    },
  });
  assert.equal(rejectedClaimResponse.status, 201);

  const rejected = await requestJson(
    'PUT',
    `/api/claims/${rejectedClaimResponse.json.data.id}/status`,
    adminToken,
    { status: 'Rejected', adminRemarks: 'Details did not match' }
  );
  assert.equal(rejected.status, 200);
  assert.equal((await db.getItemById(rejectedItem.id))?.status, 'FOUND');
});

test('enforces administration roles and moderation workflows', async () => {
  const studentToken = await login('student@campus.edu', 'Password123!');
  const staffToken = await login('staff@campus.edu', 'Password123!');
  const adminToken = await login('admin@campus.edu', 'Admin123!');

  const deniedUsers = await requestJson('GET', '/api/admin/users', studentToken);
  assert.equal(deniedUsers.status, 403);

  const unauthenticatedUsers = await requestJson('GET', '/api/admin/users');
  assert.equal(unauthenticatedUsers.status, 401);

  const roleUpdate = await requestJson(
    'PUT',
    '/api/admin/users/user-student-01/role',
    adminToken,
    { role: 'STAFF' }
  );
  assert.equal(roleUpdate.status, 200);
  assert.equal(roleUpdate.json.data.role, 'STAFF');

  const item = await createItem(staffToken, 'FOUND', 'Moderated Laptop');
  const report = await requestJson('POST', `/api/items/${item.id}/report`, studentToken, {
    reason: 'Duplicate listing',
  });
  assert.equal(report.status, 201);

  const reports = await requestJson('GET', '/api/admin/reports', adminToken);
  assert.equal(reports.status, 200);
  assert.equal(reports.json.data.length, 1);

  const reportUpdate = await requestJson(
    'PUT',
    `/api/admin/reports/${reports.json.data[0].id}`,
    adminToken,
    { status: 'RESOLVED' }
  );
  assert.equal(reportUpdate.status, 200);
  assert.equal(reportUpdate.json.data.status, 'RESOLVED');

  const adminStats = await requestJson('GET', '/api/admin/stats', adminToken);
  assert.equal(adminStats.status, 200);
  assert.equal(adminStats.json.data.totalUsers, 4);

  const publicStats = await requestJson('GET', '/api/stats');
  assert.equal(publicStats.status, 200);
  assert.equal(publicStats.json.data.totalFound, 1);
  assert.equal(publicStats.json.data.totalUsers, undefined);

  const deleted = await requestJson(
    'DELETE',
    `/api/admin/items/${item.id}`,
    adminToken
  );
  assert.equal(deleted.status, 200);
  assert.equal(await db.getItemById(item.id), undefined);
});
