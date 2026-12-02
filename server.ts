import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import {
  createSession,
  deleteSession,
  getOrEnsureEnvOwner,
  hashPassword,
  hasOwnerAccount,
  requireAuth,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth.ts';
import { calculateAge, ensureUploadsDir, getDb, provisionUserScrapbook } from './server/db.ts';

dotenv.config();

const PORT = process.env.NODE_ENV === 'production' ? Number(process.env.PORT) || 3000 : 3000;
const app = express();
const db = getDb();
const uploadsDir = ensureUploadsDir();

app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));

// Clean error helper
function cleanStr(val: unknown, maxLen = 4000): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function cleanInt(val: unknown, min = 0, max = 100): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return min;
  return Math.max(min, Math.min(max, Math.round(num)));
}

function cleanImageUrl(val: unknown): string {
  const s = cleanStr(val, 500);
  if (!s) return '';
  if (s.startsWith('/uploads/') || s.startsWith('/src/assets/')) {
    return s;
  }
  try {
    const parsed = new URL(s);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

function cleanExternalUrl(val: unknown): string {
  const s = cleanStr(val, 500);
  if (!s) return '';
  try {
    const parsed = new URL(s);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

function detectImageExtension(buffer: Buffer): string | null {
  if (buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpg';
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'png';
  }
  // GIF87a / GIF89a
  if (buffer.subarray(0, 4).toString('ascii') === 'GIF8') return 'gif';
  // WEBP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

// Serve validated uploaded images safely
app.get('/uploads/:filename', (req, res) => {
  const filename = req.params.filename || '';
  if (!/^[a-f0-9]{32}\.(jpg|png|gif|webp)$/.test(filename)) {
    res.status(404).json({ error: 'Image not found.' });
    return;
  }
  const resolved = path.resolve(uploadsDir, filename);
  if (!resolved.startsWith(uploadsDir + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).json({ error: 'Image not found.' });
    return;
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'private, max-age=86400');
  res.sendFile(resolved);
});

// -------------------- AUTH ROUTES --------------------

app.get('/api/auth/status', (_req, res) => {
  const row = db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number };
  const userCount = row?.count || 0;
  res.json({
    needsSetup: userCount === 0 && !process.env.OWNER_PASSWORD?.trim(),
    userCount,
    hasEnvPassword: Boolean(process.env.OWNER_PASSWORD?.trim()),
  });
});

function handleRegister(req: express.Request, res: express.Response): void {
  const displayName = cleanStr(req.body?.username, 60);
  const username = displayName.toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (username.length < 2) {
    res.status(400).json({ error: 'Please enter a name (at least 2 characters).' });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: 'Please choose a passkey with at least 6 characters.' });
    return;
  }
  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (existing) {
    res.status(409).json({
      error: 'A diary with that name already exists. Please unlock it or choose another name.',
    });
    return;
  }
  try {
    const result = db
      .prepare('INSERT INTO users (username, display_name, password_hash) VALUES (?, ?, ?)')
      .run(username, displayName, hashPassword(password));
    const userId = Number(result.lastInsertRowid);
    provisionUserScrapbook(db, userId, displayName);
    const token = createSession(userId);
    res.status(201).json({
      token,
      user: { id: userId, username, display_name: displayName },
    });
  } catch {
    res.status(400).json({ error: 'Could not create your diary account.' });
  }
}

app.post('/api/auth/register', handleRegister);
app.post('/api/auth/setup', handleRegister);

app.post('/api/auth/login', (req, res) => {
  const usernameInput = cleanStr(req.body?.username, 60).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!usernameInput || !password) {
    res.status(400).json({ error: 'Please enter your name and passkey.' });
    return;
  }

  const envPassword = process.env.OWNER_PASSWORD?.trim();
  if (envPassword) {
    const a = Buffer.from(password, 'utf8');
    const b = Buffer.from(envPassword, 'utf8');
    const matches = a.length === b.length && crypto.timingSafeEqual(a, b);
    if (matches) {
      const owner = getOrEnsureEnvOwner(usernameInput);
      if (owner && owner.username === usernameInput) {
        provisionUserScrapbook(db, owner.id, owner.display_name || owner.username);
        const token = createSession(owner.id);
        res.json({ token, user: owner });
        return;
      }
    }
  }

  const userRow = db
    .prepare('SELECT id, username, display_name, password_hash FROM users WHERE username = ?')
    .get(usernameInput) as
    | { id: number; username: string; display_name: string; password_hash: string }
    | undefined;

  if (!userRow || !verifyPassword(password, userRow.password_hash)) {
    res.status(401).json({ error: 'Incorrect name or passkey.' });
    return;
  }

  const displayName = userRow.display_name || userRow.username;
  provisionUserScrapbook(db, userRow.id, displayName);
  const token = createSession(userRow.id);
  res.json({
    token,
    user: { id: userRow.id, username: userRow.username, display_name: displayName },
  });
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ user: req.user });
});

app.post('/api/auth/logout', requireAuth, (req: AuthenticatedRequest, res) => {
  const rawToken = req.headers.authorization?.slice('Bearer '.length).trim() || '';
  if (rawToken) {
    deleteSession(rawToken);
  }
  res.json({ ok: true });
});

// -------------------- UPLOAD ROUTE --------------------

app.post('/api/upload', requireAuth, upload.single('image'), (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'Please select an image file to upload.' });
    return;
  }
  const ext = detectImageExtension(req.file.buffer);
  if (!ext) {
    res.status(400).json({ error: 'Only valid JPG, PNG, GIF, or WebP images are allowed.' });
    return;
  }
  const filename = `${crypto.randomBytes(16).toString('hex')}.${ext}`;
  const targetPath = path.resolve(uploadsDir, filename);
  if (!targetPath.startsWith(uploadsDir + path.sep)) {
    res.status(400).json({ error: 'Invalid upload path.' });
    return;
  }
  fs.writeFileSync(targetPath, req.file.buffer);
  res.status(201).json({ url: `/uploads/${filename}` });
});

// -------------------- PROFILE & DASHBOARD --------------------

app.get('/api/profile', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const row = db.prepare('SELECT * FROM profile WHERE user_id = ?').get(userId) as
    | Record<string, unknown>
    | undefined;
  if (!row) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }
  res.json({
    ...row,
    age: calculateAge(String(row.birthday || '')),
  });
});

