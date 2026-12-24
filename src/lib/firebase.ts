import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export interface AppUser {
  uid: string;
  email: string;
  displayName: string;
  provider: 'google' | 'password';
  marketingOptIn?: boolean;
  ageConfirmedAt?: string | null;
  privacyAcceptedAt?: string | null;
  unsubscribedAt?: string | null;
}

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleAuthProvider = new GoogleAuthProvider();

// Keep custom email/password session token strictly in memory (never localStorage).
let localSessionToken: string | null = null;

export class AuthApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthApiError';
  }
}

async function applyAuthPersistence(rememberMe: boolean) {
  try {
    await setPersistence(
      auth,
      rememberMe ? browserLocalPersistence : browserSessionPersistence
    );
  } catch {
    // Embedded iframe browsers may restrict persistence switching; continue with default.
  }
}

export async function signInWithGoogle(rememberMe = true): Promise<AppUser> {
  await applyAuthPersistence(rememberMe);
  const credential = await signInWithPopup(auth, googleAuthProvider);
  localSessionToken = null;
  return {
    uid: credential.user.uid,
    email: credential.user.email ?? '',
    displayName: credential.user.displayName ?? '',
    provider: 'google',
  };
}

export async function signInWithEmail(
  email: string,
  password: string,
  rememberMe = true
): Promise<AppUser> {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: email.trim(), password, rememberMe }),
  });
  const payload = (await response.json().catch(() => ({}))) as {
    token?: string;
    user?: AppUser;
    error?: string;
  };
  if (!response.ok || !payload.token || !payload.user) {
    if (response.status === 404 || response.status === 405) {
      throw new AuthApiError(
        'Email sign-in API is not deployed on this host yet. Please use Continue with Google or deploy the backend server.'
      );
    }
    throw new AuthApiError(
      payload.error || 'The email or password does not match an existing account.'
    );
  }
  localSessionToken = payload.token;
  return payload.user;
}

export async function registerWithEmail(
  name: string,
  email: string,
  password: string,
  rememberMe = true,
  consents?: {
    ageConfirmed: boolean;
    privacyAccepted: boolean;
    marketingOptIn?: boolean;
  }
): Promise<AppUser> {
  const response = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: name.trim(),
      email: email.trim(),
      password,
      rememberMe,
      ageConfirmed: consents?.ageConfirmed === true,
      privacyAccepted: consents?.privacyAccepted === true,
      marketingOptIn: consents?.marketingOptIn === true,
    }),
  });
  const payload = (await response.json().catch(() => ({}))) as {
    token?: string;
    user?: AppUser;
    error?: string;
  };
  if (!response.ok || !payload.token || !payload.user) {
    if (response.status === 404 || response.status === 405) {
      throw new AuthApiError(
        'Account registration API is not deployed on this host yet. Please use Continue with Google or deploy the backend server.'
      );
    }
    throw new AuthApiError(
      payload.error || 'Unable to create your account right now.'
    );
  }
  localSessionToken = payload.token;
  return payload.user;
}

export async function resetPasswordWithEmail(email: string): Promise<void> {
  const response = await fetch('/api/auth/forgot-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: email.trim() }),
  });
  const payload = (await response.json().catch(() => ({}))) as {
    error?: string;
  };
  if (!response.ok) {
    throw new AuthApiError(
      payload.error || 'Password reset is not available right now.'
    );
  }
}

export async function logOut(): Promise<void> {
  localSessionToken = null;
  if (auth.currentUser) {
    await signOut(auth);
  }
}

export async function authFetch(
  input: string,
  init: RequestInit = {}
): Promise<Response> {
  let token = localSessionToken;
  if (!token) {
    await auth.authStateReady();
    const user = auth.currentUser;
    if (!user) {
      throw new Error('User must be signed in.');
    }
    token = await user.getIdToken();
  }
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(input, { ...init, headers });
}
