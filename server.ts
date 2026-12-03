import crypto from 'node:crypto';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import {
  addAuditLog,
  createAuthToken,
  getDb,
  hashPassword,
  sanitizeUser,
  saveDb,
  verifyAuthToken,
  verifyPassword,
} from './server/store';
import {
  AiProviderError,
  analyzeUploadedRoomWithPollinations,
  checkAiRateLimit,
  deleteProtectedAiImages,
  generatePollinationsRoomRedesign,
  generateRoomifyAIRecommendation,
  readProtectedAiImage,
  saveProtectedAiImage,
  validateRoomImageDataUrl,
} from './server/ai';
import {
  calculateQuotationTotal,
  filterAndSortDesigns,
  getMilestoneProgress,
  paginateItems,
  type RedesignVariationTier,
} from './src/utils/roomify';
import type {
  AIGeneratedDesign,
  Booking,
  Design,
  Designer,
  InteriorStyle,
  Payment,
  PaymentMethod,
  Project,
  ProjectStage,
  QuotationCostBreakdown,
  RoomSize,
  UserRole,
} from './src/types/roomify';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const loginAttempts = new Map<string, { count: number; lockedUntil: number }>();

interface AuthedRequest extends Request {
  authUser?: { sub: string; role: UserRole; email: string };
}

const SESSION_COOKIE_NAME = 'roomify_session';

function getCookieValue(req: Request, name: string): string | null {
  const raw = req.headers.cookie;
  if (!raw) return null;
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}

function setSessionCookie(res: Response, token: string): void {
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    partitioned: true,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    partitioned: true,
    path: '/',
  });
}

function passesCookieCsrfCheck(req: Request): boolean {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return true;
  }
  if (req.headers['x-requested-with'] === 'XMLHttpRequest') {
    return true;
  }
  const originHeader = req.headers.origin;
  const hostHeader = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  if (originHeader && hostHeader) {
    try {
      const originHost = new URL(originHeader).host;
      if (originHost === hostHeader) return true;
    } catch {
      return false;
    }
  }
  return false;
}

function parseAuth(req: AuthedRequest): { sub: string; role: UserRole; email: string } | null {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    const token = header.slice('Bearer '.length).trim();
    const verified = verifyAuthToken(token);
    if (verified) return verified;
  }
  const cookieToken = getCookieValue(req, SESSION_COOKIE_NAME);
  if (!cookieToken) return null;
  if (!passesCookieCsrfCheck(req)) return null;
  return verifyAuthToken(cookieToken);
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const user = parseAuth(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  req.authUser = user;
  next();
}

function requireRole(...roles: UserRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    const user = parseAuth(req);
    if (!user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!roles.includes(user.role)) {
      res.status(403).json({ error: 'You do not have permission to access this resource.' });
      return;
    }
    req.authUser = user;
    next();
  };
}

