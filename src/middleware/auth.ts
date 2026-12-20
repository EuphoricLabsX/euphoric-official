import type { NextFunction, Request, Response } from 'express';
import { count, eq } from 'drizzle-orm';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';
import { adminAuth } from '../lib/firebase-admin.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  dbUser?: {
    id: number;
    uid: string;
    email: string;
    displayName: string;
    role: string;
  };
}

function getAllowedAdminEmails(): string[] {
  const raw = process.env['ADMIN_EMAILS'] ?? '';
  return raw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

async function resolveUserRole(
  uid: string,
  email: string,
  displayName: string,
) {
  const normalizedEmail = email.trim().toLowerCase();
  const allowedEmails = getAllowedAdminEmails();
  const isEnvAdmin =
    normalizedEmail.length > 0 && allowedEmails.includes(normalizedEmail);

  const existingRows = await db
    .select()
    .from(users)
    .where(eq(users.uid, uid))
    .limit(1);

  if (existingRows.length > 0) {
    const existing = existingRows[0];
    const nextRole = isEnvAdmin ? 'admin' : existing.role;
    if (
      nextRole !== existing.role ||
      existing.email !== email ||
      existing.displayName !== displayName
    ) {
      const updated = await db
        .update(users)
        .set({ role: nextRole, email, displayName })
        .where(eq(users.uid, uid))
        .returning();
      return updated[0];
    }
    return existing;
  }

  // First-run bootstrap: if ADMIN_EMAILS is unset and no admin exists yet,
  // atomically grant admin to the first verified Google user.
  const adminCountRows = await db
    .select({ value: count() })
    .from(users)
    .where(eq(users.role, 'admin'));
  const hasAnyAdmin = Number(adminCountRows[0]?.value ?? 0) > 0;
  const shouldBeAdmin = isEnvAdmin || (allowedEmails.length === 0 && !hasAnyAdmin);

  const inserted = await db
    .insert(users)
    .values({
      uid,
      email,
      displayName,
      role: shouldBeAdmin ? 'admin' : 'viewer',
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: { email, displayName },
    })
    .returning();

  return inserted[0];
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing authentication token.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Empty token.' });
    return;
  }

  let decoded: DecodedIdToken;
  try {
    decoded = await adminAuth.verifyIdToken(token);
  } catch (error) {
    const code = (error as { code?: string } | null)?.code ?? 'invalid-token';
    console.error('Firebase token verification error:', code, error);
    res.status(401).json({
      error: `Session verification failed (${code}). Please refresh or sign in again.`,
    });
    return;
  }

  req.user = decoded;

  try {
    const dbUser = await resolveUserRole(
      decoded.uid,
      decoded.email ?? '',
      typeof decoded.name === 'string' ? decoded.name : '',
    );
    req.dbUser = dbUser;
    next();
  } catch (error) {
    console.error('Database user sync error:', error);
    res.status(500).json({
      error: 'Could not verify your administrator profile in the database. Please try again.',
    });
  }
};

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  await requireAuth(req, res, () => {
    if (!req.dbUser || req.dbUser.role !== 'admin') {
      res.status(403).json({
        error: 'Forbidden: This account does not have administrator permissions.',
      });
      return;
    }
    next();
  });
};
