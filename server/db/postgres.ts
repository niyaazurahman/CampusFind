import { Pool } from 'pg';
import {
  StoredUser,
  initialUsers,
  initialItems,
  initialMatches,
  initialClaims,
  initialNotifications,
  initialReports,
} from './seedData.js';
import { Item, Claim, Match, Notification, ContentReport } from '../../src/types.js';
import type { IDatabase } from './index.js';

export class PostgresDatabaseService implements IDatabase {
  private pool: Pool;
  private initialized: Promise<void> | null = null;

  constructor(connectionString: string) {
    const isLocal =
      connectionString.includes('localhost') ||
      connectionString.includes('127.0.0.1') ||
      connectionString.includes('sslmode=disable');

    this.pool = new Pool({
      connectionString,
      max: 5,
      ...(isLocal ? {} : { ssl: { rejectUnauthorized: false } }),
    });
  }

  private async ensureInitialized(): Promise<void> {
    if (!this.initialized) {
      this.initialized = this.initSchemaAndSeed().catch((err) => {
        this.initialized = null;
        throw err;
      });
    }
    return this.initialized;
  }

  private async initSchemaAndSeed(): Promise<void> {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS cf_users (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        data JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS cf_items (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        data JSONB NOT NULL,
        seq BIGSERIAL NOT NULL
      );
      CREATE TABLE IF NOT EXISTS cf_claims (
        id TEXT PRIMARY KEY,
        item_id TEXT NOT NULL,
        claimant_id TEXT NOT NULL,
        data JSONB NOT NULL,
        seq BIGSERIAL NOT NULL
      );
      CREATE TABLE IF NOT EXISTS cf_matches (
        id TEXT PRIMARY KEY,
        lost_item_id TEXT NOT NULL,
        found_item_id TEXT NOT NULL,
        data JSONB NOT NULL,
        seq BIGSERIAL NOT NULL
      );
      CREATE TABLE IF NOT EXISTS cf_notifications (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        data JSONB NOT NULL,
        seq BIGSERIAL NOT NULL
      );
      CREATE TABLE IF NOT EXISTS cf_reports (
        id TEXT PRIMARY KEY,
        data JSONB NOT NULL,
        seq BIGSERIAL NOT NULL
      );
    `);

    const { rows } = await this.pool.query<{ count: string }>(
      'SELECT COUNT(*)::text AS count FROM cf_users'
    );
    if (Number(rows[0]?.count ?? 0) === 0) {
      await this.seedAll();
    }
  }

  private async seedAll(): Promise<void> {
    for (const user of initialUsers) {
      await this.pool.query(
        'INSERT INTO cf_users (id, email, data) VALUES ($1, $2, $3::jsonb) ON CONFLICT (id) DO NOTHING',
        [user.id, user.email.toLowerCase(), JSON.stringify(user)]
      );
    }
    for (const item of [...initialItems].reverse()) {
      await this.pool.query(
        'INSERT INTO cf_items (id, user_id, data) VALUES ($1, $2, $3::jsonb) ON CONFLICT (id) DO NOTHING',
        [item.id, item.userId, JSON.stringify(item)]
      );
    }
    for (const claim of [...initialClaims].reverse()) {
      await this.pool.query(
        'INSERT INTO cf_claims (id, item_id, claimant_id, data) VALUES ($1, $2, $3, $4::jsonb) ON CONFLICT (id) DO NOTHING',
        [claim.id, claim.itemId, claim.claimantId, JSON.stringify(claim)]
      );
    }
    for (const match of [...initialMatches].reverse()) {
      await this.pool.query(
        'INSERT INTO cf_matches (id, lost_item_id, found_item_id, data) VALUES ($1, $2, $3, $4::jsonb) ON CONFLICT (id) DO NOTHING',
        [match.id, match.lostItemId, match.foundItemId, JSON.stringify(match)]
      );
    }
    for (const notif of [...initialNotifications].reverse()) {
      await this.pool.query(
        'INSERT INTO cf_notifications (id, user_id, data) VALUES ($1, $2, $3::jsonb) ON CONFLICT (id) DO NOTHING',
        [notif.id, notif.userId, JSON.stringify(notif)]
      );
    }
    for (const report of [...initialReports].reverse()) {
      await this.pool.query(
        'INSERT INTO cf_reports (id, data) VALUES ($1, $2::jsonb) ON CONFLICT (id) DO NOTHING',
        [report.id, JSON.stringify(report)]
      );
    }
  }

  private normalizeUser(user: StoredUser): StoredUser {
    if (user.emailVerified === undefined) {
      return { ...user, emailVerified: true };
    }
    return user;
  }

  // Users
  public async getUsers(): Promise<StoredUser[]> {
    await this.ensureInitialized();
    const { rows } = await this.pool.query<{ data: StoredUser }>(
      'SELECT data FROM cf_users ORDER BY created_at ASC'
    );
    return rows.map((r) => this.normalizeUser(r.data));
  }

  public async getUserById(id: string): Promise<StoredUser | undefined> {
    await this.ensureInitialized();
    const { rows } = await this.pool.query<{ data: StoredUser }>(
      'SELECT data FROM cf_users WHERE id = $1 LIMIT 1',
      [id]
    );
    return rows[0] ? this.normalizeUser(rows[0].data) : undefined;
  }

  public async getUserByEmail(email: string): Promise<StoredUser | undefined> {
    await this.ensureInitialized();
    const { rows } = await this.pool.query<{ data: StoredUser }>(
      'SELECT data FROM cf_users WHERE LOWER(email) = LOWER($1) LIMIT 1',
      [email]
    );
    return rows[0] ? this.normalizeUser(rows[0].data) : undefined;
  }

  public async getUserByVerificationToken(token: string): Promise<StoredUser | undefined> {
    if (!token) return undefined;
    await this.ensureInitialized();
    const { rows } = await this.pool.query<{ data: StoredUser }>(
      "SELECT data FROM cf_users WHERE data->>'verificationToken' = $1 LIMIT 1",
      [token]
    );
    return rows[0] ? this.normalizeUser(rows[0].data) : undefined;
  }

  public async verifyUserEmail(userId: string): Promise<StoredUser | undefined> {
    const user = await this.getUserById(userId);
    if (!user) return undefined;
    const updated: StoredUser = {
      ...user,
      emailVerified: true,
      verificationToken: undefined,
      verificationTokenExpires: undefined,
      updatedAt: new Date().toISOString(),
    };
    await this.pool.query('UPDATE cf_users SET data = $2::jsonb WHERE id = $1', [
      userId,
      JSON.stringify(updated),
    ]);
    return updated;
  }

  public async addUser(user: StoredUser): Promise<void> {
    await this.ensureInitialized();
    await this.pool.query(
      'INSERT INTO cf_users (id, email, data) VALUES ($1, $2, $3::jsonb)',
      [user.id, user.email.toLowerCase(), JSON.stringify(user)]
    );
  }

  public async updateUser(id: string, updates: Partial<StoredUser>): Promise<StoredUser | undefined> {
    const user = await this.getUserById(id);
    if (!user) return undefined;
    const updated: StoredUser = { ...user, ...updates };
    await this.pool.query(
      'UPDATE cf_users SET email = $2, data = $3::jsonb WHERE id = $1',
      [id, updated.email.toLowerCase(), JSON.stringify(updated)]
    );
    return updated;
  }

  // Items
  public async getItems(): Promise<Item[]> {
    await this.ensureInitialized();
    const { rows } = await this.pool.query<{ data: Item }>(
      'SELECT data FROM cf_items ORDER BY seq DESC'
    );
    return rows.map((r) => r.data);
  }

  public async getItemById(id: string): Promise<Item | undefined> {
    await this.ensureInitialized();
    const { rows } = await this.pool.query<{ data: Item }>(
      'SELECT data FROM cf_items WHERE id = $1 LIMIT 1',
      [id]
    );
    return rows[0]?.data;
  }

  public async addItem(item: Item): Promise<void> {
    await this.ensureInitialized();
    await this.pool.query(
      'INSERT INTO cf_items (id, user_id, data) VALUES ($1, $2, $3::jsonb)',
      [item.id, item.userId, JSON.stringify(item)]
    );
  }

  public async updateItem(id: string, updates: Partial<Item>): Promise<Item | undefined> {
    const item = await this.getItemById(id);
    if (!item) return undefined;
    const updated: Item = { ...item, ...updates, updatedAt: new Date().toISOString() };
    await this.pool.query('UPDATE cf_items SET data = $2::jsonb WHERE id = $1', [
      id,
      JSON.stringify(updated),
    ]);
    return updated;
  }

  public async deleteItem(id: string): Promise<boolean> {
    await this.ensureInitialized();
    const res = await this.pool.query('DELETE FROM cf_items WHERE id = $1', [id]);
    return (res.rowCount ?? 0) > 0;
  }

  // Claims
  public async getClaims(): Promise<Claim[]> {
    await this.ensureInitialized();
    const { rows } = await this.pool.query<{ data: Claim }>(
      'SELECT data FROM cf_claims ORDER BY seq DESC'
    );
    return rows.map((r) => r.data);
  }

  public async getClaimById(id: string): Promise<Claim | undefined> {
    await this.ensureInitialized();
    const { rows } = await this.pool.query<{ data: Claim }>(
      'SELECT data FROM cf_claims WHERE id = $1 LIMIT 1',
      [id]
    );
    return rows[0]?.data;
  }

  public async getClaimsByItemId(itemId: string): Promise<Claim[]> {
    await this.ensureInitialized();
    const { rows } = await this.pool.query<{ data: Claim }>(
      'SELECT data FROM cf_claims WHERE item_id = $1 ORDER BY seq DESC',
      [itemId]
    );
    return rows.map((r) => r.data);
  }

  public async getClaimsByClaimantId(claimantId: string): Promise<Claim[]> {
    await this.ensureInitialized();
    const { rows } = await this.pool.query<{ data: Claim }>(
      'SELECT data FROM cf_claims WHERE claimant_id = $1 ORDER BY seq DESC',
      [claimantId]
    );
    return rows.map((r) => r.data);
  }

  public async addClaim(claim: Claim): Promise<void> {
    await this.ensureInitialized();
    await this.pool.query(
      'INSERT INTO cf_claims (id, item_id, claimant_id, data) VALUES ($1, $2, $3, $4::jsonb)',
      [claim.id, claim.itemId, claim.claimantId, JSON.stringify(claim)]
    );
  }

  public async updateClaim(id: string, updates: Partial<Claim>): Promise<Claim | undefined> {
    const claim = await this.getClaimById(id);
    if (!claim) return undefined;
    const updated: Claim = { ...claim, ...updates, updatedAt: new Date().toISOString() };
    await this.pool.query('UPDATE cf_claims SET data = $2::jsonb WHERE id = $1', [
      id,
      JSON.stringify(updated),
    ]);
    return updated;
  }

  // Matches
  public async getMatches(): Promise<Match[]> {
    await this.ensureInitialized();
    const { rows } = await this.pool.query<{ data: Match }>(
      'SELECT data FROM cf_matches ORDER BY seq DESC'
    );
    return rows.map((r) => r.data);
  }

  public async getMatchesForItem(itemId: string): Promise<Match[]> {
    await this.ensureInitialized();
    const { rows } = await this.pool.query<{ data: Match }>(
      'SELECT data FROM cf_matches WHERE lost_item_id = $1 OR found_item_id = $1 ORDER BY seq DESC',
      [itemId]
    );
    return rows.map((r) => r.data);
  }

  public async addMatch(match: Match): Promise<void> {
    await this.ensureInitialized();
    const { rows } = await this.pool.query<{ id: string }>(
      `SELECT id FROM cf_matches
       WHERE (lost_item_id = $1 AND found_item_id = $2)
          OR (lost_item_id = $2 AND found_item_id = $1)
       LIMIT 1`,
      [match.lostItemId, match.foundItemId]
    );
    if (rows.length === 0) {
      await this.pool.query(
        'INSERT INTO cf_matches (id, lost_item_id, found_item_id, data) VALUES ($1, $2, $3, $4::jsonb)',
        [match.id, match.lostItemId, match.foundItemId, JSON.stringify(match)]
      );
    }
  }

  public async updateMatchStatus(
    matchId: string,
    status: Match['status']
  ): Promise<Match | undefined> {
    await this.ensureInitialized();
    const { rows } = await this.pool.query<{ data: Match }>(
      'SELECT data FROM cf_matches WHERE id = $1 LIMIT 1',
      [matchId]
    );
    if (!rows[0]) return undefined;
    const updated: Match = { ...rows[0].data, status };
    await this.pool.query('UPDATE cf_matches SET data = $2::jsonb WHERE id = $1', [
      matchId,
      JSON.stringify(updated),
    ]);
    return updated;
  }

  // Notifications
  public async getNotifications(userId: string): Promise<Notification[]> {
    await this.ensureInitialized();
    const { rows } = await this.pool.query<{ data: Notification }>(
      'SELECT data FROM cf_notifications WHERE user_id = $1 ORDER BY seq DESC',
      [userId]
    );
    return rows.map((r) => r.data);
  }

  public async addNotification(notification: Notification): Promise<void> {
    await this.ensureInitialized();
    await this.pool.query(
      'INSERT INTO cf_notifications (id, user_id, data) VALUES ($1, $2, $3::jsonb)',
      [notification.id, notification.userId, JSON.stringify(notification)]
    );
  }

  public async markNotificationRead(id: string, userId: string): Promise<boolean> {
    await this.ensureInitialized();
    const { rows } = await this.pool.query<{ data: Notification }>(
      'SELECT data FROM cf_notifications WHERE id = $1 AND user_id = $2 LIMIT 1',
      [id, userId]
    );
    if (!rows[0]) return false;
    const updated: Notification = { ...rows[0].data, read: true };
    await this.pool.query('UPDATE cf_notifications SET data = $2::jsonb WHERE id = $1', [
      id,
      JSON.stringify(updated),
    ]);
    return true;
  }

  public async markAllNotificationsRead(userId: string): Promise<void> {
    await this.ensureInitialized();
    await this.pool.query(
      `UPDATE cf_notifications
       SET data = jsonb_set(data, '{read}', 'true'::jsonb)
       WHERE user_id = $1`,
      [userId]
    );
  }

  // Reports
  public async getReports(): Promise<ContentReport[]> {
    await this.ensureInitialized();
    const { rows } = await this.pool.query<{ data: ContentReport }>(
      'SELECT data FROM cf_reports ORDER BY seq DESC'
    );
    return rows.map((r) => r.data);
  }

  public async addReport(report: ContentReport): Promise<void> {
    await this.ensureInitialized();
    await this.pool.query('INSERT INTO cf_reports (id, data) VALUES ($1, $2::jsonb)', [
      report.id,
      JSON.stringify(report),
    ]);
  }

  public async updateReport(
    id: string,
    updates: Partial<ContentReport>
  ): Promise<ContentReport | undefined> {
    await this.ensureInitialized();
    const { rows } = await this.pool.query<{ data: ContentReport }>(
      'SELECT data FROM cf_reports WHERE id = $1 LIMIT 1',
      [id]
    );
    if (!rows[0]) return undefined;
    const updated: ContentReport = { ...rows[0].data, ...updates };
    await this.pool.query('UPDATE cf_reports SET data = $2::jsonb WHERE id = $1', [
      id,
      JSON.stringify(updated),
    ]);
    return updated;
  }

  public async resetToSeed(): Promise<void> {
    await this.ensureInitialized();
    await this.pool.query(
      'TRUNCATE cf_users, cf_items, cf_claims, cf_matches, cf_notifications, cf_reports RESTART IDENTITY'
    );
    await this.seedAll();
  }

  public async clearAllReports(): Promise<void> {
    await this.ensureInitialized();
    await this.pool.query(
      'TRUNCATE cf_items, cf_claims, cf_matches, cf_notifications, cf_reports RESTART IDENTITY'
    );
  }
}
