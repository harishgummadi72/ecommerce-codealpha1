import { useEffect, useState } from 'react';
import { Cookie, Settings2, X } from 'lucide-react';
import {
  type CookieConsentPreferences,
  type LegalTabId,
} from '../utils/compliance';

interface CookieConsentBannerProps {
  open: boolean;
  currentConsent: CookieConsentPreferences | null;
  onSaveConsent: (preferencesEnabled: boolean) => void;
  onOpenPolicy: (tab: LegalTabId) => void;
  onClose?: () => void;
}

export function CookieConsentBanner({
  open,
  currentConsent,
  onSaveConsent,
  onOpenPolicy,
  onClose,
}: CookieConsentBannerProps) {
  const [showPrefs, setShowPrefs] = useState(false);
  const [preferencesEnabled, setPreferencesEnabled] = useState(
    currentConsent?.preferences ?? false
  );

  useEffect(() => {
    setPreferencesEnabled(currentConsent?.preferences ?? false);
  }, [currentConsent, open]);

  useEffect(() => {
    if (!open || !currentConsent || !onClose) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, currentConsent, onClose]);

  if (!open) return null;

  return (
    <section
      role="region"
      aria-label="Cookie and storage consent"
      data-testid="cookie-consent-banner"
      className="fixed inset-x-0 bottom-0 z-[65] p-3 sm:p-5"
    >
      <div className="mx-auto max-w-4xl rounded-[22px] border border-[#FBF6EE]/25 bg-[#2B0710] p-5 text-[#FBF6EE] shadow-[0_24px_60px_rgba(0,0,0,0.75)] sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <Cookie
              className="mt-0.5 h-5 w-5 shrink-0 text-[#F3D8BE]"
              aria-hidden="true"
            />
            <div className="space-y-1.5">
              <h2 className="font-serif text-lg font-normal text-[#FBF6EE]">
                Cookie &amp; storage choices
              </h2>
              <p className="text-xs leading-relaxed text-[#E5D2C7]">
                We use only essential local storage for your shopping bag, login
                session, and this consent choice. Zero ad trackers or third-party
                analytics cookies are loaded. Read our{' '}
                <button
                  type="button"
                  onClick={() => onOpenPolicy('cookies')}
                  className="cursor-pointer font-semibold text-[#F3D8BE] underline underline-offset-2 hover:text-white"
                >
                  Cookie Policy
                </button>{' '}
                and{' '}
                <button
                  type="button"
                  onClick={() => onOpenPolicy('privacy')}
                  className="cursor-pointer font-semibold text-[#F3D8BE] underline underline-offset-2 hover:text-white"
                >
                  Privacy Policy
                </button>
                .
              </p>
            </div>
          </div>

          {currentConsent && onClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close cookie preferences"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#E5D2C7] hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {showPrefs ? (
          <div className="mt-4 space-y-3 rounded-2xl border border-[#FBF6EE]/15 bg-[#1C040A] p-4 text-xs">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-semibold text-[#FBF6EE]">
                  Essential storage (Always on)
                </p>
                <p className="mt-0.5 text-[#E5D2C7]">
                  Required for shopping bag items, sign-in session security, and saving
                  your cookie choice.
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-[#FBF6EE]/15 px-2.5 py-1 text-[11px] font-semibold text-[#F3D8BE]">
                Active
              </span>
            </div>

            <label className="flex cursor-pointer items-start justify-between gap-4 border-t border-[#FBF6EE]/12 pt-3">
              <div>
                <span className="font-semibold text-[#FBF6EE]">
                  Optional preferences
                </span>
                <p className="mt-0.5 text-[#E5D2C7]">
                  Allows remembering non-essential storefront preferences. Off by
                  default.
                </p>
              </div>
              <input
                type="checkbox"
                checked={preferencesEnabled}
                onChange={(e) => setPreferencesEnabled(e.target.checked)}
                className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-[#F3D8BE]"
              />
            </label>
          </div>
        ) : null}

        {/* Equal-weight Reject & Accept controls (no dark patterns) */}
        <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={() => setShowPrefs((prev) => !prev)}
            className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[#FBF6EE]/30 bg-transparent px-4 text-xs font-semibold text-[#FBF6EE] hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FBF6EE]"
          >
            <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{showPrefs ? 'Hide preferences' : 'Manage preferences'}</span>
          </button>

          {showPrefs ? (
            <button
              type="button"
              onClick={() => onSaveConsent(preferencesEnabled)}
              className="h-10 cursor-pointer rounded-full border border-[#FBF6EE]/45 bg-[#FDF9F3] px-5 text-xs font-semibold text-[#3B0A15] hover:bg-[#EFE2D1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FBF6EE]"
            >
              Save preferences
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onSaveConsent(false)}
                className="h-10 cursor-pointer rounded-full border border-[#FBF6EE]/45 bg-[#FDF9F3] px-5 text-xs font-semibold text-[#3B0A15] hover:bg-[#EFE2D1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FBF6EE]"
              >
                Reject non-essential
              </button>
              <button
                type="button"
                onClick={() => onSaveConsent(true)}
                className="h-10 cursor-pointer rounded-full border border-[#FBF6EE]/45 bg-[#FDF9F3] px-5 text-xs font-semibold text-[#3B0A15] hover:bg-[#EFE2D1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FBF6EE]"
              >
                Accept all
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
