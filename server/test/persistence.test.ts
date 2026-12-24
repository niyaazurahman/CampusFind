import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { DatabaseService } from '../db/index.js';

let tempDir = '';

before(() => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'campusfind-persistence-'));
});

after(() => {
  fs.rmSync(tempDir, { recursive: true, force: true });
});

test('persists data atomically and restores it after restart', () => {
  const dbFile = path.join(tempDir, 'atomic-db.json');
  const db = new DatabaseService(dbFile);
  const item = {
    id: 'item-persistence-test',
    type: 'LOST' as const,
    title: 'Persistence Test Item',
    category: 'Other' as const,
    description: 'Test item',
    color: 'Blue',
    brand: 'Test',
    location: 'Library',
    date: '2026-12-24',
    status: 'Searching' as const,
    userId: 'user-student-01',
    contactPreference: 'CAMPUS_EMAIL' as const,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  db.addItem(item);
  const parsed = JSON.parse(fs.readFileSync(dbFile, 'utf-8'));
  assert.equal(parsed.items[0].id, item.id);
  assert.deepEqual(
    fs.readdirSync(tempDir).filter((name) => name.includes('.tmp.')),
    []
  );

  const restarted = new DatabaseService(dbFile);
  assert.equal(restarted.getItemById(item.id)?.title, item.title);
});

test('recovers from corrupted or incomplete JSON data', () => {
  const corruptedFile = path.join(tempDir, 'corrupted-db.json');
  fs.writeFileSync(corruptedFile, '{broken json', 'utf-8');

  const corrupted = new DatabaseService(corruptedFile);
  assert.ok(corrupted.getUsers().length > 0);
  assert.deepEqual(JSON.parse(fs.readFileSync(corruptedFile, 'utf-8')).items, []);

  const incompleteFile = path.join(tempDir, 'incomplete-db.json');
  fs.writeFileSync(
    incompleteFile,
    JSON.stringify({ users: [], items: [] }),
    'utf-8'
  );

  const incomplete = new DatabaseService(incompleteFile);
  assert.ok(incomplete.getUsers().length > 0);
  assert.ok(Array.isArray(incomplete.getClaims()));
});