app.put('/api/profile', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const b = req.body || {};
  const fullName = cleanStr(b.full_name, 120);
  if (!fullName) {
    res.status(400).json({ error: 'Full name is required.' });
    return;
  }
  db.prepare(`
    UPDATE profile SET
      full_name = ?, nickname = ?, birthday = ?, hometown = ?, current_location = ?,
      college = ?, course_degree = ?, current_semester = ?, personality = ?,
      describing_words = ?, strengths = ?, favourite_things = ?, bio = ?,
      currently_becoming = ?, daily_quote = ?, dream_career = ?, internship_goals = ?,
      photo_url = ?, updated_at = datetime('now')
    WHERE user_id = ?
  `).run(
    fullName,
    cleanStr(b.nickname, 80),
    cleanStr(b.birthday, 20),
    cleanStr(b.hometown, 120),
    cleanStr(b.current_location, 120),
    cleanStr(b.college, 160),
    cleanStr(b.course_degree, 160),
    cleanStr(b.current_semester, 100),
    cleanStr(b.personality, 500),
    cleanStr(b.describing_words, 500),
    cleanStr(b.strengths, 500),
    cleanStr(b.favourite_things, 500),
    cleanStr(b.bio, 2000),
    cleanStr(b.currently_becoming, 1000),
    cleanStr(b.daily_quote, 500),
    cleanStr(b.dream_career, 400),
    cleanStr(b.internship_goals, 500),
    cleanImageUrl(b.photo_url),
    userId
  );
  const updated = db.prepare('SELECT * FROM profile WHERE user_id = ?').get(userId) as Record<string, unknown>;
  res.json({ ...updated, age: calculateAge(String(updated.birthday || '')) });
});

app.patch('/api/profile/reflections', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const b = req.body || {};
  const current = db.prepare('SELECT currently_becoming, daily_quote FROM profile WHERE user_id = ?').get(userId) as
    | { currently_becoming: string; daily_quote: string }
    | undefined;
  if (!current) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }
  const nextBecoming =
    typeof b.currently_becoming === 'string'
      ? cleanStr(b.currently_becoming, 1000)
      : current.currently_becoming;
  const nextQuote =
    typeof b.daily_quote === 'string' ? cleanStr(b.daily_quote, 500) : current.daily_quote;

  db.prepare(
    "UPDATE profile SET currently_becoming = ?, daily_quote = ?, updated_at = datetime('now') WHERE user_id = ?"
  ).run(nextBecoming, nextQuote, userId);

  const updated = db.prepare('SELECT * FROM profile WHERE user_id = ?').get(userId) as Record<string, unknown>;
  res.json({ ...updated, age: calculateAge(String(updated.birthday || '')) });
});

app.get('/api/dashboard', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const profile = db.prepare('SELECT * FROM profile WHERE user_id = ?').get(userId) as Record<string, unknown>;
  const goalsStats = db
    .prepare(
      'SELECT COUNT(*) AS total, SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END) AS completed FROM goals WHERE user_id = ?'
    )
    .get(userId) as { total: number; completed: number | null };
  const bucketStats = db
    .prepare(
      'SELECT COUNT(*) AS total, SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END) AS completed FROM bucket_list WHERE user_id = ?'
    )
    .get(userId) as { total: number; completed: number | null };
  const memoriesCount = db
    .prepare('SELECT COUNT(*) AS total FROM memories WHERE user_id = ?')
    .get(userId) as { total: number };
  const achievementsCount = db
    .prepare('SELECT COUNT(*) AS total FROM achievements WHERE user_id = ?')
    .get(userId) as { total: number };
  const wishesStats = db
    .prepare(
      'SELECT COUNT(*) AS total, SUM(CASE WHEN fulfilled = 1 THEN 1 ELSE 0 END) AS fulfilled FROM wishes WHERE user_id = ?'
    )
    .get(userId) as { total: number; fulfilled: number | null };
  const recentJournal = db
    .prepare(
      'SELECT id, entry_date, title, mood FROM journal_entries WHERE user_id = ? ORDER BY entry_date DESC, id DESC LIMIT 3'
    )
    .all(userId);

  const todayStr = new Date().toISOString().slice(0, 10);
  const upcomingGoals = db
    .prepare(
      `SELECT id, title, target_date AS date, 'Goal' AS kind FROM goals
       WHERE user_id = ? AND completed = 0 AND target_date >= ? AND target_date != ''
       ORDER BY target_date ASC LIMIT 3`
    )
    .all(userId, todayStr);
  const upcomingBucket = db
    .prepare(
      `SELECT id, title, target_date AS date, 'Bucket List' AS kind FROM bucket_list
       WHERE user_id = ? AND completed = 0 AND target_date >= ? AND target_date != ''
       ORDER BY target_date ASC LIMIT 3`
    )
    .all(userId, todayStr);
  const upcomingLetters = db
    .prepare(
      `SELECT id, title, open_date AS date, 'Future Letter' AS kind FROM letters
       WHERE user_id = ? AND open_date > ?
       ORDER BY open_date ASC LIMIT 2`
    )
    .all(userId, todayStr);

  const countdowns = [...upcomingGoals, ...upcomingBucket, ...upcomingLetters]
    .sort((a: any, b: any) => String(a.date).localeCompare(String(b.date)))
    .slice(0, 5)
    .map((item: any) => {
      const diffMs = new Date(item.date).getTime() - new Date(todayStr).getTime();
      const daysLeft = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
      return { ...item, daysLeft };
    });

  const bucketTotal = bucketStats.total || 0;
  const bucketCompleted = bucketStats.completed || 0;
  const bucketPercent = bucketTotal > 0 ? Math.round((bucketCompleted / bucketTotal) * 100) : 0;

  res.json({
    age: calculateAge(String(profile?.birthday || '')),
    currentSemester: profile?.current_semester || '',
    goalsCompleted: goalsStats.completed || 0,
    goalsTotal: goalsStats.total || 0,
    bucketCompleted,
    bucketTotal,
    bucketPercent,
    memoriesTotal: memoriesCount.total || 0,
    achievementsTotal: achievementsCount.total || 0,
    wishesFulfilled: wishesStats.fulfilled || 0,
    wishesTotal: wishesStats.total || 0,
    recentJournal,
    countdowns,
  });
});

