import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { getDb } from './db.ts';

const SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export interface AuthenticatedRequest extends Request {
  user?: {
    id: number;
    username: string;
    display_name: string;
  };
  sessionTokenHash?: string;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  if (!salt || !originalHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, 'hex');
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function createSession(userId: number): string {
  const db = getDb();
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS).toISOString();

  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(new Date().toISOString());
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(
    tokenHash,
    userId,
    expiresAt
  );

  return rawToken;
}

export function deleteSession(rawToken: string): void {
  const db = getDb();
  const tokenHash = hashToken(rawToken);
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
}

export function hasOwnerAccount(): boolean {
  if (process.env.OWNER_PASSWORD && process.env.OWNER_PASSWORD.trim().length > 0) {
    return true;
  }
  const db = getDb();
  const row = db.prepare('SELECT id FROM users LIMIT 1').get();
  return Boolean(row);
}

export function getOrEnsureEnvOwner(
  usernameInput?: string
): { id: number; username: string; display_name: string } | null {
  const envPass = process.env.OWNER_PASSWORD?.trim();
  if (!envPass) return null;
  const db = getDb();
  const existing = db.prepare('SELECT id, username, display_name FROM users ORDER BY id ASC LIMIT 1').get() as
    | { id: number; username: string; display_name: string }
    | undefined;
  if (existing) {
    return existing;
  }
  const displayName = (usernameInput || 'Clara').trim() || 'Clara';
  const uname = displayName.toLowerCase();
  const result = db.prepare('INSERT INTO users (username, display_name, password_hash) VALUES (?, ?, ?)').run(
    uname,
    displayName,
    hashPassword(envPass)
  );
  return { id: Number(result.lastInsertRowid), username: uname, display_name: displayName };
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Please sign in to open your scrapbook.' });
    return;
  }

  const rawToken = authHeader.slice('Bearer '.length).trim();
  if (!rawToken) {
    res.status(401).json({ error: 'Invalid session token.' });
    return;
  }

  const tokenHash = hashToken(rawToken);
  const db = getDb();
  const sessionRow = db
    .prepare(
      `SELECT s.token_hash, s.expires_at, u.id AS user_id, u.username, u.display_name
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash) as
    | { token_hash: string; expires_at: string; user_id: number; username: string; display_name: string }
    | undefined;

  if (!sessionRow) {
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }

  if (new Date(sessionRow.expires_at).getTime() < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }

  req.user = {
    id: sessionRow.user_id,
    username: sessionRow.username,
    display_name: sessionRow.display_name || sessionRow.username,
  };
  req.sessionTokenHash = tokenHash;
  next();
}
