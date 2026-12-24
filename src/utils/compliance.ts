export type LegalTabId =
  | 'privacy'
  | 'terms'
  | 'refund'
  | 'cookies'
  | 'sdks'
  | 'business';

export const COOKIE_CONSENT_KEY = 'forma_cookie_consent_v1';
export const COOKIE_CONSENT_VERSION = 1;

export interface CookieConsentPreferences {
  version: number;
  essential: true;
  preferences: boolean;
  decidedAt: string;
}

export interface BusinessDetails {
  legalName: string;
  brandName: string;
  demoNotice: string;
  registeredAddress: string;
  supportEmail: string;
  privacyEmail: string;
  grievanceOfficer: string;
  gstinNote: string;
  jurisdiction: string;
  lastUpdated: string;
}

export const BUSINESS_DETAILS: BusinessDetails = {
  legalName: 'Forma Studio Design Pvt. Ltd. (Demo Storefront)',
  brandName: 'Forma',
  demoNotice:
    'Demonstration storefront — orders, payments, shipping timelines, GSTIN placeholder, and catalog ratings are simulated for showcase purposes.',
  registeredAddress:
    'Unit 4B, 12 Indiranagar 100 Feet Road, Bengaluru, Karnataka 560038, India (Demo Placeholder — replace before production launch)',
  supportEmail: 'support@forma.example',
  privacyEmail: 'privacy@forma.example',
  grievanceOfficer: 'Grievance Officer, Forma Studio Design (Demo)',
  gstinNote: 'Demo GSTIN placeholder — replace with registered GSTIN before commercial invoicing.',
  jurisdiction: 'Bengaluru, Karnataka, India',
  lastUpdated: 'December 2026',
};

export interface ThirdPartySdkDisclosure {
  name: string;
  category: string;
  purpose: string;
  dataShared: string;
  trackingOrAds: 'None' | 'Optional';
}

export const THIRD_PARTY_SDKS: ThirdPartySdkDisclosure[] = [
  {
    name: 'Firebase Web SDK & Firebase Admin SDK',
    category: 'Authentication',
    purpose: 'Google Sign-In authentication and server-side ID token verification.',
    dataShared: 'Email address, display name, and Firebase UID when Google Sign-In is chosen.',
    trackingOrAds: 'None',
  },
  {
    name: 'Cloud SQL PostgreSQL (pg + Drizzle ORM)',
    category: 'Database',
    purpose: 'Stores accounts, saved delivery addresses, orders, email preferences, and catalog data.',
    dataShared: 'Account profile, hashed password (scrypt), consent timestamps, shipping details, and orders.',
    trackingOrAds: 'None',
  },
  {
    name: 'Three.js',
    category: '3D Graphics',
    purpose: 'Renders interactive 360-degree product inspection models locally in the browser.',
    dataShared: 'None — runs strictly client-side with zero outbound calls.',
    trackingOrAds: 'None',
  },
  {
    name: 'Google Fonts (DM Sans & Fraunces)',
    category: 'Typography',
    purpose: 'Delivers open-licensed web fonts under the SIL Open Font License 1.1.',
    dataShared: 'Standard HTTP font request (IP address and browser user-agent) sent to fonts.googleapis.com / fonts.gstatic.com.',
    trackingOrAds: 'None',
  },
  {
    name: 'Lucide React',
    category: 'Icons',
    purpose: 'Open-source ISC-licensed UI icon components bundled into the app.',
    dataShared: 'None — bundled locally.',
    trackingOrAds: 'None',
  },
  {
    name: 'Resend API (optional server-side)',
    category: 'Transactional Email',
    purpose: 'Sends order confirmation receipts only if RESEND_API_KEY is configured by the operator.',
    dataShared: 'Customer email address and order receipt when enabled. Inactive by default.',
    trackingOrAds: 'Optional',
  },
  {
    name: '@google/genai (installed dependency)',
    category: 'Unused runtime dependency',
    purpose: 'Present in project dependencies; not called for storefront browsing, checkout, or analytics tracking.',
    dataShared: 'None during normal storefront use.',
    trackingOrAds: 'None',
  },
];

export interface LicenseDisclosure {
  asset: string;
  source: string;
  license: string;
  notes: string;
}