app.get('/api/random-me', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const pool: Array<{ kind: string; title: string; detail: string; meta?: string; photo_url?: string }> = [];

  const profile = db.prepare('SELECT * FROM profile WHERE user_id = ?').get(userId) as
    | Record<string, string>
    | undefined;
  if (profile) {
    if (profile.personality) {
      pool.push({
        kind: 'Personality Note',
        title: 'How I move through the world',
        detail: profile.personality,
        meta: profile.nickname || profile.full_name,
      });
    }
    if (profile.currently_becoming) {
      pool.push({
        kind: 'Currently Becoming',
        title: 'In this season of my life',
        detail: profile.currently_becoming,
        meta: profile.current_semester,
      });
    }
    if (profile.dream_career) {
      pool.push({
        kind: 'Dream Career',
        title: 'What I am building toward',
        detail: profile.dream_career,
        meta: profile.course_degree,
      });
    }
  }

  const favs = db
    .prepare(
      `SELECT f.title, f.description, f.photo_url, c.name AS category
       FROM favourite_items f JOIN favourite_categories c ON c.id = f.category_id
       WHERE f.user_id = ? AND c.user_id = ?`
    )
    .all(userId, userId) as Array<{ title: string; description: string; photo_url: string; category: string }>;
  for (const f of favs) {
    pool.push({
      kind: f.category,
      title: f.title,
      detail: f.description || 'One of my quiet favourites.',
      photo_url: f.photo_url,
    });
  }

  const memories = db
    .prepare('SELECT title, description, memory_date, location, photo_url FROM memories WHERE user_id = ?')
    .all(userId) as Array<any>;
  for (const m of memories) {
    pool.push({
      kind: 'Saved Memory',
      title: m.title,
      detail: m.description,
      meta: [m.location, m.memory_date].filter(Boolean).join(' · '),
      photo_url: m.photo_url,
    });
  }

  const goals = db.prepare('SELECT title, category, notes FROM goals WHERE user_id = ?').all(userId) as Array<any>;
  for (const g of goals) {
    pool.push({
      kind: `${g.category} Goal`,
      title: g.title,
      detail: g.notes || 'A dream I am steadily working toward.',
    });
  }

  const verses = db
    .prepare('SELECT book, chapter, verse, verse_text, reflection FROM faith_verses WHERE user_id = ?')
    .all(userId) as Array<any>;
  for (const v of verses) {
    pool.push({
      kind: 'Anchor Verse',
      title: `${v.book} ${v.chapter}:${v.verse}`,
      detail: `"${v.verse_text}" ${v.reflection ? '— ' + v.reflection : ''}`,
    });
  }

  const wishes = db
    .prepare('SELECT title, description, photo_url, fulfilled FROM wishes WHERE user_id = ?')
    .all(userId) as Array<any>;
  for (const w of wishes) {
    pool.push({
      kind: w.fulfilled ? 'Wish Fulfilled' : 'Little Wish',
      title: w.title,
      detail: w.description || 'Held close to my heart.',
      photo_url: w.photo_url,
    });
  }

  if (pool.length === 0) {
    res.json({
      kind: 'Little Note',
      title: 'Welcome to my world',
      detail: 'Start adding memories, dreams, and favourites to discover more.',
    });
    return;
  }

  const picked = pool[crypto.randomInt(0, pool.length)];
  res.json(picked);
});

// -------------------- EDUCATION & CAREER --------------------

app.get('/api/education', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const profile = db
    .prepare('SELECT college, course_degree, current_semester, dream_career, internship_goals FROM profile WHERE user_id = ?')
    .get(userId);
  const timeline = db
    .prepare('SELECT * FROM education_timeline WHERE user_id = ? ORDER BY sort_order ASC, id DESC')
    .all(userId);
  const subjects = db
    .prepare('SELECT * FROM education_subjects WHERE user_id = ? ORDER BY id DESC')
    .all(userId);
  const skills = db
    .prepare('SELECT * FROM education_skills WHERE user_id = ? ORDER BY category ASC, id DESC')
    .all(userId);
  const projects = db
    .prepare('SELECT * FROM education_projects WHERE user_id = ? ORDER BY id DESC')
    .all(userId);
  res.json({ summary: profile, timeline, subjects, skills, projects });
});

app.put('/api/education/summary', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const b = req.body || {};
  db.prepare(`
    UPDATE profile SET college = ?, course_degree = ?, current_semester = ?, dream_career = ?, internship_goals = ?, updated_at = datetime('now')
    WHERE user_id = ?
  `).run(
    cleanStr(b.college, 160),
    cleanStr(b.course_degree, 160),
    cleanStr(b.current_semester, 100),
    cleanStr(b.dream_career, 400),
    cleanStr(b.internship_goals, 500),
    userId
  );
  res.json({ ok: true });
});

app.post('/api/education/timeline', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const b = req.body || {};
  const title = cleanStr(b.title, 160);
  const period = cleanStr(b.period, 80);
  const institution = cleanStr(b.institution, 160);
  if (!title || !period) {
    res.status(400).json({ error: 'Period and title are required.' });
    return;
  }
  const result = db
    .prepare('INSERT INTO education_timeline (user_id, period, title, institution, description, sort_order) VALUES (?, ?, ?, ?, ?, ?)')
    .run(userId, period, title, institution, cleanStr(b.description, 600), cleanInt(b.sort_order, 0, 999));
  res.status(201).json(db.prepare('SELECT * FROM education_timeline WHERE id = ? AND user_id = ?').get(result.lastInsertRowid, userId));
});

app.put('/api/education/timeline/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const id = Number(req.params.id);
  const b = req.body || {};
  db.prepare('UPDATE education_timeline SET period = ?, title = ?, institution = ?, description = ?, sort_order = ? WHERE id = ? AND user_id = ?').run(
    cleanStr(b.period, 80),
    cleanStr(b.title, 160),
    cleanStr(b.institution, 160),
    cleanStr(b.description, 600),
    cleanInt(b.sort_order, 0, 999),
    id,
    userId
  );
  res.json(db.prepare('SELECT * FROM education_timeline WHERE id = ? AND user_id = ?').get(id, userId));
});

app.delete('/api/education/timeline/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  db.prepare('DELETE FROM education_timeline WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user!.id);
  res.json({ ok: true });
});

app.post('/api/education/subjects', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const b = req.body || {};
  const name = cleanStr(b.name, 160);
  if (!name) {
    res.status(400).json({ error: 'Subject name is required.' });
    return;
  }
  const result = db
    .prepare('INSERT INTO education_subjects (user_id, name, semester, status, notes) VALUES (?, ?, ?, ?, ?)')
    .run(userId, name, cleanStr(b.semester, 80), cleanStr(b.status, 40) || 'Studying', cleanStr(b.notes, 500));
  res.status(201).json(db.prepare('SELECT * FROM education_subjects WHERE id = ? AND user_id = ?').get(result.lastInsertRowid, userId));
});

app.put('/api/education/subjects/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const id = Number(req.params.id);
  const b = req.body || {};
  db.prepare('UPDATE education_subjects SET name = ?, semester = ?, status = ?, notes = ? WHERE id = ? AND user_id = ?').run(
    cleanStr(b.name, 160),
    cleanStr(b.semester, 80),
    cleanStr(b.status, 40) || 'Studying',
    cleanStr(b.notes, 500),
    id,
    userId
  );
  res.json(db.prepare('SELECT * FROM education_subjects WHERE id = ? AND user_id = ?').get(id, userId));
});

app.delete('/api/education/subjects/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  db.prepare('DELETE FROM education_subjects WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user!.id);
  res.json({ ok: true });
});

