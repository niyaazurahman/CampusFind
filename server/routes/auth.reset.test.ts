import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import type { AddressInfo } from 'node:net';
import authRouter from './auth.js';
import { db } from '../db/index.js';

interface PasswordResetResponse {
  success: boolean;
  message?: string;
  error?: string;
  data?: {
    demoResetToken?: string;
  };
}

test('password reset tokens are hashed, expiring, and single-use', async (t) => {
  const originalUser = await db.getUserByEmail('student@campus.edu');
  assert.ok(originalUser, 'seed student account should exist');
  const originalSnapshot = { ...originalUser };

  const previousEnv = {
    NODE_ENV: process.env.NODE_ENV,
    SMTP_HOST: process.env.SMTP_HOST,
    SMTP_USER: process.env.SMTP_USER,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
  };

  process.env.NODE_ENV = 'test';
  delete process.env.SMTP_HOST;
  delete process.env.SMTP_USER;
  delete process.env.RESEND_API_KEY;

  const app = express();
  app.use(express.json());
  app.use('/api/auth', authRouter);

  const server = app.listen(0);
  await new Promise<void>((resolve) => server.once('listening', resolve));

  t.after(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });

    await db.updateUser(originalUser.id, {
      ...originalSnapshot,
      resetTokenHash: undefined,
      resetTokenExpires: undefined,
    });

    if (previousEnv.NODE_ENV === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousEnv.NODE_ENV;
    if (previousEnv.SMTP_HOST === undefined) delete process.env.SMTP_HOST;
    else process.env.SMTP_HOST = previousEnv.SMTP_HOST;
    if (previousEnv.SMTP_USER === undefined) delete process.env.SMTP_USER;
    else process.env.SMTP_USER = previousEnv.SMTP_USER;
    if (previousEnv.RESEND_API_KEY === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = previousEnv.RESEND_API_KEY;
  });

  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const baseUrl = `http://127.0.0.1:${(address as AddressInfo).port}`;

  const forgotResponse = await fetch(`${baseUrl}/api/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: originalUser.email }),
  });
  const forgot = (await forgotResponse.json()) as PasswordResetResponse;

  assert.equal(forgotResponse.status, 200);
  assert.equal(forgot.success, true);
  assert.ok(forgot.data?.demoResetToken);
  assert.match(forgot.data.demoResetToken, /^[a-f0-9]{64}$/);

  const storedUser = await db.getUserByEmail(originalUser.email);
  assert.ok(storedUser?.resetTokenHash);
  assert.ok(storedUser.resetTokenExpires);
  assert.notEqual(storedUser.resetTokenHash, forgot.data.demoResetToken);

  await db.updateUser(originalUser.id, {
    resetTokenExpires: new Date(Date.now() - 1000).toISOString(),
  });

  const expiredResponse = await fetch(`${baseUrl}/api/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: originalUser.email,
      token: forgot.data.demoResetToken,
      newPassword: 'Password123!',
    }),
  });
  assert.equal(expiredResponse.status, 400);

  const freshForgotResponse = await fetch(`${baseUrl}/api/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: originalUser.email }),
  });
  const freshForgot = (await freshForgotResponse.json()) as PasswordResetResponse;
  assert.ok(freshForgot.data?.demoResetToken);
  assert.notEqual(freshForgot.data.demoResetToken, forgot.data.demoResetToken);

  const resetResponse = await fetch(`${baseUrl}/api/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: originalUser.email,
      token: freshForgot.data.demoResetToken,
      newPassword: 'Password123!',
    }),
  });
  assert.equal(resetResponse.status, 200);

  const reuseResponse = await fetch(`${baseUrl}/api/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: originalUser.email,
      token: freshForgot.data.demoResetToken,
      newPassword: 'Another123!',
    }),
  });
  assert.equal(reuseResponse.status, 400);

  const unknownResponse = await fetch(`${baseUrl}/api/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'unknown@example.com' }),
  });
  const unknown = (await unknownResponse.json()) as PasswordResetResponse;
  assert.equal(unknownResponse.status, 200);
  assert.equal(unknown.message, forgot.message);
  assert.equal(unknown.data, undefined);
});