export const FONT_AND_MEDIA_LICENSES: LicenseDisclosure[] = [
  {
    asset: 'Fraunces (Display Serif)',
    source: 'Google Fonts',
    license: 'SIL Open Font License 1.1',
    notes: 'Free for commercial and personal web embedding; no font resale.',
  },
  {
    asset: 'DM Sans (UI & Body Sans)',
    source: 'Google Fonts',
    license: 'SIL Open Font License 1.1',
    notes: 'Free for commercial and personal web embedding; no font resale.',
  },
  {
    asset: 'Lucide Icons',
    source: 'lucide-react',
    license: 'ISC License',
    notes: 'Bundled locally as inline SVG components.',
  },
  {
    asset: 'Product & Studio Imagery',
    source: 'Forma Original Project Assets',
    license: 'Original generated / project-owned assets',
    notes: 'Stored under local /assets/ paths; no unlicensed stock photos or scraped third-party imagery.',
  },
];

export interface StorageDisclosureRow {
  name: string;
  type: 'localStorage' | 'In-memory' | 'Server DB';
  category: 'Essential' | 'Preferences';
  purpose: string;
  retention: string;
}

export const STORAGE_DISCLOSURES: StorageDisclosureRow[] = [
  {
    name: 'forma_cart_v1',
    type: 'localStorage',
    category: 'Essential',
    purpose: 'Keeps selected product IDs and quantities in your shopping bag across reloads.',
    retention: 'Until checkout or cleared in browser settings.',
  },
  {
    name: 'forma_cookie_consent_v1',
    type: 'localStorage',
    category: 'Essential',
    purpose: 'Remembers your cookie and storage consent choice so we do not re-prompt unnecessarily.',
    retention: 'Until updated via Cookie Settings or cleared.',
  },
  {
    name: 'Session token (email sign-in)',
    type: 'In-memory',
    purpose: 'Authenticates your API requests during the current browser tab session.',
    category: 'Essential',
    retention: 'Cleared on sign-out or page refresh.',
  },
  {
    name: 'Firebase Auth session',
    type: 'localStorage',
    category: 'Essential',
    purpose: 'Maintains Google Sign-In state when Remember me is enabled.',
    retention: 'Until sign-out or browser storage removal.',
  },
  {
    name: 'Optional studio preference & marketing opt-in',
    type: 'Server DB',
    category: 'Preferences',
    purpose: 'Tracks whether you explicitly opted in to optional studio email updates.',
    retention: 'Until unsubscribed or account deleted.',
  },
];

export function createCookieConsent(
  preferences: boolean,
  nowIso = new Date().toISOString()
): CookieConsentPreferences {
  return {
    version: COOKIE_CONSENT_VERSION,
    essential: true,
    preferences,
    decidedAt: nowIso,
  };
}

export function parseCookieConsent(
  raw: string | null | undefined
): CookieConsentPreferences | null {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const parsed = JSON.parse(raw) as Partial<CookieConsentPreferences>;
    if (
      parsed.version !== COOKIE_CONSENT_VERSION ||
      parsed.essential !== true ||
      typeof parsed.preferences !== 'boolean' ||
      typeof parsed.decidedAt !== 'string' ||
      !parsed.decidedAt
    ) {
      return null;
    }
    return {
      version: COOKIE_CONSENT_VERSION,
      essential: true,
      preferences: parsed.preferences,
      decidedAt: parsed.decidedAt,
    };
  } catch {
    return null;
  }
}

export function validateRegistrationConsents(input: {
  ageConfirmed: boolean;
  privacyAccepted: boolean;
}): { ok: true } | { ok: false; error: string } {
  if (!input.privacyAccepted) {
    return {
      ok: false,
      error: 'Please accept the Privacy Policy and Terms of Service to create an account.',
    };
  }
  if (!input.ageConfirmed) {
    return {
      ok: false,
      error:
        'Please confirm you are 18+ (or using this storefront with verifiable parental or guardian consent).',
    };
  }
  return { ok: true };
}

export function isSafeDeletionConfirmation(text: string): boolean {
  return text.trim() === 'DELETE';
}

export function escapeHtmlServer(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