app.post('/api/education/skills', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const b = req.body || {};
  const name = cleanStr(b.name, 120);
  if (!name) {
    res.status(400).json({ error: 'Skill name is required.' });
    return;
  }
  const result = db
    .prepare('INSERT INTO education_skills (user_id, name, category, level) VALUES (?, ?, ?, ?)')
    .run(userId, name, cleanStr(b.category, 80) || 'Technical Skills', cleanStr(b.level, 60) || 'Learning');
  res.status(201).json(db.prepare('SELECT * FROM education_skills WHERE id = ? AND user_id = ?').get(result.lastInsertRowid, userId));
});

app.put('/api/education/skills/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const id = Number(req.params.id);
  const b = req.body || {};
  db.prepare('UPDATE education_skills SET name = ?, category = ?, level = ? WHERE id = ? AND user_id = ?').run(
    cleanStr(b.name, 120),
    cleanStr(b.category, 80),
    cleanStr(b.level, 60),
    id,
    userId
  );
  res.json(db.prepare('SELECT * FROM education_skills WHERE id = ? AND user_id = ?').get(id, userId));
});

app.delete('/api/education/skills/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  db.prepare('DELETE FROM education_skills WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user!.id);
  res.json({ ok: true });
});

app.post('/api/education/projects', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const b = req.body || {};
  const title = cleanStr(b.title, 160);
  if (!title) {
    res.status(400).json({ error: 'Title is required.' });
    return;
  }
  const result = db
    .prepare('INSERT INTO education_projects (user_id, title, type, tech_or_issuer, date_label, description, link_url) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(
      userId,
      title,
      cleanStr(b.type, 40) || 'Project',
      cleanStr(b.tech_or_issuer, 160),
      cleanStr(b.date_label, 60),
      cleanStr(b.description, 800),
      cleanExternalUrl(b.link_url)
    );
  res.status(201).json(db.prepare('SELECT * FROM education_projects WHERE id = ? AND user_id = ?').get(result.lastInsertRowid, userId));
});

app.put('/api/education/projects/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const id = Number(req.params.id);
  const b = req.body || {};
  db.prepare(
    'UPDATE education_projects SET title = ?, type = ?, tech_or_issuer = ?, date_label = ?, description = ?, link_url = ? WHERE id = ? AND user_id = ?'
  ).run(
    cleanStr(b.title, 160),
    cleanStr(b.type, 40) || 'Project',
    cleanStr(b.tech_or_issuer, 160),
    cleanStr(b.date_label, 60),
    cleanStr(b.description, 800),
    cleanExternalUrl(b.link_url),
    id,
    userId
  );
  res.json(db.prepare('SELECT * FROM education_projects WHERE id = ? AND user_id = ?').get(id, userId));
});

app.delete('/api/education/projects/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  db.prepare('DELETE FROM education_projects WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user!.id);
  res.json({ ok: true });
});

// -------------------- THINGS I LOVE --------------------

app.get('/api/favourites', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const categories = db
    .prepare('SELECT * FROM favourite_categories WHERE user_id = ? ORDER BY is_custom ASC, id ASC')
    .all(userId);
  const items = db
    .prepare(
      `SELECT fi.*, fc.name AS category_name
       FROM favourite_items fi
       JOIN favourite_categories fc ON fc.id = fi.category_id
       WHERE fi.user_id = ? AND fc.user_id = ?
       ORDER BY fi.id DESC`
    )
    .all(userId, userId);
  res.json({ categories, items });
});

app.post('/api/favourites/categories', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const name = cleanStr(req.body?.name, 80);
  if (!name) {
    res.status(400).json({ error: 'Category name is required.' });
    return;
  }
  try {
    const result = db
      .prepare('INSERT INTO favourite_categories (user_id, name, is_custom) VALUES (?, ?, 1)')
      .run(userId, name);
    res.status(201).json(db.prepare('SELECT * FROM favourite_categories WHERE id = ? AND user_id = ?').get(result.lastInsertRowid, userId));
  } catch {
    res.status(400).json({ error: 'That category already exists.' });
  }
});

app.delete('/api/favourites/categories/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM favourite_categories WHERE id = ? AND user_id = ? AND is_custom = 1').run(id, req.user!.id);
  res.json({ ok: true });
});

app.post('/api/favourites/items', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const b = req.body || {};
  const title = cleanStr(b.title, 160);
  const categoryId = Number(b.category_id);
  if (!title || !categoryId) {
    res.status(400).json({ error: 'Category and title are required.' });
    return;
  }
  const ownedCat = db
    .prepare('SELECT id FROM favourite_categories WHERE id = ? AND user_id = ?')
    .get(categoryId, userId);
  if (!ownedCat) {
    res.status(403).json({ error: 'Invalid category.' });
    return;
  }
  const result = db
    .prepare('INSERT INTO favourite_items (user_id, category_id, title, description, photo_url) VALUES (?, ?, ?, ?, ?)')
    .run(userId, categoryId, title, cleanStr(b.description, 1000), cleanImageUrl(b.photo_url));
  const row = db
    .prepare(
      `SELECT fi.*, fc.name AS category_name
       FROM favourite_items fi JOIN favourite_categories fc ON fc.id = fi.category_id
       WHERE fi.id = ? AND fi.user_id = ?`
    )
    .get(result.lastInsertRowid, userId);
  res.status(201).json(row);
});

app.put('/api/favourites/items/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const id = Number(req.params.id);
  const b = req.body || {};
  const categoryId = Number(b.category_id);
  const ownedCat = db
    .prepare('SELECT id FROM favourite_categories WHERE id = ? AND user_id = ?')
    .get(categoryId, userId);
  if (!ownedCat) {
    res.status(403).json({ error: 'Invalid category.' });
    return;
  }
  db.prepare('UPDATE favourite_items SET category_id = ?, title = ?, description = ?, photo_url = ? WHERE id = ? AND user_id = ?').run(
    categoryId,
    cleanStr(b.title, 160),
    cleanStr(b.description, 1000),
    cleanImageUrl(b.photo_url),
    id,
    userId
  );
  const row = db
    .prepare(
      `SELECT fi.*, fc.name AS category_name
       FROM favourite_items fi JOIN favourite_categories fc ON fc.id = fi.category_id
       WHERE fi.id = ? AND fi.user_id = ?`
    )
    .get(id, userId);
  res.json(row);
});

app.delete('/api/favourites/items/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  db.prepare('DELETE FROM favourite_items WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user!.id);
  res.json({ ok: true });
});

// -------------------- GOALS & VISION BOARD --------------------

app.get('/api/goals', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const goals = db.prepare('SELECT * FROM goals WHERE user_id = ? ORDER BY completed ASC, id DESC').all(userId);
  const visionBoard = db.prepare('SELECT * FROM vision_board WHERE user_id = ? ORDER BY id DESC').all(userId);
  res.json({ goals, visionBoard });
});

