import fs from 'fs';
import path from 'path';
import {
  StoredUser,
  initialUsers,
  initialItems,
  initialMatches,
  initialClaims,
  initialNotifications,
  initialReports,
  hashPassword,
} from './seedData.js';
import { Item, Claim, Match, Notification, ContentReport } from '../../src/types.js';

interface DatabaseSchema {
  users: StoredUser[];
  items: Item[];
  claims: Claim[];
  matches: Match[];
  notifications: Notification[];
  reports: ContentReport[];
}

const DB_FILE = process.env.CAMPUSFIND_DB_FILE
  ? path.resolve(process.env.CAMPUSFIND_DB_FILE)
  : path.join(process.cwd(), 'data', 'campusfind-db.json');

export class DatabaseService {
  private data: DatabaseSchema;
  private isSaving = false;
  private saveQueued = false;
  private readonly dbFile: string;

  constructor(dbFile: string = DB_FILE) {
    this.dbFile = dbFile;
    this.data = this.loadOrInitialize();
  }

  private loadOrInitialize(): DatabaseSchema {
    try {
      const dbDirectory = path.dirname(this.dbFile);
      if (!fs.existsSync(dbDirectory)) {
        fs.mkdirSync(dbDirectory, { recursive: true });
      }

      if (fs.existsSync(this.dbFile)) {
        const fileContent = fs.readFileSync(this.dbFile, 'utf-8');
        const parsed = JSON.parse(fileContent);
        if (
          Array.isArray(parsed.users) &&
          Array.isArray(parsed.items) &&
          Array.isArray(parsed.claims) &&
          Array.isArray(parsed.matches) &&
          Array.isArray(parsed.notifications) &&
          Array.isArray(parsed.reports)
        ) {
          // Normalize existing records
          parsed.users.forEach((u: StoredUser) => {
            if (u.emailVerified === undefined) {
              u.emailVerified = true;
            }
          });
          return parsed;
        }
      }
    } catch (err) {
      console.warn('Could not read existing database file, initializing with seed data:', err);
    }

    const defaultDb: DatabaseSchema = {
      users: structuredClone(initialUsers),
      items: structuredClone(initialItems),
      claims: structuredClone(initialClaims),
      matches: structuredClone(initialMatches),
      notifications: structuredClone(initialNotifications),
      reports: structuredClone(initialReports),
    };

    try {
      fs.writeFileSync(this.dbFile, JSON.stringify(defaultDb, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to write initial database file:', err);
    }

    return defaultDb;
  }

  private persist() {
    if (this.isSaving) {
      this.saveQueued = true;
      return;
    }
    this.isSaving = true;
    try {
      const tempPath = `${this.dbFile}.tmp.${Date.now()}`;
      fs.writeFileSync(tempPath, JSON.stringify(this.data, null, 2), 'utf-8');
      fs.renameSync(tempPath, this.dbFile);
    } catch (err) {
      console.error('Failed to persist database:', err);
    } finally {
      this.isSaving = false;
      if (this.saveQueued) {
        this.saveQueued = false;
        this.persist();
      }
    }
  }

  // User queries
  public getUsers(): StoredUser[] {
    return this.data.users;
  }

  public getUserById(id: string): StoredUser | undefined {
    return this.data.users.find((u) => u.id === id);
  }

  public getUserByEmail(email: string): StoredUser | undefined {
    return this.data.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  }

  public getUserByVerificationToken(token: string): StoredUser | undefined {
    if (!token) return undefined;
    return this.data.users.find((u) => u.verificationToken === token);
  }

  public verifyUserEmail(userId: string): StoredUser | undefined {
    const user = this.getUserById(userId);
    if (!user) return undefined;
    user.emailVerified = true;
    user.verificationToken = undefined;
    user.verificationTokenExpires = undefined;
    user.updatedAt = new Date().toISOString();
    this.persist();
    return user;
  }

  public addUser(user: StoredUser): void {
    this.data.users.push(user);
    this.persist();
  }

  public updateUser(id: string, updates: Partial<StoredUser>): StoredUser | undefined {
    const user = this.getUserById(id);
    if (!user) return undefined;
    Object.assign(user, updates);
    this.persist();
    return user;
  }

  // Items queries
  public getItems(): Item[] {
    return this.data.items;
  }

  public getItemById(id: string): Item | undefined {
    return this.data.items.find((i) => i.id === id);
  }

  public addItem(item: Item): void {
    this.data.items.unshift(item);
    this.persist();
  }

  public updateItem(id: string, updates: Partial<Item>): Item | undefined {
    const item = this.getItemById(id);
    if (!item) return undefined;
    Object.assign(item, updates, { updatedAt: new Date().toISOString() });
    this.persist();
    return item;
  }

  public deleteItem(id: string): boolean {
    const initialLen = this.data.items.length;
    this.data.items = this.data.items.filter((i) => i.id !== id);
    if (this.data.items.length !== initialLen) {
      this.persist();
      return true;
    }
    return false;
  }

  // Claims queries
  public getClaims(): Claim[] {
    return this.data.claims;
  }

  public getClaimById(id: string): Claim | undefined {
    return this.data.claims.find((c) => c.id === id);
  }

  public getClaimsByItemId(itemId: string): Claim[] {
    return this.data.claims.filter((c) => c.itemId === itemId);
  }

  public getClaimsByClaimantId(claimantId: string): Claim[] {
    return this.data.claims.filter((c) => c.claimantId === claimantId);
  }

  public addClaim(claim: Claim): void {
    this.data.claims.unshift(claim);
    this.persist();
  }

  public updateClaim(id: string, updates: Partial<Claim>): Claim | undefined {
    const claim = this.getClaimById(id);
    if (!claim) return undefined;
    Object.assign(claim, updates, { updatedAt: new Date().toISOString() });
    this.persist();
    return claim;
  }

  // Matches queries
  public getMatches(): Match[] {
    return this.data.matches;
  }

  public getMatchesForItem(itemId: string): Match[] {
    return this.data.matches.filter(
      (m) => m.lostItemId === itemId || m.foundItemId === itemId
    );
  }

  public addMatch(match: Match): void {
    const exists = this.data.matches.some(
      (m) =>
        (m.lostItemId === match.lostItemId && m.foundItemId === match.foundItemId) ||
        (m.lostItemId === match.foundItemId && m.foundItemId === match.lostItemId)
    );
    if (!exists) {
      this.data.matches.unshift(match);
      this.persist();
    }
  }

  public updateMatchStatus(matchId: string, status: Match['status']): Match | undefined {
    const match = this.data.matches.find((m) => m.id === matchId);
    if (match) {
      match.status = status;
      this.persist();
    }
    return match;
  }

  // Notifications queries
  public getNotifications(userId: string): Notification[] {
    return this.data.notifications.filter((n) => n.userId === userId);
  }

  public addNotification(notification: Notification): void {
    this.data.notifications.unshift(notification);
    this.persist();
  }

  public markNotificationRead(id: string, userId: string): boolean {
    const notif = this.data.notifications.find((n) => n.id === id && n.userId === userId);
    if (notif) {
      notif.read = true;
      this.persist();
      return true;
    }
    return false;
  }

  public markAllNotificationsRead(userId: string): void {
    this.data.notifications.forEach((n) => {
      if (n.userId === userId) {
        n.read = true;
      }
    });
    this.persist();
  }

  // Reports
  public getReports(): ContentReport[] {
    return this.data.reports;
  }

  public addReport(report: ContentReport): void {
    this.data.reports.unshift(report);
    this.persist();
  }

  public updateReport(id: string, updates: Partial<ContentReport>): ContentReport | undefined {
    const rep = this.data.reports.find((r) => r.id === id);
    if (rep) {
      Object.assign(rep, updates);
      this.persist();
    }
    return rep;
  }

  // Reset database for test/demo
  public resetToSeed(): void {
    this.data = {
      users: structuredClone(initialUsers),
      items: structuredClone(initialItems),
      claims: structuredClone(initialClaims),
      matches: structuredClone(initialMatches),
      notifications: structuredClone(initialNotifications),
      reports: structuredClone(initialReports),
    };
    this.persist();
  }

  // Clear all item reports, claims, matches, notifications, and reports while preserving all existing users
  public clearAllReports(): void {
    this.data.items = [];
    this.data.claims = [];
    this.data.matches = [];
    this.data.notifications = [];
    this.data.reports = [];
    this.persist();
  }
}

export const db = new DatabaseService();
export { hashPassword };
