import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AIGeneratedDesign,
  AIRecommendationResult,
  AuditLog,
  Booking,
  Category,
  ChatMessage,
  ContactMessage,
  Design,
  Designer,
  NotificationItem,
  Payment,
  Project,
  Quotation,
  Review,
  User,
  UserRole,
  WebsiteSettings,
} from '../src/types/roomify';
import {
  SEED_AUDIT_LOGS,
  SEED_BOOKINGS,
  SEED_CATEGORIES,
  SEED_CONTACT_MESSAGES,
  SEED_DESIGNERS,
  SEED_DESIGNS,
  SEED_MESSAGES,
  SEED_NOTIFICATIONS,
  SEED_PAYMENTS,
  SEED_PROJECTS,
  SEED_QUOTATIONS,
  SEED_REVIEWS,
  SEED_SETTINGS,
} from './seed';

export interface StoredUser extends User {
  passwordHash: string;
  passwordSalt: string;
}

export interface PasswordResetRecord {
  token: string;
  email: string;
  expiresAt: number;
}

export interface RoomifyDatabase {
  users: StoredUser[];
  categories: Category[];
  designs: Design[];
  designers: Designer[];
  favorites: Record<string, string[]>;
  bookings: Booking[];
  quotations: Quotation[];
  projects: Project[];
  payments: Payment[];
  messages: ChatMessage[];
  notifications: NotificationItem[];
  reviews: Review[];
  aiRecommendations: AIRecommendationResult[];
  aiGeneratedDesigns: AIGeneratedDesign[];
  contactMessages: ContactMessage[];
  newsletterSubscribers: string[];
  passwordResets: PasswordResetRecord[];
  settings: WebsiteSettings;
  auditLogs: AuditLog[];
}

const STORAGE_DIR = path.resolve(process.cwd(), 'storage');
const DB_FILE = path.join(STORAGE_DIR, 'roomify_db.json');

const SESSION_SIGNING_KEY =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

export function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { hash: derived, salt: actualSalt };
}

export function verifyPassword(password: string, expectedHash: string, salt: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derived, expectedBuf);
}

export function createAuthToken(user: User): string {
  const payload = {
    sub: user.id,
    role: user.role,
    email: user.email,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyAuthToken(token: string): { sub: string; role: UserRole; email: string } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      sub: string;
      role: UserRole;
      email: string;
      exp: number;
    };
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return { sub: parsed.sub, role: parsed.role, email: parsed.email };
  } catch {
    return null;
  }
}

function buildInitialUsers(): StoredUser[] {
  const demoPass = 'RoomifyDemo#2026';
  const makeUser = (
    id: string,
    name: string,
    email: string,
    phone: string,
    city: string,
    role: UserRole,
    initials: string
  ): StoredUser => {
    const { hash, salt } = hashPassword(demoPass);
    return {
      id,
      name,
      email,
      phone,
      city,
      role,
      avatarInitials: initials,
      createdAt: '2026-11-01T08:00:00.000Z',
      passwordHash: hash,
      passwordSalt: salt,
    };
  };

  return [
    makeUser(
      'usr-customer-1',
      'Ayesha Siddique',
      'ayesha.customer@roomify.pk',
      '03001234567',
      'Sahiwal',
      'customer',
      'AS'
    ),
    makeUser(
      'usr-designer-1',
      'Hamza Tariq',
      'hamza.designer@roomify.pk',
      '03181824291',
      'Sahiwal',
      'designer',
      'HT'
    ),
    makeUser(
      'usr-designer-2',
      'Zainab Fatima',
      'zainab.designer@roomify.pk',
      '03017778899',
      'Sahiwal',
      'designer',
      'ZF'
    ),
    makeUser(
      'usr-admin-1',
      'Roomify Administrator',
      'admin@roomify.pk',
      '03181824291',
      'Sahiwal',
      'admin',
      'RA'
    ),
  ];
}

function createSeedDatabase(): RoomifyDatabase {
  return {
    users: buildInitialUsers(),
    categories: SEED_CATEGORIES,
    designs: SEED_DESIGNS,
    designers: SEED_DESIGNERS,
    favorites: {
      'usr-customer-1': ['des-01', 'des-05', 'des-09'],
    },
    bookings: SEED_BOOKINGS,
    quotations: SEED_QUOTATIONS,
    projects: SEED_PROJECTS,
    payments: SEED_PAYMENTS,
    messages: SEED_MESSAGES,
    notifications: SEED_NOTIFICATIONS,
    reviews: SEED_REVIEWS,
    aiRecommendations: [],
    aiGeneratedDesigns: [],
    contactMessages: SEED_CONTACT_MESSAGES,
    newsletterSubscribers: ['ayesha.customer@roomify.pk'],
    passwordResets: [],
    settings: SEED_SETTINGS,
    auditLogs: SEED_AUDIT_LOGS,
  };
}

let cachedDb: RoomifyDatabase | null = null;

export function getDb(): RoomifyDatabase {
  if (cachedDb) return cachedDb;
  if (!fs.existsSync(STORAGE_DIR)) {
    fs.mkdirSync(STORAGE_DIR, { recursive: true });
  }
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(raw) as RoomifyDatabase;
      if (parsed && Array.isArray(parsed.designs) && Array.isArray(parsed.users)) {
        if (!Array.isArray(parsed.aiGeneratedDesigns)) {
          parsed.aiGeneratedDesigns = [];
        }
        cachedDb = parsed;
        return cachedDb;
      }
    } catch {
      // Fallback to clean seed if file corrupted
    }
  }
  cachedDb = createSeedDatabase();
  saveDb(cachedDb);
  return cachedDb;
}

export function saveDb(db: RoomifyDatabase): void {
  cachedDb = db;
  if (!fs.existsSync(STORAGE_DIR)) {
    fs.mkdirSync(STORAGE_DIR, { recursive: true });
  }
  const tempFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tempFile, DB_FILE);
}

export function sanitizeUser(user: StoredUser): User {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    city: user.city,
    role: user.role,
    avatarInitials: user.avatarInitials,
    createdAt: user.createdAt,
  };
}

export function addAuditLog(actorEmail: string, action: string, target: string): void {
  const db = getDb();
  db.auditLogs.unshift({
    id: `aud-${crypto.randomUUID().slice(0, 8)}`,
    actorEmail,
    action,
    target,
    createdAt: new Date().toISOString(),
  });
  if (db.auditLogs.length > 200) {
    db.auditLogs = db.auditLogs.slice(0, 200);
  }
  saveDb(db);
}