app.post('/api/goals', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const b = req.body || {};
  const title = cleanStr(b.title, 200);
  if (!title) {
    res.status(400).json({ error: 'Goal title is required.' });
    return;
  }
  const completed = b.completed ? 1 : 0;
  const progress = completed ? 100 : cleanInt(b.progress, 0, 100);
  const completedDate = completed ? cleanStr(b.completed_date, 20) || new Date().toISOString().slice(0, 10) : '';
  const result = db
    .prepare(
      'INSERT INTO goals (user_id, title, category, target_date, priority, progress, completed, completed_date, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(
      userId,
      title,
      cleanStr(b.category, 60) || 'Personal',
      cleanStr(b.target_date, 20),
      cleanStr(b.priority, 20) || 'Medium',
      progress,
      completed,
      completedDate,
      cleanStr(b.notes, 1000)
    );
  res.status(201).json(db.prepare('SELECT * FROM goals WHERE id = ? AND user_id = ?').get(result.lastInsertRowid, userId));
});

app.put('/api/goals/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const id = Number(req.params.id);
  const b = req.body || {};
  const completed = b.completed ? 1 : 0;
  const progress = completed ? 100 : cleanInt(b.progress, 0, 100);
  const completedDate = completed ? cleanStr(b.completed_date, 20) || new Date().toISOString().slice(0, 10) : '';
  db.prepare(
    'UPDATE goals SET title = ?, category = ?, target_date = ?, priority = ?, progress = ?, completed = ?, completed_date = ?, notes = ? WHERE id = ? AND user_id = ?'
  ).run(
    cleanStr(b.title, 200),
    cleanStr(b.category, 60) || 'Personal',
    cleanStr(b.target_date, 20),
    cleanStr(b.priority, 20) || 'Medium',
    progress,
    completed,
    completedDate,
    cleanStr(b.notes, 1000),
    id,
    userId
  );
  res.json(db.prepare('SELECT * FROM goals WHERE id = ? AND user_id = ?').get(id, userId));
});

app.delete('/api/goals/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  db.prepare('DELETE FROM goals WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user!.id);
  res.json({ ok: true });
});

app.post('/api/vision-board', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const b = req.body || {};
  const title = cleanStr(b.title, 160);
  if (!title) {
    res.status(400).json({ error: 'Vision title is required.' });
    return;
  }
  const result = db
    .prepare('INSERT INTO vision_board (user_id, title, quote_or_note, image_url, category) VALUES (?, ?, ?, ?, ?)')
    .run(userId, title, cleanStr(b.quote_or_note, 600), cleanImageUrl(b.image_url), cleanStr(b.category, 60) || 'Dream');
  res.status(201).json(db.prepare('SELECT * FROM vision_board WHERE id = ? AND user_id = ?').get(result.lastInsertRowid, userId));
});

app.delete('/api/vision-board/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  db.prepare('DELETE FROM vision_board WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user!.id);
  res.json({ ok: true });
});

// -------------------- BUCKET LIST --------------------

app.get('/api/bucket-list', requireAuth, (req: AuthenticatedRequest, res) => {
  const items = db
    .prepare('SELECT * FROM bucket_list WHERE user_id = ? ORDER BY completed ASC, id DESC')
    .all(req.user!.id);
  res.json(items);
});

app.post('/api/bucket-list', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const b = req.body || {};
  const title = cleanStr(b.title, 200);
  if (!title) {
    res.status(400).json({ error: 'Bucket list title is required.' });
    return;
  }
  const completed = b.completed ? 1 : 0;
  const completedDate = completed ? cleanStr(b.completed_date, 20) || new Date().toISOString().slice(0, 10) : '';
  const result = db
    .prepare(
      'INSERT INTO bucket_list (user_id, title, category, description, target_date, photo_url, completed, completed_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(
      userId,
      title,
      cleanStr(b.category, 80) || 'Places I want to visit',
      cleanStr(b.description, 1000),
      cleanStr(b.target_date, 20),
      cleanImageUrl(b.photo_url),
      completed,
      completedDate
    );
  res.status(201).json(db.prepare('SELECT * FROM bucket_list WHERE id = ? AND user_id = ?').get(result.lastInsertRowid, userId));
});

app.put('/api/bucket-list/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const id = Number(req.params.id);
  const b = req.body || {};
  const completed = b.completed ? 1 : 0;
  const completedDate = completed ? cleanStr(b.completed_date, 20) || new Date().toISOString().slice(0, 10) : '';
  db.prepare(
    'UPDATE bucket_list SET title = ?, category = ?, description = ?, target_date = ?, photo_url = ?, completed = ?, completed_date = ? WHERE id = ? AND user_id = ?'
  ).run(
    cleanStr(b.title, 200),
    cleanStr(b.category, 80) || 'Places I want to visit',
    cleanStr(b.description, 1000),
    cleanStr(b.target_date, 20),
    cleanImageUrl(b.photo_url),
    completed,
    completedDate,
    id,
    userId
  );
  res.json(db.prepare('SELECT * FROM bucket_list WHERE id = ? AND user_id = ?').get(id, userId));
});

app.delete('/api/bucket-list/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  db.prepare('DELETE FROM bucket_list WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user!.id);
  res.json({ ok: true });
});

// -------------------- MEMORIES --------------------

app.get('/api/memories', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json(
    db.prepare('SELECT * FROM memories WHERE user_id = ? ORDER BY memory_date DESC, id DESC').all(req.user!.id)
  );
});

app.post('/api/memories', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const b = req.body || {};
  const title = cleanStr(b.title, 180);
  if (!title) {
    res.status(400).json({ error: 'Memory title is required.' });
    return;
  }
  const result = db
    .prepare('INSERT INTO memories (user_id, title, category, description, memory_date, location, photo_url) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(
      userId,
      title,
      cleanStr(b.category, 60) || 'Everyday moments',
      cleanStr(b.description, 2000),
      cleanStr(b.memory_date, 20),
      cleanStr(b.location, 140),
      cleanImageUrl(b.photo_url)
    );
  res.status(201).json(db.prepare('SELECT * FROM memories WHERE id = ? AND user_id = ?').get(result.lastInsertRowid, userId));
});

app.put('/api/memories/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const id = Number(req.params.id);
  const b = req.body || {};
  db.prepare('UPDATE memories SET title = ?, category = ?, description = ?, memory_date = ?, location = ?, photo_url = ? WHERE id = ? AND user_id = ?').run(
    cleanStr(b.title, 180),
    cleanStr(b.category, 60) || 'Everyday moments',
    cleanStr(b.description, 2000),
    cleanStr(b.memory_date, 20),
    cleanStr(b.location, 140),
    cleanImageUrl(b.photo_url),
    id,
    userId
  );
  res.json(db.prepare('SELECT * FROM memories WHERE id = ? AND user_id = ?').get(id, userId));
});

app.delete('/api/memories/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  db.prepare('DELETE FROM memories WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user!.id);
  res.json({ ok: true });
});

// -------------------- FAITH & GRATITUDE --------------------

