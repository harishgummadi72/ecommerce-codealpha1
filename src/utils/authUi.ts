export type LampMode = 'violet' | 'vintage' | 'cyan' | 'crimson' | 'off';

export interface LampModeConfig {
  id: LampMode;
  label: string;
  caption: string;
  swatch: string;
  isOn: boolean;
  particleCount: number;
}

export const LAMP_MODES: LampModeConfig[] = [
  {
    id: 'off',
    label: 'Lights Out',
    caption: 'Pull the brass cord to light the room',
    swatch: '#52525B',
    isOn: false,
    particleCount: 10,
  },
  {
    id: 'vintage',
    label: 'Warm Amber',
    caption: 'Espresso studio · tungsten gold glow',
    swatch: '#F59E0B',
    isOn: true,
    particleCount: 40,
  },
  {
    id: 'cyan',
    label: 'Cyberpunk Cyan',
    caption: 'Midnight glass · electric aqua cone',
    swatch: '#22D3EE',
    isOn: true,
    particleCount: 46,
  },
  {
    id: 'violet',
    label: 'Electric Violet',
    caption: 'Obsidian room · neon violet beam',
    swatch: '#D946EF',
    isOn: true,
    particleCount: 42,
  },
  {
    id: 'crimson',
    label: 'Forma Crimson',
    caption: 'Signature burgundy · warm rose beam',
    swatch: '#F43F5E',
    isOn: true,
    particleCount: 40,
  },
];

export function nextLampMode(current: LampMode): LampMode {
  const index = LAMP_MODES.findIndex((mode) => mode.id === current);
  if (index === -1) return 'off';
  return LAMP_MODES[(index + 1) % LAMP_MODES.length].id;
}

export function getLampModeConfig(mode: LampMode): LampModeConfig {
  return LAMP_MODES.find((entry) => entry.id === mode) ?? LAMP_MODES[0];
}

export interface PasswordStrengthResult {
  score: 0 | 1 | 2 | 3 | 4;
  label: 'Empty' | 'Weak' | 'Fair' | 'Good' | 'Strong';
  checks: {
    minLength: boolean;
    hasLetter: boolean;
    hasNumber: boolean;
    hasUpperOrSymbol: boolean;
  };
}

export function evaluatePasswordStrength(
  password: string
): PasswordStrengthResult {
  const minLength = password.length >= 8;
  const hasLetter = /[a-z]/i.test(password);
  const hasNumber = /\d/.test(password);
  const hasUpperOrSymbol = /[A-Z]/.test(password) || /[^a-zA-Z0-9]/.test(password);

  if (password.length === 0) {
    return {
      score: 0,
      label: 'Empty',
      checks: { minLength, hasLetter, hasNumber, hasUpperOrSymbol },
    };
  }

  let points = 0;
  if (minLength) points += 1;
  if (hasLetter) points += 1;
  if (hasNumber) points += 1;
  if (hasUpperOrSymbol) points += 1;

  if (!minLength) {
    return {
      score: 1,
      label: 'Weak',
      checks: { minLength, hasLetter, hasNumber, hasUpperOrSymbol },
    };
  }

  const score = Math.min(4, Math.max(1, points)) as 1 | 2 | 3 | 4;
  const labels: Record<1 | 2 | 3 | 4, PasswordStrengthResult['label']> = {
    1: 'Weak',
    2: 'Fair',
    3: 'Good',
    4: 'Strong',
  };

  return {
    score,
    label: labels[score],
    checks: { minLength, hasLetter, hasNumber, hasUpperOrSymbol },
  };
}

export function mapFirebaseAuthError(error: unknown): string {
  if (
    error instanceof Error &&
    error.name === 'AuthApiError' &&
    error.message.trim()
  ) {
    return error.message;
  }

  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';

  switch (code) {
    case 'auth/operation-not-allowed':
      return 'Email & password sign-in is not enabled yet in Firebase Console. Please use Continue with Google right now.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'The email or password does not match an existing account.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/missing-email':
      return 'Please enter your email address first.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Please contact support.';
    case 'auth/weak-password':
      return 'Please choose a stronger password (at least 8 characters).';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before finishing.';
    case 'auth/popup-blocked':
      return 'Google sign-in popup was blocked by your browser. Please allow popups for this site and try again.';
    case 'auth/cancelled-popup-request':
      return 'Another sign-in window is already open. Please close it and try again.';
    case 'auth/unauthorized-domain': {
      const host =
        typeof window !== 'undefined' && window.location?.hostname
          ? ` ("${window.location.hostname}")`
          : '';
      return `This domain${host} is not authorized for Google Sign-In yet. Add it in Firebase Console → Authentication → Settings → Authorized domains.`;
    }
    case 'auth/configuration-not-found':
      return 'Google Sign-In is not configured yet in Firebase Authentication. Please enable it in Firebase Console.';
    case 'auth/network-request-failed':
      return 'Network issue while signing in. Please check your connection.';
    default:
      return code
        ? `Could not complete sign-in (${code}). Please try again.`
        : 'Could not complete sign-in right now. Please try again.';
  }
}