function pushNotification(
  userId: string,
  title: string,
  message: string,
  type: 'booking' | 'quotation' | 'payment' | 'project' | 'message'
): void {
  const db = getDb();
  db.notifications.unshift({
    id: `not-${crypto.randomUUID().slice(0, 8)}`,
    userId,
    title,
    message,
    type,
    read: false,
    createdAt: new Date().toISOString(),
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  // Ensure DB is initialized
  getDb();

  // ---------------- AUTH ROUTES ----------------
  app.post('/api/auth/register', (req, res) => {
    const {
      name,
      email,
      password,
      phone,
      city,
      role,
      title,
      experienceYears,
      specializations,
      qualifications,
      consultationFee,
      bio,
    } = req.body ?? {};

    const cleanName = String(name ?? '').trim();
    const cleanEmail = String(email ?? '').trim().toLowerCase();
    const cleanPass = String(password ?? '');
    const cleanPhone = String(phone ?? '').trim();
    const cleanCity = String(city ?? 'Sahiwal').trim();
    const requestedRole: UserRole = role === 'designer' ? 'designer' : 'customer';

    if (!cleanName || cleanName.length < 2) {
      res.status(400).json({ error: 'Full name must be at least 2 characters.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (cleanPass.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    const db = getDb();
    if (db.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const { hash, salt } = hashPassword(cleanPass);
    const initials = cleanName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('');

    const newUserId = `usr-${crypto.randomUUID().slice(0, 8)}`;
    const newUser = {
      id: newUserId,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone || '03000000000',
      city: cleanCity,
      role: requestedRole,
      avatarInitials: initials || 'RM',
      createdAt: new Date().toISOString(),
      passwordHash: hash,
      passwordSalt: salt,
    };
    db.users.push(newUser);

    let designerProfile: Designer | undefined;
    if (requestedRole === 'designer') {
      const specs = Array.isArray(specializations)
        ? specializations.map(String).filter(Boolean)
        : String(specializations || 'Living Room, Modern')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);

      designerProfile = {
        id: `desg-${crypto.randomUUID().slice(0, 8)}`,
        userId: newUserId,
        name: cleanName,
        title: String(title || 'Interior Designer').trim(),
        experienceYears: Math.max(1, Number(experienceYears) || 3),
        specializations: specs.length > 0 ? specs : ['Living Room', 'Modern'],
        qualifications: String(qualifications || 'B.Des Interior Design').trim(),
        location: `${cleanCity}, Punjab`,
        completedProjects: 0,
        rating: 5.0,
        reviewCount: 0,
        consultationFee: Math.min(25000, Math.max(1500, Number(consultationFee) || 4000)),
        available: true,
        approved: false,
        approvalStatus: 'pending',
        isDemoProfile: false,
        bio: String(bio || 'Passionate interior designer serving Sahiwal and surrounding areas.').trim(),
        avatarColor: '#436850',
        initials: initials || 'ID',
        availableDates: ['2026-12-10', '2026-12-14', '2026-12-20'],
        portfolio: [],
        serviceCharges: [
          {
            service: 'Initial Interior Consultation',
            ratePKR: Math.min(25000, Math.max(1500, Number(consultationFee) || 4000)),
          },
        ],
      };
      db.designers.unshift(designerProfile);
    }

    saveDb(db);
    const sanitized = sanitizeUser(newUser);
    const token = createAuthToken(sanitized);
    setSessionCookie(res, token);
    res.status(201).json({
      token,
      user: sanitized,
      designerProfile,
      pendingApproval: requestedRole === 'designer',
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    const key = `${req.ip}:${email}`;
    const tracker = loginAttempts.get(key);
    if (tracker && tracker.lockedUntil > Date.now()) {
      res.status(429).json({ error: 'Too many login attempts. Please wait a minute and retry.' });
      return;
    }

    const db = getDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user || !verifyPassword(password, user.passwordHash, user.passwordSalt)) {
      const nextCount = (tracker?.count ?? 0) + 1;
      loginAttempts.set(key, {
        count: nextCount,
        lockedUntil: nextCount >= 6 ? Date.now() + 60_000 : 0,
      });
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    loginAttempts.delete(key);
    const sanitized = sanitizeUser(user);
    const token = createAuthToken(sanitized);
    setSessionCookie(res, token);
    const designerProfile = db.designers.find((d) => d.userId === user.id);
    const favoriteIds = db.favorites[user.id] ?? [];
    res.json({ token, user: sanitized, designerProfile, favoriteIds });
  });

  app.post('/api/auth/logout', (_req, res) => {
    clearSessionCookie(res);
    res.json({ loggedOut: true });
  });

  app.get('/api/auth/session', (req: AuthedRequest, res) => {
    const auth = parseAuth(req);
    if (!auth) {
      res.json({ authenticated: false, user: null, favoriteIds: [] });
      return;
    }
    const db = getDb();
    const user = db.users.find((u) => u.id === auth.sub);
    if (!user) {
      res.json({ authenticated: false, user: null, favoriteIds: [] });
      return;
    }
    const designerProfile = db.designers.find((d) => d.userId === user.id);
    const favoriteIds = db.favorites[user.id] ?? [];
    res.json({
      authenticated: true,
      user: sanitizeUser(user),
      designerProfile,
      favoriteIds,
    });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.authUser?.sub);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const designerProfile = db.designers.find((d) => d.userId === user.id);
    const favoriteIds = db.favorites[user.id] ?? [];
    res.json({ user: sanitizeUser(user), designerProfile, favoriteIds });
  });

  app.put('/api/auth/profile', requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.authUser?.sub);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const { name, phone, city, currentPassword, newPassword } = req.body ?? {};
    if (name && String(name).trim().length >= 2) user.name = String(name).trim();
    if (phone) user.phone = String(phone).trim();
    if (city) user.city = String(city).trim();

    if (newPassword) {
      if (!currentPassword || !verifyPassword(String(currentPassword), user.passwordHash, user.passwordSalt)) {
        res.status(400).json({ error: 'Current password is incorrect.' });
        return;
      }
      if (String(newPassword).length < 6) {
        res.status(400).json({ error: 'New password must be at least 6 characters.' });
        return;
      }
      const hashed = hashPassword(String(newPassword));
      user.passwordHash = hashed.hash;
      user.passwordSalt = hashed.salt;
    }

    saveDb(db);
    res.json({ user: sanitizeUser(user) });
  });

  app.post('/api/auth/forgot-password', (req, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const db = getDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      res.json({
        message: 'If an account matches that email, a password reset code has been generated.',
      });
      return;
    }
    const token = crypto.randomBytes(4).toString('hex').toUpperCase();
    db.passwordResets = db.passwordResets.filter((r) => r.email !== email);
    db.passwordResets.push({
      token,
      email,
      expiresAt: Date.now() + 15 * 60 * 1000,
    });
    saveDb(db);
    res.json({
      message: 'Reset code generated (expires in 15 minutes).',
      demoResetToken: token,
    });
  });

  app.post('/api/auth/reset-password', (req, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const token = String(req.body?.token ?? '').trim().toUpperCase();
    const newPassword = String(req.body?.newPassword ?? '');
    if (newPassword.length < 6) {
      res.status(400).json({ error: 'New password must be at least 6 characters.' });
      return;
    }
    const db = getDb();
    const record = db.passwordResets.find(
      (r) => r.email === email && r.token === token && r.expiresAt > Date.now()
    );
    if (!record) {
      res.status(400).json({ error: 'Invalid or expired reset code.' });
      return;
    }
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const hashed = hashPassword(newPassword);
    user.passwordHash = hashed.hash;
    user.passwordSalt = hashed.salt;
    db.passwordResets = db.passwordResets.filter((r) => r.email !== email);
    saveDb(db);
    res.json({ message: 'Password updated successfully. You can now sign in.' });
  });

  // ---------------- PUBLIC CATALOG & DISCOVERY ----------------
  app.get('/api/bootstrap', (_req, res) => {
    const db = getDb();
    const categories = db.categories.map((cat) => ({
      ...cat,
      designCount: db.designs.filter((d) => d.categoryId === cat.id).length,
    }));
    const featuredDesigns = db.designs.filter((d) => d.featured).slice(0, 8);
    const budgetDesigns = [...db.designs]
      .filter((d) => d.estimatedCost <= 55000)
      .sort((a, b) => a.estimatedCost - b.estimatedCost)
      .slice(0, 4);
    const recentDesigns = [...db.designs]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 4);
    const approvedDesigners = db.designers.filter((d) => d.approved);
    const approvedReviews = db.reviews.filter((r) => r.approved);

    res.json({
      categories,
      featuredDesigns,
      budgetDesigns,
      recentDesigns,
      designers: approvedDesigners,
      reviews: approvedReviews,
      settings: db.settings,
      totalDesignCount: db.designs.length,
    });
  });

  app.get('/api/designs', (req, res) => {
    const db = getDb();
    const {
      search = '',
      category = 'all',
      style = 'all',
      roomSize = 'all',
      budgetTier = 'all',
      minBudget,
      maxBudget,
      minRating,
      sortBy = 'popular',
      page = '1',
      perPage = '12',
    } = req.query as Record<string, string>;

    const filtered = filterAndSortDesigns(db.designs, {
      search,
      category,
      style,
      roomSize: roomSize as RoomSize | 'all',
      budgetTier: budgetTier as any,
      minBudget: minBudget ? Number(minBudget) : undefined,
      maxBudget: maxBudget ? Number(maxBudget) : undefined,
      minRating: minRating ? Number(minRating) : undefined,
      sortBy: sortBy as any,
    });

    const paged = paginateItems(filtered, Number(page) || 1, Number(perPage) || 12);
    res.json(paged);
  });

  app.get('/api/designs/:idOrSlug', (req, res) => {
    const db = getDb();
    const param = req.params.idOrSlug;
    const design = db.designs.find((d) => d.id === param || d.slug === param);
    if (!design) {
      res.status(404).json({ error: 'Design not found.' });
      return;
    }
    const similarDesigns = db.designs
      .filter((d) => d.categoryId === design.categoryId && d.id !== design.id)
      .slice(0, 4);
    const availableDesigners = db.designers
      .filter(
        (dg) =>
          dg.approved &&
          (dg.specializations.includes(design.categoryName) ||
            dg.specializations.includes(design.style))
      )
      .slice(0, 4);
    const reviews = db.reviews.filter(
      (r) => r.approved && (r.designId === design.id || availableDesigners.some((d) => d.id === r.designerId))
    );
    res.json({
      design,
      similarDesigns,
      availableDesigners:
        availableDesigners.length > 0
          ? availableDesigners
          : db.designers.filter((d) => d.approved).slice(0, 4),
      reviews,
    });
  });

  app.get('/api/designers', (req, res) => {
    const db = getDb();
    const {
      specialization = 'all',
      minExperience = '0',
      maxFee = '100000',
      minRating = '0',
      availableOnly = 'false',
      location = 'all',
    } = req.query as Record<string, string>;

    const list = db.designers.filter((d) => {
      if (!d.approved) return false;
      if (
        specialization !== 'all' &&
        !d.specializations.some((s) => s.toLowerCase() === specialization.toLowerCase())
      ) {
        return false;
      }
      if (d.experienceYears < (Number(minExperience) || 0)) return false;
      if (d.consultationFee > (Number(maxFee) || 100000)) return false;
      if (d.rating < (Number(minRating) || 0)) return false;
      if (availableOnly === 'true' && !d.available) return false;
      if (location !== 'all' && !d.location.toLowerCase().includes(location.toLowerCase())) {
        return false;
      }
      return true;
    });

    res.json({ designers: list });
  });

  app.get('/api/designers/:id', (req, res) => {
    const db = getDb();
    const designer = db.designers.find((d) => d.id === req.params.id && d.approved);
    if (!designer) {
      res.status(404).json({ error: 'Designer profile not found.' });
      return;
    }
    const reviews = db.reviews.filter((r) => r.approved && r.designerId === designer.id);
    res.json({ designer, reviews });
  });

  // ---------------- FAVORITES ----------------
  app.get('/api/favorites', requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const ids = db.favorites[req.authUser!.sub] ?? [];
    const designs = db.designs.filter((d) => ids.includes(d.id));
    res.json({ favoriteIds: ids, designs });
  });

  app.post('/api/favorites/toggle', requireAuth, (req: AuthedRequest, res) => {
    const designId = String(req.body?.designId ?? '');
    const db = getDb();
    if (!db.designs.some((d) => d.id === designId)) {
      res.status(404).json({ error: 'Design does not exist.' });
      return;
    }
    const userId = req.authUser!.sub;
    const current = db.favorites[userId] ?? [];
    const exists = current.includes(designId);
    const updated = exists ? current.filter((id) => id !== designId) : [...current, designId];
    db.favorites[userId] = updated;
    saveDb(db);
    res.json({ favoriteIds: updated, saved: !exists });
  });

  // ---------------- ROOMIFY AI ASSISTANT ----------------
  app.post('/api/ai/recommend', async (req: AuthedRequest, res) => {
    const authUser = parseAuth(req);
    const rateKey = authUser?.sub ?? req.ip ?? 'anon';
    if (!checkAiRateLimit(rateKey)) {
      res.status(429).json({ error: 'AI rate limit reached. Please wait a minute before trying again.' });
      return;
    }

    const {
      roomCategory = 'TV Lounge',
      budgetPKR = 50000,
      roomSize = 'Medium',
      preferredStyle = 'Modern',
      preferredColors = 'Warm Cream & Olive',
      requirements = '',
      imageDataUrl,
      consentGiven = false,
    } = req.body ?? {};

    const numericBudget = Math.max(15000, Number(budgetPKR) || 50000);
    if (imageDataUrl && !consentGiven) {
      res.status(400).json({
        error: 'Please confirm consent before submitting your room photograph for AI analysis.',
      });
      return;
    }

    const imgCheck = validateRoomImageDataUrl(imageDataUrl);
    if (!imgCheck.valid) {
      res.status(400).json({ error: imgCheck.error });
      return;
    }

    const db = getDb();
    try {
      const result = await generateRoomifyAIRecommendation({
        userId: authUser?.sub,
        roomCategory: String(roomCategory),
        budgetPKR: numericBudget,
        roomSize: String(roomSize),
        preferredStyle: String(preferredStyle),
        preferredColors: String(preferredColors),
        requirements: String(requirements),
        imageDataUrl: imageDataUrl ? String(imageDataUrl) : undefined,
        consentGiven: Boolean(consentGiven),
        designs: db.designs,
      });

      if (authUser) {
        db.aiRecommendations.unshift(result);
        saveDb(db);
      }

      res.json({ recommendation: result });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Unable to generate recommendation.',
      });
    }
  });

  app.get('/api/ai/history', requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const items = db.aiRecommendations.filter((r) => r.userId === req.authUser!.sub);
    res.json({ history: items });
  });

  app.delete('/api/ai/history/:id', requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const target = db.aiRecommendations.find((r) => r.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Recommendation record not found.' });
      return;
    }
    if (target.userId !== req.authUser!.sub && req.authUser!.role !== 'admin') {
      res.status(403).json({ error: 'Not authorized to delete this record.' });
      return;
    }
    db.aiRecommendations = db.aiRecommendations.filter((r) => r.id !== req.params.id);
    saveDb(db);
    res.json({ deleted: true });
  });

  // ---------------- POLLINATIONS ROOM IMAGE ANALYSIS ----------------
  app.post('/api/ai/analyze-room', async (req: AuthedRequest, res) => {
    const authUser = parseAuth(req);
    const rateKey = `analyze:${authUser?.sub ?? req.ip ?? 'anon'}`;
    if (!checkAiRateLimit(rateKey)) {
      res.status(429).json({
        error: 'Analysis rate limit reached. Please wait a minute before trying again.',
        code: 'RATE_LIMIT',
      });
      return;
    }

    const {
      imageDataUrl = '',
      consentGiven = false,
      roomCategory = 'TV Lounge',
      interiorStyle = 'Modern',
      budgetPKR = 50000,
      colorPreferences = 'Warm Cream, Forest Green & Walnut',
      customRequirements = '',
      roomDimensions = '',
    } = req.body ?? {};

    try {
      const analysis = await analyzeUploadedRoomWithPollinations({
        imageDataUrl: String(imageDataUrl),
        consentGiven: Boolean(consentGiven),
        roomCategory: String(roomCategory),
        interiorStyle: String(interiorStyle),
        budgetPKR: Math.max(15000, Number(budgetPKR) || 50000),
        colorPreferences: String(colorPreferences),
        customRequirements: String(customRequirements),
        roomDimensions: roomDimensions ? String(roomDimensions) : undefined,
      });
      res.json({ analysis });
    } catch (err) {
      if (err instanceof AiProviderError) {
        res.status(err.statusCode).json({ error: err.message, code: err.code });
        return;
      }
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Unable to analyze room photograph.',
        code: 'POLLINATIONS_ANALYSIS_ERROR',
      });
    }
  });

  // ---------------- POLLINATIONS IMAGE-TO-IMAGE ROOM REDESIGN ----------------
  app.post('/api/ai/redesign', async (req: AuthedRequest, res) => {
    const authUser = parseAuth(req);
    const rateKey = `redesign:${authUser?.sub ?? req.ip ?? 'anon'}`;
    if (!checkAiRateLimit(rateKey)) {
      res.status(429).json({
        error: 'Generation limit reached for now. Please wait a minute before generating another variation.',
        code: 'RATE_LIMIT',
      });
      return;
    }

    const {
      imageDataUrl = '',
      consentGiven = false,
      roomCategory = 'TV Lounge',
      interiorStyle = 'Modern',
      budgetPKR = 50000,
      roomLength,
      roomWidth,
      ceilingHeight,
      measurementUnit = 'ft',
      colorPreferences = 'Warm Cream, Forest Green & Walnut',
      customRequirements = '',
      preserveFurniture = true,
      variationTier = 'standard',
    } = req.body ?? {};

    const cleanTier: RedesignVariationTier =
      variationTier === 'budget' || variationTier === 'premium' ? variationTier : 'standard';

    const db = getDb();
    try {
      const output = await generatePollinationsRoomRedesign({
        userId: authUser?.sub,
        imageDataUrl: String(imageDataUrl),
        consentGiven: Boolean(consentGiven),
        roomCategory: String(roomCategory),
        interiorStyle: String(interiorStyle),
        budgetPKR: Math.max(15000, Number(budgetPKR) || 50000),
        roomLength: roomLength ? Number(roomLength) : undefined,
        roomWidth: roomWidth ? Number(roomWidth) : undefined,
        ceilingHeight: ceilingHeight ? Number(ceilingHeight) : undefined,
        measurementUnit: measurementUnit === 'm' ? 'm' : 'ft',
        colorPreferences: String(colorPreferences),
        customRequirements: String(customRequirements),
        preserveFurniture: Boolean(preserveFurniture),
        variationTier: cleanTier,
        designs: db.designs,
      });

      if (authUser) {
        db.aiGeneratedDesigns.unshift(output.record);
        saveDb(db);
      }

      res.json({
        design: output.record,
        originalDataUrl: output.originalDataUrl,
        generatedDataUrl: output.generatedDataUrl,
        roomAnalysis: output.roomAnalysis,
      });
    } catch (err) {
      if (err instanceof AiProviderError) {
        res.status(err.statusCode).json({ error: err.message, code: err.code });
        return;
      }
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Unable to generate room redesign.',
        code: 'AI_ERROR',
      });
    }
  });

  app.post('/api/ai/redesign/save', requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const { record, originalDataUrl, generatedDataUrl } = req.body ?? {};
    if (!record || !originalDataUrl || !generatedDataUrl) {
      res.status(400).json({ error: 'Missing AI design image data to save.' });
      return;
    }

    const origCheck = validateRoomImageDataUrl(String(originalDataUrl));
    const genCheck = validateRoomImageDataUrl(String(generatedDataUrl));
    if (!origCheck.valid || !origCheck.base64Data || !origCheck.mimeType || !genCheck.valid || !genCheck.base64Data || !genCheck.mimeType) {
      res.status(400).json({ error: 'Invalid image payload.' });
      return;
    }

    const existing = db.aiGeneratedDesigns.find(
      (item) => item.id === record.id && item.userId === req.authUser!.sub
    );
    if (existing) {
      res.json({ design: existing });
      return;
    }

    const id = `aigen-${crypto.randomUUID().slice(0, 8)}`;
    saveProtectedAiImage(id, 'original', origCheck.mimeType, Buffer.from(origCheck.base64Data, 'base64'));
    saveProtectedAiImage(id, 'generated', genCheck.mimeType, Buffer.from(genCheck.base64Data, 'base64'));

    const saved: AIGeneratedDesign = {
      ...(record as AIGeneratedDesign),
      id,
      userId: req.authUser!.sub,
      originalImage: `/api/ai/images/${id}/original`,
      generatedImage: `/api/ai/images/${id}/generated`,
      updatedAt: new Date().toISOString(),
    };
    db.aiGeneratedDesigns.unshift(saved);
    saveDb(db);
    res.status(201).json({ design: saved });
  });

  app.get('/api/ai/images/:id/:kind', requireAuth, (req: AuthedRequest, res) => {
    const { id, kind } = req.params;
    if (kind !== 'original' && kind !== 'generated') {
      res.status(400).json({ error: 'Invalid image type.' });
      return;
    }
    const db = getDb();
    const record = db.aiGeneratedDesigns.find((r) => r.id === id);
    if (!record) {
      res.status(404).json({ error: 'AI design image not found.' });
      return;
    }

    const userId = req.authUser!.sub;
    const role = req.authUser!.role;
    const designerProfile = db.designers.find((d) => d.userId === userId);
    const assignedDesigner =
      designerProfile &&
      (db.bookings.some((b) => b.aiDesignId === id && b.designerId === designerProfile.id) ||
        db.projects.some(
          (p) =>
            p.designerId === designerProfile.id &&
            (p.aiOriginalPhotoUrl?.includes(id) || p.aiRedesignedPhotoUrl?.includes(id))
        ));

    if (record.userId !== userId && role !== 'admin' && !assignedDesigner) {
      res.status(403).json({ error: 'You are not authorized to view this private room image.' });
      return;
    }

    const fileData = readProtectedAiImage(id, kind);
    if (!fileData) {
      res.status(404).json({ error: 'Stored image file not found.' });
      return;
    }
    res.setHeader('Content-Type', fileData.mimeType);
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.send(fileData.buffer);
  });

  app.delete('/api/ai/redesign/:id', requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const target = db.aiGeneratedDesigns.find((r) => r.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'AI design record not found.' });
      return;
    }
    if (target.userId !== req.authUser!.sub && req.authUser!.role !== 'admin') {
      res.status(403).json({ error: 'Not authorized to delete this AI design.' });
      return;
    }
    db.aiGeneratedDesigns = db.aiGeneratedDesigns.filter((r) => r.id !== req.params.id);
    deleteProtectedAiImages(req.params.id);
    saveDb(db);
    res.json({ deleted: true });
  });

  // ---------------- BOOKINGS, QUOTATIONS, PAYMENTS, PROJECTS ----------------
  app.get('/api/workspace', requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const userId = req.authUser!.sub;
    const role = req.authUser!.role;
    const designerProfile = db.designers.find((d) => d.userId === userId);

    const bookings =
      role === 'admin'
        ? db.bookings
        : role === 'designer'
          ? db.bookings.filter((b) => b.designerId === designerProfile?.id)
          : db.bookings.filter((b) => b.customerId === userId);

    const quotations =
      role === 'admin'
        ? db.quotations
        : role === 'designer'
          ? db.quotations.filter((q) => q.designerId === designerProfile?.id)
          : db.quotations.filter((q) => q.customerId === userId);

    const projects =
      role === 'admin'
        ? db.projects
        : role === 'designer'
          ? db.projects.filter((p) => p.designerId === designerProfile?.id)
          : db.projects.filter((p) => p.customerId === userId);

    const payments =
      role === 'admin'
        ? db.payments
        : role === 'designer'
          ? db.payments.filter((p) => p.designerId === designerProfile?.id)
          : db.payments.filter((p) => p.customerId === userId);

    const projectIds = new Set(projects.map((p) => p.id));
    const messages = db.messages.filter((m) => projectIds.has(m.projectId));
    const notifications = db.notifications.filter((n) => n.userId === userId);
    const favoriteIds = db.favorites[userId] ?? [];
    const savedDesigns = db.designs.filter((d) => favoriteIds.includes(d.id));
    const aiHistory = db.aiRecommendations.filter((a) => a.userId === userId);
    const aiGeneratedDesigns =
      role === 'admin'
        ? db.aiGeneratedDesigns
        : db.aiGeneratedDesigns.filter((a) => a.userId === userId);

    res.json({
      bookings,
      quotations,
      projects,
      payments,
      messages,
      notifications,
      savedDesigns,
      aiHistory,
      aiGeneratedDesigns,
      designerProfile,
    });
  });

  app.post('/api/bookings', requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const {
      customerName,
      contactNumber,
      email,
      projectAddress,
      city = 'Sahiwal',
      designId,
      designerId,
      roomType,
      roomDimensions,
      interiorStyle = 'Modern',
      budgetPKR,
      preferredStartDate,
      expectedCompletionDate,
      additionalRequirements = '',
      roomPhotoDataUrl,
      aiDesignId,
      aiOriginalPhotoUrl,
      aiRedesignedPhotoUrl,
      aiEstimatedCostBreakdown,
    } = req.body ?? {};

    if (!customerName || !contactNumber || !projectAddress || !designerId || !roomType) {
      res.status(400).json({ error: 'Please complete all required project details.' });
      return;
    }

    const designer = db.designers.find((d) => d.id === designerId && d.approved);
    if (!designer) {
      res.status(404).json({ error: 'Selected designer is not available.' });
      return;
    }

    const design = designId ? db.designs.find((d) => d.id === designId) : undefined;
    const imgCheck = validateRoomImageDataUrl(roomPhotoDataUrl);
    if (!imgCheck.valid) {
      res.status(400).json({ error: imgCheck.error });
      return;
    }

    const linkedAiDesign = aiDesignId
      ? db.aiGeneratedDesigns.find((a) => a.id === String(aiDesignId))
      : undefined;

    const bookingCode = `RMF-2026-${Math.floor(1050 + Math.random() * 8900)}`;
    const newBooking: Booking = {
      id: `bkg-${crypto.randomUUID().slice(0, 8)}`,
      bookingCode,
      customerId: req.authUser!.sub,
      customerName: String(customerName).trim(),
      contactNumber: String(contactNumber).trim(),
      email: String(email || req.authUser!.email).trim(),
      projectAddress: String(projectAddress).trim(),
      city: String(city).trim(),
      designId: design?.id,
      designName:
        design?.name ||
        (linkedAiDesign
          ? `${linkedAiDesign.interiorStyle} ${linkedAiDesign.roomCategory} (AI Concept)`
          : `${roomType} Custom Concept`),
      designerId: designer.id,
      designerName: designer.name,
      roomType: String(roomType).trim(),
      roomDimensions: String(roomDimensions || '12 x 14 ft').trim(),
      interiorStyle: interiorStyle as InteriorStyle,
      budgetPKR: Math.max(15000, Number(budgetPKR) || 50000),
      preferredStartDate: String(preferredStartDate || '2026-12-10'),
      expectedCompletionDate: String(expectedCompletionDate || '2026-12-28'),
      additionalRequirements: String(additionalRequirements).trim(),
      roomPhotoDataUrl: roomPhotoDataUrl ? String(roomPhotoDataUrl) : undefined,
      aiDesignId: linkedAiDesign?.id || (aiDesignId ? String(aiDesignId) : undefined),
      aiOriginalPhotoUrl:
        linkedAiDesign?.originalImage ||
        (aiOriginalPhotoUrl ? String(aiOriginalPhotoUrl) : undefined),
      aiRedesignedPhotoUrl:
        linkedAiDesign?.generatedImage ||
        (aiRedesignedPhotoUrl ? String(aiRedesignedPhotoUrl) : undefined),
      aiEstimatedCostBreakdown: Array.isArray(aiEstimatedCostBreakdown)
        ? aiEstimatedCostBreakdown
        : linkedAiDesign?.costBreakdown,
      status: 'Pending Review',
      createdAt: new Date().toISOString(),
    };

    db.bookings.unshift(newBooking);
    pushNotification(
      req.authUser!.sub,
      'Booking Submitted',
      `Booking ${bookingCode} sent to ${designer.name}.`,
      'booking'
    );
    if (designer.userId) {
      pushNotification(
        designer.userId,
        'New Booking Request',
        `${newBooking.customerName} requested a ${newBooking.roomType} consultation (${bookingCode}).`,
        'booking'
      );
    }
    saveDb(db);
    res.status(201).json({ booking: newBooking });
  });

  app.patch('/api/bookings/:id/status', requireRole('designer', 'admin'), (req: AuthedRequest, res) => {
    const db = getDb();
    const booking = db.bookings.find((b) => b.id === req.params.id);
    if (!booking) {
      res.status(404).json({ error: 'Booking not found.' });
      return;
    }
    const status = req.body?.status === 'Rejected' ? 'Rejected' : 'Accepted';
    booking.status = status;
    pushNotification(
      booking.customerId,
      `Booking ${status}`,
      `${booking.designerName} ${status.toLowerCase()} your booking (${booking.bookingCode}).`,
      'booking'
    );
    saveDb(db);
    res.json({ booking });
  });

  app.post('/api/quotations', requireRole('designer', 'admin'), (req: AuthedRequest, res) => {
    const db = getDb();
    const { bookingId, breakdown, estimatedDuration = '14 Days', notes = '' } = req.body ?? {};
    const booking = db.bookings.find((b) => b.id === bookingId);
    if (!booking) {
      res.status(404).json({ error: 'Booking not found.' });
      return;
    }
    const cleanBreakdown: QuotationCostBreakdown = {
      designFee: Math.max(0, Number(breakdown?.designFee) || 0),
      materialCost: Math.max(0, Number(breakdown?.materialCost) || 0),
      furnitureCost: Math.max(0, Number(breakdown?.furnitureCost) || 0),
      laborCost: Math.max(0, Number(breakdown?.laborCost) || 0),
      additionalCharges: Math.max(0, Number(breakdown?.additionalCharges) || 0),
    };
    const totalCost = calculateQuotationTotal(cleanBreakdown);
    if (totalCost <= 0) {
      res.status(400).json({ error: 'Quotation total must be greater than PKR 0.' });
      return;
    }

    const quotation = {
      id: `quo-${crypto.randomUUID().slice(0, 8)}`,
      bookingId: booking.id,
      designerId: booking.designerId,
      customerId: booking.customerId,
      breakdown: cleanBreakdown,
      totalCost,
      estimatedDuration: String(estimatedDuration).trim(),
      notes: String(notes).trim(),
      status: 'Pending' as const,
      createdAt: new Date().toISOString(),
    };
    db.quotations.unshift(quotation);
    booking.status = 'Quotation Sent';
    pushNotification(
      booking.customerId,
      'Quotation Submitted',
      `${booking.designerName} sent a quotation of PKR ${totalCost.toLocaleString('en-US')} for ${booking.bookingCode}.`,
      'quotation'
    );
    saveDb(db);
    res.status(201).json({ quotation });
  });

  app.patch('/api/quotations/:id/respond', requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const quotation = db.quotations.find((q) => q.id === req.params.id);
    if (!quotation) {
      res.status(404).json({ error: 'Quotation not found.' });
      return;
    }
    if (quotation.customerId !== req.authUser!.sub && req.authUser!.role !== 'admin') {
      res.status(403).json({ error: 'Not authorized to respond to this quotation.' });
      return;
    }
    const action = req.body?.action === 'revise' ? 'Revision Requested' : 'Accepted';
    quotation.status = action;

    const booking = db.bookings.find((b) => b.id === quotation.bookingId);
    let createdProject: Project | undefined;

    if (booking) {
      booking.status = action === 'Accepted' ? 'Quotation Accepted' : 'Accepted';
      if (action === 'Accepted') {
        const existingProject = db.projects.find((p) => p.bookingId === booking.id);
        if (!existingProject) {
          const design = booking.designId
            ? db.designs.find((d) => d.id === booking.designId)
            : undefined;
          createdProject = {
            id: `prj-${crypto.randomUUID().slice(0, 8)}`,
            bookingId: booking.id,
            bookingCode: booking.bookingCode,
            customerId: booking.customerId,
            customerName: booking.customerName,
            designerId: booking.designerId,
            designerName: booking.designerName,
            designId: design?.id,
            designName: booking.designName || 'Custom Interior Project',
            designImageUrl:
              design?.imageUrl || '/src/assets/images/hero_emerald_living_1796233643815.jpg',
            aiOriginalPhotoUrl: booking.aiOriginalPhotoUrl,
            aiRedesignedPhotoUrl: booking.aiRedesignedPhotoUrl,
            projectAddress: booking.projectAddress,
            city: booking.city,
            startDate: booking.preferredStartDate,
            expectedCompletionDate: booking.expectedCompletionDate,
            approvedBudgetPKR: quotation.totalCost,
            paidAmountPKR: 0,
            paymentStatus: 'Pending',
            currentStage: 'Booking Confirmed',
            progress: 10,
            updates: [
              {
                id: `upd-${crypto.randomUUID().slice(0, 8)}`,
                stage: 'Booking Confirmed',
                progress: 10,
                note: `Quotation of PKR ${quotation.totalCost.toLocaleString('en-US')} accepted by customer.`,
                updatedBy: booking.customerName,
                createdAt: new Date().toISOString(),
              },
            ],
            createdAt: new Date().toISOString(),
          };
          db.projects.unshift(createdProject);
          booking.status = 'Confirmed';
        }
      }
    }

    saveDb(db);
    res.json({ quotation, project: createdProject });
  });

  app.post('/api/payments', requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const {
      bookingId,
      projectId,
      amountPKR,
      paymentType = 'Advance Payment',
      method = 'Easypaisa',
      transactionRef,
      receiptNote = '',
    } = req.body ?? {};

    const cleanAmount = Math.round(Number(amountPKR) || 0);
    if (cleanAmount <= 0) {
      res.status(400).json({ error: 'Payment amount must be greater than PKR 0.' });
      return;
    }

    const booking = db.bookings.find((b) => b.id === bookingId);
    if (!booking) {
      res.status(404).json({ error: 'Booking not found for payment.' });
      return;
    }
    if (booking.customerId !== req.authUser!.sub && req.authUser!.role !== 'admin') {
      res.status(403).json({ error: 'Not authorized to pay for this booking.' });
      return;
    }

    const project = db.projects.find(
      (p) => p.id === projectId || p.bookingId === booking.id
    );

    const safeMethod = method as PaymentMethod;
    const isManualVerification =
      safeMethod === 'Easypaisa' ||
      safeMethod === 'JazzCash' ||
      safeMethod === 'Bank Transfer' ||
      safeMethod === 'Pay on Consultation';

    const status = isManualVerification ? 'Under Verification' : 'Paid';
    const invoiceNumber = `INV-RMF-2026-${Math.floor(1000 + Math.random() * 8999)}`;

    const payment: Payment = {
      id: `pay-${crypto.randomUUID().slice(0, 8)}`,
      invoiceNumber,
      bookingId: booking.id,
      projectId: project?.id,
      customerId: booking.customerId,
      customerName: booking.customerName,
      designerId: booking.designerId,
      amountPKR: cleanAmount,
      paymentType,
      method: safeMethod,
      transactionRef: String(transactionRef || `REF-${Date.now().toString().slice(-6)}`).trim(),
      receiptNote: String(receiptNote).trim(),
      status,
      createdAt: new Date().toISOString(),
    };

    db.payments.unshift(payment);
    if (project) {
      if (status === 'Paid') {
        project.paidAmountPKR += cleanAmount;
        project.paymentStatus =
          project.paidAmountPKR >= project.approvedBudgetPKR ? 'Paid' : 'Partially Paid';
      } else {
        project.paymentStatus = 'Under Verification';
      }
    }

    pushNotification(
      booking.customerId,
      'Payment Recorded',
      `Invoice ${invoiceNumber} (${safeMethod}) for PKR ${cleanAmount.toLocaleString('en-US')} is ${status}.`,
      'payment'
    );
    saveDb(db);
    res.status(201).json({ payment });
  });

  app.patch('/api/payments/:id/verify', requireRole('admin'), (req: AuthedRequest, res) => {
    const db = getDb();
    const payment = db.payments.find((p) => p.id === req.params.id);
    if (!payment) {
      res.status(404).json({ error: 'Payment not found.' });
      return;
    }
    const nextStatus = req.body?.status === 'Refunded' ? 'Refunded' : 'Paid';
    const wasPaid = payment.status === 'Paid';
    payment.status = nextStatus;

    const project = db.projects.find(
      (p) => p.id === payment.projectId || p.bookingId === payment.bookingId
    );
    if (project) {
      if (nextStatus === 'Paid' && !wasPaid) {
        project.paidAmountPKR += payment.amountPKR;
      } else if (nextStatus === 'Refunded' && wasPaid) {
        project.paidAmountPKR = Math.max(0, project.paidAmountPKR - payment.amountPKR);
      }
      if (nextStatus === 'Refunded') {
        project.paymentStatus = 'Refunded';
      } else {
        project.paymentStatus =
          project.paidAmountPKR >= project.approvedBudgetPKR ? 'Paid' : 'Partially Paid';
      }
    }

    pushNotification(
      payment.customerId,
      `Payment ${nextStatus}`,
      `Admin marked invoice ${payment.invoiceNumber} as ${nextStatus}.`,
      'payment'
    );
    addAuditLog(
      req.authUser!.email,
      `PAYMENT_${nextStatus.toUpperCase()}`,
      `${payment.invoiceNumber} (PKR ${payment.amountPKR})`
    );
    saveDb(db);
    res.json({ payment });
  });

  app.post('/api/projects/:id/updates', requireRole('designer', 'admin'), (req: AuthedRequest, res) => {
    const db = getDb();
    const project = db.projects.find((p) => p.id === req.params.id);
    if (!project) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }
    const stage = (req.body?.stage || project.currentStage) as ProjectStage;
    const progress = getMilestoneProgress(stage);
    const note = String(req.body?.note ?? '').trim();
    if (!note) {
      res.status(400).json({ error: 'Please include a brief progress update note.' });
      return;
    }
    const imageUrl = req.body?.imageUrl ? String(req.body.imageUrl) : undefined;
    const actor = db.users.find((u) => u.id === req.authUser!.sub);

    const update = {
      id: `upd-${crypto.randomUUID().slice(0, 8)}`,
      stage,
      progress,
      note,
      imageUrl,
      updatedBy: actor?.name || project.designerName,
      createdAt: new Date().toISOString(),
    };
    project.currentStage = stage;
    project.progress = progress;
    project.updates.push(update);

    if (progress === 100) {
      const booking = db.bookings.find((b) => b.id === project.bookingId);
      if (booking) booking.status = 'Completed';
      const designer = db.designers.find((d) => d.id === project.designerId);
      if (designer) designer.completedProjects += 1;
    }

    pushNotification(
      project.customerId,
      `Project Progress: ${stage} (${progress}%)`,
      `${project.designName} — ${note}`,
      'project'
    );
    saveDb(db);
    res.status(201).json({ project });
  });

  // ---------------- MESSAGES & NOTIFICATIONS ----------------
  app.post('/api/messages', requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const { projectId, text, attachmentUrl } = req.body ?? {};
    const cleanText = String(text ?? '').trim();
    if (!projectId || !cleanText) {
      res.status(400).json({ error: 'Project ID and message text are required.' });
      return;
    }
    const project = db.projects.find((p) => p.id === projectId);
    if (!project) {
      res.status(404).json({ error: 'Project conversation not found.' });
      return;
    }
    const sender = db.users.find((u) => u.id === req.authUser!.sub);
    const designer = db.designers.find((d) => d.id === project.designerId);
    const recipientId =
      req.authUser!.role === 'designer'
        ? project.customerId
        : designer?.userId || 'usr-designer-1';

    const message = {
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      projectId: project.id,
      senderId: req.authUser!.sub,
      senderName: sender?.name || 'User',
      senderRole: req.authUser!.role,
      recipientId,
      text: cleanText,
      attachmentUrl: attachmentUrl ? String(attachmentUrl) : undefined,
      read: false,
      createdAt: new Date().toISOString(),
    };
    db.messages.push(message);
    pushNotification(
      recipientId,
      'New Message',
      `${message.senderName}: ${cleanText.slice(0, 60)}`,
      'message'
    );
    saveDb(db);
    res.status(201).json({ message });
  });

  app.patch('/api/notifications/read-all', requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    for (const n of db.notifications) {
      if (n.userId === req.authUser!.sub) n.read = true;
    }
    saveDb(db);
    res.json({ ok: true });
  });

  // ---------------- REVIEWS, CONTACT, NEWSLETTER ----------------
  app.post('/api/reviews', requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const { designerId, designId, projectId, rating, comment } = req.body ?? {};
    const cleanRating = Math.min(5, Math.max(1, Math.round(Number(rating) || 5)));
    const cleanComment = String(comment ?? '').trim();
    if (!designerId || cleanComment.length < 5) {
      res.status(400).json({ error: 'Please select a designer and write at least 5 characters.' });
      return;
    }

    const user = db.users.find((u) => u.id === req.authUser!.sub);
    const hasCompletedProject = db.projects.some(
      (p) =>
        p.customerId === req.authUser!.sub &&
        p.designerId === designerId &&
        p.progress === 100
    );

    if (projectId && !hasCompletedProject) {
      res.status(403).json({
        error: 'Verified project reviews can only be submitted after project completion.',
      });
      return;
    }

    const review = {
      id: `rev-${crypto.randomUUID().slice(0, 8)}`,
      designerId: String(designerId),
      designId: designId ? String(designId) : undefined,
      projectId: projectId ? String(projectId) : undefined,
      customerId: req.authUser!.sub,
      customerName: user?.name || 'Roomify Customer',
      rating: cleanRating,
      comment: cleanComment,
      verified: hasCompletedProject,
      approved: true,
      createdAt: new Date().toISOString(),
    };
    db.reviews.unshift(review);

    const designerReviews = db.reviews.filter((r) => r.designerId === designerId && r.approved);
    const designer = db.designers.find((d) => d.id === designerId);
    if (designer && designerReviews.length > 0) {
      const avg = designerReviews.reduce((s, r) => s + r.rating, 0) / designerReviews.length;
      designer.rating = Number(avg.toFixed(1));
      designer.reviewCount = designerReviews.length;
    }
    saveDb(db);
    res.status(201).json({ review });
  });

  app.post('/api/contact', (req, res) => {
    const { fullName, email, phone, subject, message } = req.body ?? {};
    if (!fullName || !email || !subject || !message) {
      res.status(400).json({ error: 'Please fill in all required contact fields.' });
      return;
    }
    const db = getDb();
    const record = {
      id: `cnt-${crypto.randomUUID().slice(0, 8)}`,
      fullName: String(fullName).trim(),
      email: String(email).trim(),
      phone: String(phone || '').trim(),
      subject: String(subject).trim(),
      message: String(message).trim(),
      status: 'New' as const,
      createdAt: new Date().toISOString(),
    };
    db.contactMessages.unshift(record);
    saveDb(db);
    res.status(201).json({ contactMessage: record });
  });

  app.post('/api/newsletter', (req, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    const db = getDb();
    if (!db.newsletterSubscribers.includes(email)) {
      db.newsletterSubscribers.push(email);
      saveDb(db);
    }
    res.json({ subscribed: true });
  });

  // ---------------- ADMIN PANEL ----------------
  app.get('/api/admin/overview', requireRole('admin'), (_req, res) => {
    const db = getDb();
    const totalRevenue = db.payments
      .filter((p) => p.status === 'Paid')
      .reduce((s, p) => s + p.amountPKR, 0);
    const pendingPayments = db.payments.filter(
      (p) => p.status === 'Pending' || p.status === 'Under Verification'
    ).length;

    const categoryPopularity = db.categories.map((cat) => ({
      name: cat.name,
      designs: db.designs.filter((d) => d.categoryId === cat.id).length,
      bookings: db.bookings.filter((b) => b.roomType === cat.name).length,
    }));

    res.json({
      stats: {
        totalCustomers: db.users.filter((u) => u.role === 'customer').length,
        totalDesigners: db.designers.length,
        totalDesigns: db.designs.length,
        totalBookings: db.bookings.length,
        activeProjects: db.projects.filter((p) => p.progress < 100).length,
        completedProjects: db.projects.filter((p) => p.progress === 100).length,
        pendingPayments,
        totalRevenue,
        aiUsage: db.aiRecommendations.length + db.aiGeneratedDesigns.length + 14,
      },
      categoryPopularity,
      users: db.users.map(sanitizeUser),
      designers: db.designers,
      categories: db.categories,
      designs: db.designs,
      bookings: db.bookings,
      projects: db.projects,
      payments: db.payments,
      reviews: db.reviews,
      contactMessages: db.contactMessages,
      aiRecommendations: db.aiRecommendations,
      auditLogs: db.auditLogs,
      settings: db.settings,
    });
  });

  app.patch('/api/admin/designers/:id/approval', requireRole('admin'), (req: AuthedRequest, res) => {
    const db = getDb();
    const designer = db.designers.find((d) => d.id === req.params.id);
    if (!designer) {
      res.status(404).json({ error: 'Designer not found.' });
      return;
    }
    const decision = req.body?.status === 'rejected' ? 'rejected' : 'approved';
    designer.approvalStatus = decision;
    designer.approved = decision === 'approved';
    addAuditLog(req.authUser!.email, `DESIGNER_${decision.toUpperCase()}`, designer.name);
    saveDb(db);
    res.json({ designer });
  });

  app.post('/api/admin/designs', requireRole('admin'), (req: AuthedRequest, res) => {
    const db = getDb();
    const {
      name,
      categoryId,
      style = 'Modern',
      estimatedCost = 65000,
      designerFee = 6000,
      roomSize = 'Medium',
      estimatedDuration = '12 Days',
      description = 'Custom interior concept curated by Roomify Studio.',
    } = req.body ?? {};
    const cat = db.categories.find((c) => c.id === categoryId) ?? db.categories[0];
    if (!name || String(name).trim().length < 2) {
      res.status(400).json({ error: 'Design name is required.' });
      return;
    }
    const cleanName = String(name).trim();
    const newDesign: Design = {
      id: `des-${crypto.randomUUID().slice(0, 6)}`,
      slug: cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      name: cleanName,
      categoryId: cat.id,
      categoryName: cat.name,
      style: style as InteriorStyle,
      estimatedCost: Math.max(10000, Number(estimatedCost) || 65000),
      designerFee: Math.max(1500, Number(designerFee) || 6000),
      roomSize: roomSize as RoomSize,
      recommendedDimensions: '12 x 14 ft',
      estimatedDuration: String(estimatedDuration),
      rating: 4.8,
      reviewCount: 1,
      popularity: 85,
      featured: false,
      imageUrl: cat.imageUrl,
      galleryImages: [cat.imageUrl],
      description: String(description).trim(),
      materials: ['Premium Emulsion Paint', 'Seasoned Timber', 'Warm Lighting'],
      furnitureSuggestions: ['Custom Focal Unit'],
      lightingSuggestions: ['Warm 3000K Fixtures'],
      colorPalette: [
        { name: 'Forest', hex: '#12372A' },
        { name: 'Cream', hex: '#FBF7EF' },
      ],
      createdAt: new Date().toISOString(),
    };
    db.designs.unshift(newDesign);
    addAuditLog(req.authUser!.email, 'ADDED_DESIGN', newDesign.name);
    saveDb(db);
    res.status(201).json({ design: newDesign });
  });

  app.delete('/api/admin/designs/:id', requireRole('admin'), (req: AuthedRequest, res) => {
    const db = getDb();
    const target = db.designs.find((d) => d.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Design not found.' });
      return;
    }
    db.designs = db.designs.filter((d) => d.id !== req.params.id);
    addAuditLog(req.authUser!.email, 'DELETED_DESIGN', target.name);
    saveDb(db);
    res.json({ deleted: true });
  });

  app.patch('/api/admin/reviews/:id', requireRole('admin'), (req: AuthedRequest, res) => {
    const db = getDb();
    const review = db.reviews.find((r) => r.id === req.params.id);
    if (!review) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }
    review.approved = Boolean(req.body?.approved);
    addAuditLog(req.authUser!.email, review.approved ? 'APPROVED_REVIEW' : 'HIDDEN_REVIEW', review.id);
    saveDb(db);
    res.json({ review });
  });

  app.patch('/api/admin/contact/:id', requireRole('admin'), (req: AuthedRequest, res) => {
    const db = getDb();
    const msg = db.contactMessages.find((m) => m.id === req.params.id);
    if (!msg) {
      res.status(404).json({ error: 'Message not found.' });
      return;
    }
    msg.status = 'Reviewed';
    saveDb(db);
    res.json({ contactMessage: msg });
  });

  app.put('/api/admin/settings', requireRole('admin'), (req: AuthedRequest, res) => {
    const db = getDb();
    const { phone, whatsapp, email, businessHours, advancePercentage } = req.body ?? {};
    if (phone) db.settings.phone = String(phone).trim();
    if (whatsapp) db.settings.whatsapp = String(whatsapp).trim();
    if (email) db.settings.email = String(email).trim();
    if (businessHours) db.settings.businessHours = String(businessHours).trim();
    if (advancePercentage) db.settings.advancePercentage = Math.min(100, Math.max(10, Number(advancePercentage)));
    addAuditLog(req.authUser!.email, 'UPDATED_SETTINGS', db.settings.businessHours);
    saveDb(db);
    res.json({ settings: db.settings });
  });

  // ---------------- VITE / STATIC SERVING ----------------
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Roomify server running on http://localhost:${PORT}`);
  });
}

startServer();