app.get('/api/faith', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  res.json({
    verses: db.prepare('SELECT * FROM faith_verses WHERE user_id = ? ORDER BY id DESC').all(userId),
    prayers: db.prepare('SELECT * FROM faith_prayers WHERE user_id = ? ORDER BY prayer_date DESC, id DESC').all(userId),
    gratitude: db.prepare('SELECT * FROM faith_gratitude WHERE user_id = ? ORDER BY entry_date DESC, id DESC').all(userId),
    lessons: db.prepare('SELECT * FROM faith_lessons WHERE user_id = ? ORDER BY entry_date DESC, id DESC').all(userId),
  });
});

app.post('/api/faith/verses', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const b = req.body || {};
  const book = cleanStr(b.book, 60);
  const chapter = cleanStr(b.chapter, 10);
  const verse = cleanStr(b.verse, 20);
  const verseText = cleanStr(b.verse_text, 1200);
  if (!book || !chapter || !verse || !verseText) {
    res.status(400).json({ error: 'Book, chapter, verse, and verse text are required.' });
    return;
  }
  const result = db
    .prepare('INSERT INTO faith_verses (user_id, book, chapter, verse, verse_text, reflection) VALUES (?, ?, ?, ?, ?, ?)')
    .run(userId, book, chapter, verse, verseText, cleanStr(b.reflection, 1000));
  res.status(201).json(db.prepare('SELECT * FROM faith_verses WHERE id = ? AND user_id = ?').get(result.lastInsertRowid, userId));
});

app.put('/api/faith/verses/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const id = Number(req.params.id);
  const b = req.body || {};
  db.prepare('UPDATE faith_verses SET book = ?, chapter = ?, verse = ?, verse_text = ?, reflection = ? WHERE id = ? AND user_id = ?').run(
    cleanStr(b.book, 60),
    cleanStr(b.chapter, 10),
    cleanStr(b.verse, 20),
    cleanStr(b.verse_text, 1200),
    cleanStr(b.reflection, 1000),
    id,
    userId
  );
  res.json(db.prepare('SELECT * FROM faith_verses WHERE id = ? AND user_id = ?').get(id, userId));
});

app.delete('/api/faith/verses/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  db.prepare('DELETE FROM faith_verses WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user!.id);
  res.json({ ok: true });
});

app.post('/api/faith/prayers', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const b = req.body || {};
  const title = cleanStr(b.title, 180);
  const prayerText = cleanStr(b.prayer_text, 3000);
  if (!title || !prayerText) {
    res.status(400).json({ error: 'Prayer title and text are required.' });
    return;
  }
  const result = db
    .prepare('INSERT INTO faith_prayers (user_id, title, prayer_text, prayer_date, answered, answered_note) VALUES (?, ?, ?, ?, ?, ?)')
    .run(
      userId,
      title,
      prayerText,
      cleanStr(b.prayer_date, 20) || new Date().toISOString().slice(0, 10),
      b.answered ? 1 : 0,
      cleanStr(b.answered_note, 1000)
    );
  res.status(201).json(db.prepare('SELECT * FROM faith_prayers WHERE id = ? AND user_id = ?').get(result.lastInsertRowid, userId));
});

app.put('/api/faith/prayers/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const id = Number(req.params.id);
  const b = req.body || {};
  db.prepare('UPDATE faith_prayers SET title = ?, prayer_text = ?, prayer_date = ?, answered = ?, answered_note = ? WHERE id = ? AND user_id = ?').run(
    cleanStr(b.title, 180),
    cleanStr(b.prayer_text, 3000),
    cleanStr(b.prayer_date, 20),
    b.answered ? 1 : 0,
    cleanStr(b.answered_note, 1000),
    id,
    userId
  );
  res.json(db.prepare('SELECT * FROM faith_prayers WHERE id = ? AND user_id = ?').get(id, userId));
});

app.delete('/api/faith/prayers/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  db.prepare('DELETE FROM faith_prayers WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user!.id);
  res.json({ ok: true });
});

app.post('/api/faith/gratitude', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const b = req.body || {};
  const itemsText = cleanStr(b.items_text, 2000);
  if (!itemsText) {
    res.status(400).json({ error: 'Please write at least one thing you are grateful for.' });
    return;
  }
  const result = db
    .prepare('INSERT INTO faith_gratitude (user_id, entry_date, items_text, reflection) VALUES (?, ?, ?, ?)')
    .run(userId, cleanStr(b.entry_date, 20) || new Date().toISOString().slice(0, 10), itemsText, cleanStr(b.reflection, 1000));
  res.status(201).json(db.prepare('SELECT * FROM faith_gratitude WHERE id = ? AND user_id = ?').get(result.lastInsertRowid, userId));
});

app.put('/api/faith/gratitude/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const id = Number(req.params.id);
  const b = req.body || {};
  db.prepare('UPDATE faith_gratitude SET entry_date = ?, items_text = ?, reflection = ? WHERE id = ? AND user_id = ?').run(
    cleanStr(b.entry_date, 20),
    cleanStr(b.items_text, 2000),
    cleanStr(b.reflection, 1000),
    id,
    userId
  );
  res.json(db.prepare('SELECT * FROM faith_gratitude WHERE id = ? AND user_id = ?').get(id, userId));
});

app.delete('/api/faith/gratitude/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  db.prepare('DELETE FROM faith_gratitude WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user!.id);
  res.json({ ok: true });
});

app.post('/api/faith/lessons', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const b = req.body || {};
  const title = cleanStr(b.title, 180);
  if (!title) {
    res.status(400).json({ error: 'Title is required.' });
    return;
  }
  const result = db
    .prepare('INSERT INTO faith_lessons (user_id, kind, title, content, entry_date) VALUES (?, ?, ?, ?, ?)')
    .run(
      userId,
      cleanStr(b.kind, 40) || 'Lesson',
      title,
      cleanStr(b.content, 2000),
      cleanStr(b.entry_date, 20) || new Date().toISOString().slice(0, 10)
    );
  res.status(201).json(db.prepare('SELECT * FROM faith_lessons WHERE id = ? AND user_id = ?').get(result.lastInsertRowid, userId));
});

app.put('/api/faith/lessons/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const id = Number(req.params.id);
  const b = req.body || {};
  db.prepare('UPDATE faith_lessons SET kind = ?, title = ?, content = ?, entry_date = ? WHERE id = ? AND user_id = ?').run(
    cleanStr(b.kind, 40) || 'Lesson',
    cleanStr(b.title, 180),
    cleanStr(b.content, 2000),
    cleanStr(b.entry_date, 20),
    id,
    userId
  );
  res.json(db.prepare('SELECT * FROM faith_lessons WHERE id = ? AND user_id = ?').get(id, userId));
});

app.delete('/api/faith/lessons/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  db.prepare('DELETE FROM faith_lessons WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user!.id);
  res.json({ ok: true });
});

