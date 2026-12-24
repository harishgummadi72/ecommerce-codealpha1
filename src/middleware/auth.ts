import type { Request, Response, NextFunction } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';
import {
  isLocalSessionToken,
  verifySessionToken,
} from '../lib/local-auth.ts';

export interface AuthenticatedPrincipal {
  uid: string;
  email: string;
  name: string;
  provider: 'google' | 'password';
}

export interface AuthRequest extends Request {
  user?: AuthenticatedPrincipal;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }

  if (isLocalSessionToken(token)) {
    const payload = verifySessionToken(token);
    if (!payload) {
      res.status(401).json({ error: 'Your session expired. Please sign in again.' });
      return;
    }
    req.user = {
      uid: payload.uid,
      email: payload.email,
      name: payload.name,
      provider: 'password',
    };
    next();
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = {
      uid: decoded.uid,
      email: decoded.email ?? '',
      name: typeof decoded.name === 'string' ? decoded.name : '',
      provider: 'google',
    };
    next();
    return;
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({ error: 'Your session expired. Please sign in again.' });
    return;
  }
};