// -------------------- LETTERS TO FUTURE ME --------------------

app.get('/api/letters', requireAuth, (req: AuthenticatedRequest, res) => {
  const todayStr = new Date().toISOString().slice(0, 10);
  const rows = db
    .prepare('SELECT * FROM letters WHERE user_id = ? ORDER BY open_date ASC, id DESC')
    .all(req.user!.id) as Array<any>;
  const safeLetters = rows.map((l) => {
    const isLocked = String(l.open_date) > todayStr;
    return {
      id: l.id,
      title: l.title,
      preset_type: l.preset_type,
      open_date: l.open_date,
      seal_color: l.seal_color,
      opened_at: l.opened_at,
      created_at: l.created_at,
      is_locked: isLocked,
      content: isLocked ? null : l.content,
    };
  });
  res.json(safeLetters);
});

app.post('/api/letters', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const b = req.body || {};
  const title = cleanStr(b.title, 180);
  const openDate = cleanStr(b.open_date, 20);
  const content = cleanStr(b.content, 8000);
  if (!title || !openDate || !content) {
    res.status(400).json({ error: 'Title, opening date, and letter message are required.' });
    return;
  }
  const result = db
    .prepare('INSERT INTO letters (user_id, title, preset_type, open_date, content, seal_color) VALUES (?, ?, ?, ?, ?, ?)')
    .run(userId, title, cleanStr(b.preset_type, 80) || 'Custom', openDate, content, cleanStr(b.seal_color, 20) || 'rose');
  const created = db.prepare('SELECT * FROM letters WHERE id = ? AND user_id = ?').get(result.lastInsertRowid, userId) as any;
  const todayStr = new Date().toISOString().slice(0, 10);
  const isLocked = String(created.open_date) > todayStr;
  res.status(201).json({
    ...created,
    is_locked: isLocked,
    content: isLocked ? null : created.content,
  });
});

app.post('/api/letters/:id/open', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const id = Number(req.params.id);
  const row = db.prepare('SELECT * FROM letters WHERE id = ? AND user_id = ?').get(id, userId) as any;
  if (!row) {
    res.status(404).json({ error: 'Letter not found.' });
    return;
  }
  const todayStr = new Date().toISOString().slice(0, 10);
  if (String(row.open_date) > todayStr) {
    res.status(403).json({ error: `This letter stays sealed until ${row.open_date}.` });
    return;
  }
  if (!row.opened_at) {
    db.prepare('UPDATE letters SET opened_at = ? WHERE id = ? AND user_id = ?').run(todayStr, id, userId);
    row.opened_at = todayStr;
  }
  res.json({ ...row, is_locked: false });
});

app.delete('/api/letters/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  db.prepare('DELETE FROM letters WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user!.id);
  res.json({ ok: true });
});

// -------------------- MY WISHES --------------------

app.get('/api/wishes', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json(
    db.prepare('SELECT * FROM wishes WHERE user_id = ? ORDER BY fulfilled ASC, id DESC').all(req.user!.id)
  );
});

app.post('/api/wishes', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const b = req.body || {};
  const title = cleanStr(b.title, 200);
  if (!title) {
    res.status(400).json({ error: 'Wish title is required.' });
    return;
  }
  const fulfilled = b.fulfilled ? 1 : 0;
  const fulfilledDate = fulfilled ? cleanStr(b.fulfilled_date, 20) || new Date().toISOString().slice(0, 10) : '';
  const result = db
    .prepare('INSERT INTO wishes (user_id, title, category, description, target_date, photo_url, fulfilled, fulfilled_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .run(
      userId,
      title,
      cleanStr(b.category, 60) || 'Personal',
      cleanStr(b.description, 1000),
      cleanStr(b.target_date, 20),
      cleanImageUrl(b.photo_url),
      fulfilled,
      fulfilledDate
    );
  res.status(201).json(db.prepare('SELECT * FROM wishes WHERE id = ? AND user_id = ?').get(result.lastInsertRowid, userId));
});

app.put('/api/wishes/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const id = Number(req.params.id);
  const b = req.body || {};
  const fulfilled = b.fulfilled ? 1 : 0;
  const fulfilledDate = fulfilled ? cleanStr(b.fulfilled_date, 20) || new Date().toISOString().slice(0, 10) : '';
  db.prepare(
    'UPDATE wishes SET title = ?, category = ?, description = ?, target_date = ?, photo_url = ?, fulfilled = ?, fulfilled_date = ? WHERE id = ? AND user_id = ?'
  ).run(
    cleanStr(b.title, 200),
    cleanStr(b.category, 60) || 'Personal',
    cleanStr(b.description, 1000),
    cleanStr(b.target_date, 20),
    cleanImageUrl(b.photo_url),
    fulfilled,
    fulfilledDate,
    id,
    userId
  );
  res.json(db.prepare('SELECT * FROM wishes WHERE id = ? AND user_id = ?').get(id, userId));
});

app.delete('/api/wishes/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  db.prepare('DELETE FROM wishes WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user!.id);
  res.json({ ok: true });
});

// -------------------- DAILY JOURNAL --------------------

app.get('/api/journal', requireAuth, (req: AuthenticatedRequest, res) => {
  const search = cleanStr(req.query.q, 100).toLowerCase();
  const dateFilter = cleanStr(req.query.date, 20);
  const rows = db
    .prepare('SELECT * FROM journal_entries WHERE user_id = ? ORDER BY entry_date DESC, id DESC')
    .all(req.user!.id) as Array<any>;
  const filtered = rows.filter((entry) => {
    if (dateFilter && entry.entry_date !== dateFilter) return false;
    if (search) {
      const hay = `${entry.title} ${entry.content} ${entry.highlights} ${entry.grateful_for} ${entry.mood}`.toLowerCase();
      return hay.includes(search);
    }
    return true;
  });
  res.json(filtered);
});

app.post('/api/journal', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const b = req.body || {};
  const title = cleanStr(b.title, 200);
  const content = cleanStr(b.content, 10000);
  if (!title || !content) {
    res.status(400).json({ error: 'Journal title and entry text are required.' });
    return;
  }
  const result = db
    .prepare('INSERT INTO journal_entries (user_id, entry_date, title, content, mood, highlights, grateful_for) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(
      userId,
      cleanStr(b.entry_date, 20) || new Date().toISOString().slice(0, 10),
      title,
      content,
      cleanStr(b.mood, 40) || 'Peaceful',
      cleanStr(b.highlights, 1000),
      cleanStr(b.grateful_for, 1000)
    );
  res.status(201).json(db.prepare('SELECT * FROM journal_entries WHERE id = ? AND user_id = ?').get(result.lastInsertRowid, userId));
});

app.put('/api/journal/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const id = Number(req.params.id);
  const b = req.body || {};
  db.prepare('UPDATE journal_entries SET entry_date = ?, title = ?, content = ?, mood = ?, highlights = ?, grateful_for = ? WHERE id = ? AND user_id = ?').run(
    cleanStr(b.entry_date, 20),
    cleanStr(b.title, 200),
    cleanStr(b.content, 10000),
    cleanStr(b.mood, 40) || 'Peaceful',
    cleanStr(b.highlights, 1000),
    cleanStr(b.grateful_for, 1000),
    id,
    userId
  );
  res.json(db.prepare('SELECT * FROM journal_entries WHERE id = ? AND user_id = ?').get(id, userId));
});

app.delete('/api/journal/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  db.prepare('DELETE FROM journal_entries WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user!.id);
  res.json({ ok: true });
});

// -------------------- ACHIEVEMENTS --------------------

app.get('/api/achievements', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json(
    db
      .prepare('SELECT * FROM achievements WHERE user_id = ? ORDER BY achievement_date DESC, id DESC')
      .all(req.user!.id)
  );
});

app.post('/api/achievements', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const b = req.body || {};
  const title = cleanStr(b.title, 200);
  if (!title) {
    res.status(400).json({ error: 'Achievement title is required.' });
    return;
  }
  const result = db
    .prepare('INSERT INTO achievements (user_id, title, category, achievement_date, description, certificate_url) VALUES (?, ?, ?, ?, ?, ?)')
    .run(
      userId,
      title,
      cleanStr(b.category, 60) || 'Academic',
      cleanStr(b.achievement_date, 20),
      cleanStr(b.description, 1500),
      cleanImageUrl(b.certificate_url)
    );
  res.status(201).json(db.prepare('SELECT * FROM achievements WHERE id = ? AND user_id = ?').get(result.lastInsertRowid, userId));
});

app.put('/api/achievements/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const id = Number(req.params.id);
  const b = req.body || {};
  db.prepare('UPDATE achievements SET title = ?, category = ?, achievement_date = ?, description = ?, certificate_url = ? WHERE id = ? AND user_id = ?').run(
    cleanStr(b.title, 200),
    cleanStr(b.category, 60) || 'Academic',
    cleanStr(b.achievement_date, 20),
    cleanStr(b.description, 1500),
    cleanImageUrl(b.certificate_url),
    id,
    userId
  );
  res.json(db.prepare('SELECT * FROM achievements WHERE id = ? AND user_id = ?').get(id, userId));
});

app.delete('/api/achievements/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  db.prepare('DELETE FROM achievements WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user!.id);
  res.json({ ok: true });
});

// -------------------- MY LOVE NOTES --------------------

app.get('/api/love-notes', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json(
    db
      .prepare('SELECT * FROM love_notes WHERE user_id = ? ORDER BY is_pinned DESC, note_date DESC, id DESC')
      .all(req.user!.id)
  );
});

app.post('/api/love-notes', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const b = req.body || {};
  const message = cleanStr(b.message, 5000);
  if (!message) {
    res.status(400).json({ error: 'Please write a note before saving.' });
    return;
  }
  const result = db
    .prepare(
      'INSERT INTO love_notes (user_id, title, recipient, message, vibe, note_date, photo_url, is_pinned) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(
      userId,
      cleanStr(b.title, 180),
      cleanStr(b.recipient, 120),
      message,
      cleanStr(b.vibe, 50) || 'Sweet',
      cleanStr(b.note_date, 20) || new Date().toISOString().slice(0, 10),
      cleanImageUrl(b.photo_url),
      b.is_pinned ? 1 : 0
    );
  res.status(201).json(db.prepare('SELECT * FROM love_notes WHERE id = ? AND user_id = ?').get(result.lastInsertRowid, userId));
});

app.put('/api/love-notes/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const id = Number(req.params.id);
  const b = req.body || {};
  const message = cleanStr(b.message, 5000);
  if (!message) {
    res.status(400).json({ error: 'Note message cannot be empty.' });
    return;
  }
  db.prepare(
    'UPDATE love_notes SET title = ?, recipient = ?, message = ?, vibe = ?, note_date = ?, photo_url = ?, is_pinned = ? WHERE id = ? AND user_id = ?'
  ).run(
    cleanStr(b.title, 180),
    cleanStr(b.recipient, 120),
    message,
    cleanStr(b.vibe, 50) || 'Sweet',
    cleanStr(b.note_date, 20) || new Date().toISOString().slice(0, 10),
    cleanImageUrl(b.photo_url),
    b.is_pinned ? 1 : 0,
    id,
    userId
  );
  res.json(db.prepare('SELECT * FROM love_notes WHERE id = ? AND user_id = ?').get(id, userId));
});

app.delete('/api/love-notes/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  db.prepare('DELETE FROM love_notes WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user!.id);
  res.json({ ok: true });
});

// -------------------- DAILY EMOJI MOOD CALENDAR --------------------

app.get('/api/day-moods', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json(
    db
      .prepare('SELECT mood_date, emoji, label, note, photo_url FROM day_moods WHERE user_id = ? ORDER BY mood_date DESC')
      .all(req.user!.id)
  );
});

app.put('/api/day-moods/:date', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const moodDate = cleanStr(req.params.date, 20);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(moodDate)) {
    res.status(400).json({ error: 'Invalid date format.' });
    return;
  }
  const b = req.body || {};
  const emoji = cleanStr(b.emoji, 16);
  const photoUrl = cleanImageUrl(b.photo_url);
  if (!emoji && !photoUrl) {
    res.status(400).json({ error: 'Please pick an emoji or upload a photo for the day.' });
    return;
  }
  const label = cleanStr(b.label, 40);
  const note = cleanStr(b.note, 240);

  db.prepare(`
    INSERT INTO day_moods (user_id, mood_date, emoji, label, note, photo_url, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(user_id, mood_date) DO UPDATE SET
      emoji = excluded.emoji,
      label = excluded.label,
      note = excluded.note,
      photo_url = excluded.photo_url,
      updated_at = datetime('now')
  `).run(userId, moodDate, emoji, label, note, photoUrl);

  res.json(
    db
      .prepare('SELECT mood_date, emoji, label, note, photo_url FROM day_moods WHERE user_id = ? AND mood_date = ?')
      .get(userId, moodDate)
  );
});

app.delete('/api/day-moods/:date', requireAuth, (req: AuthenticatedRequest, res) => {
  const moodDate = cleanStr(req.params.date, 20);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(moodDate)) {
    res.status(400).json({ error: 'Invalid date format.' });
    return;
  }
  db.prepare('DELETE FROM day_moods WHERE user_id = ? AND mood_date = ?').run(req.user!.id, moodDate);
  res.json({ ok: true });
});

// -------------------- VITE / STATIC BOOTSTRAP --------------------

async function startServer() {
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
    console.log(`WORLD OF ME running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
