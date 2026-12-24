import { useState, type FormEvent } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import type { ProductCategory } from '../data/products';
import { validateEmail } from '../utils/catalog';
import { BUSINESS_DETAILS, type LegalTabId } from '../utils/compliance';

interface FooterProps {
  onSelectCategory: (category: 'All' | ProductCategory) => void;
  onScrollTo: (sectionId: string) => void;
  onOpenAccount: () => void;
  onReplayIntro: () => void;
  onOpenLegal: (tab: LegalTabId) => void;
  onOpenCookieSettings: () => void;
}

export function Footer({
  onSelectCategory,
  onScrollTo,
  onOpenAccount,
  onReplayIntro,
  onOpenLegal,
  onOpenCookieSettings,
}: FooterProps) {
  const [email, setEmail] = useState('');
  const [consentChecked, setConsentChecked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [subscribed, setSubscribed] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!validateEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!consentChecked) {
      setError('Please tick the box to consent to occasional studio emails.');
      return;
    }
    setError(null);
    setSubscribed(true);
    setEmail('');
    setConsentChecked(false);
  };

  const navigateCategory = (cat: 'All' | ProductCategory) => {
    onSelectCategory(cat);
    onScrollTo('collection');
  };

  return (
    <footer className="border-t border-[#FBF6EE]/12 bg-[#330711] text-[#FBF6EE]">
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:px-10 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-12">
          {/* Brand summary & Business Details */}
          <div className="space-y-4 lg:col-span-4">
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="font-serif text-[28px] font-medium tracking-[-0.02em] text-[#FBF6EE]"
            >
              Forma
            </a>
            <p className="max-w-xs text-sm leading-[1.7] text-[#E5D2C7]">
              Small-batch audio equipment and tactile desk accessories crafted
              to bring calm focus to everyday spaces.
            </p>
            <address className="space-y-1 not-italic text-xs leading-relaxed text-[#E5D2C7]">
              <p className="font-semibold text-[#FBF6EE]">
                {BUSINESS_DETAILS.legalName}
              </p>
              <p>{BUSINESS_DETAILS.registeredAddress}</p>
              <p>
                Support: {BUSINESS_DETAILS.supportEmail} · Privacy:{' '}
                {BUSINESS_DETAILS.privacyEmail}
              </p>
              <p className="text-[#D8C1B4]">{BUSINESS_DETAILS.gstinNote}</p>
            </address>
          </div>

          {/* Navigation columns */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-4">
            <div className="space-y-3">
              <h3 className="text-xs font-semibold tracking-[0.05em] text-[#F3D8BE]">
                Catalog
              </h3>
              <ul className="space-y-2.5 text-sm text-[#E5D2C7]">
                <li>
                  <button
                    type="button"
                    onClick={() => navigateCategory('All')}
                    className="cursor-pointer transition-colors hover:text-[#FBF6EE]"
                  >
                    All objects
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigateCategory('Audio')}
                    className="cursor-pointer transition-colors hover:text-[#FBF6EE]"
                  >
                    Audio
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigateCategory('Lighting')}
                    className="cursor-pointer transition-colors hover:text-[#FBF6EE]"
                  >
                    Lighting
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigateCategory('Desk Objects')}
                    className="cursor-pointer transition-colors hover:text-[#FBF6EE]"
                  >
                    Desk objects
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-semibold tracking-[0.05em] text-[#F3D8BE]">
                Studio
              </h3>
              <ul className="space-y-2.5 text-sm text-[#E5D2C7]">
                <li>
                  <button
                    type="button"
                    onClick={() => onScrollTo('craft')}
                    className="cursor-pointer transition-colors hover:text-[#FBF6EE]"
                  >
                    Materials &amp; care
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenAccount}
                    className="cursor-pointer transition-colors hover:text-[#FBF6EE]"
                  >
                    Account &amp; data
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onReplayIntro}
                    className="cursor-pointer transition-colors hover:text-[#FBF6EE]"
                  >
                    Opening showcase
                  </button>
                </li>
              </ul>
            </div>

            <div className="col-span-2 space-y-3 sm:col-span-1">
              <h3 className="text-xs font-semibold tracking-[0.05em] text-[#F3D8BE]">
                Policies &amp; Trust
              </h3>
              <ul className="space-y-2 text-xs text-[#E5D2C7]">
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenLegal('privacy')}
                    className="cursor-pointer text-left transition-colors hover:text-[#FBF6EE]"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenLegal('terms')}
                    className="cursor-pointer text-left transition-colors hover:text-[#FBF6EE]"
                  >
                    Terms of Service
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenLegal('refund')}
                    className="cursor-pointer text-left transition-colors hover:text-[#FBF6EE]"
                  >
                    Refund Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenLegal('cookies')}
                    className="cursor-pointer text-left transition-colors hover:text-[#FBF6EE]"
                  >
                    Cookie Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenCookieSettings}
                    className="cursor-pointer text-left transition-colors hover:text-[#FBF6EE]"
                  >
                    Cookie Settings
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenLegal('sdks')}
                    className="cursor-pointer text-left transition-colors hover:text-[#FBF6EE]"
                  >
                    SDKs &amp; Licenses
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenLegal('business')}
                    className="cursor-pointer text-left transition-colors hover:text-[#FBF6EE]"
                  >
                    Business &amp; Data
                  </button>
                </li>
              </ul>
            </div>
          </div>

          {/* Newsletter with explicit unchecked consent */}
          <div className="space-y-4 lg:col-span-4">
            <h3 className="font-serif text-xl font-medium text-[#FBF6EE]">
              Studio notes
            </h3>
            <p className="text-sm leading-relaxed text-[#E5D2C7]">
              Occasional letters announcing new workshop runs and listening
              guides. Optional — unsubscribe anytime with one click.
            </p>

            {subscribed ? (
              <div
                role="status"
                className="flex items-center gap-2 rounded-xl border border-[#FBF6EE]/20 bg-[#4A0E1B] px-4 py-3 text-sm text-[#FBF6EE]"
              >
                <Check className="h-4 w-4 shrink-0 text-[#F3D8BE]" aria-hidden="true" />
                <span>
                  Your opt-in preference was recorded locally for this demo. You can
                  manage email preferences anytime in Account → Profile.
                </span>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-3">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <label htmlFor="newsletter-email" className="sr-only">
                    Email address (required for newsletter)
                  </label>
                  <input
                    id="newsletter-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="you@example.com"
                    className="h-11 flex-1 rounded-full border border-[#FBF6EE]/30 bg-[#4A0E1B] px-4 text-sm text-[#FBF6EE] placeholder:text-[#D8C1B4] focus:border-[#FBF6EE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FBF6EE]/40"
                  />
                  <button
                    type="submit"
                    className="inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#FBF6EE] px-5 text-sm font-medium text-[#4A0E1B] whitespace-nowrap transition-colors hover:bg-[#EFE2D1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FBF6EE]"
                  >
                    <span>Subscribe</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-[#E5D2C7]">
                  <input
                    type="checkbox"
                    checked={consentChecked}
                    onChange={(e) => {
                      setConsentChecked(e.target.checked);
                      if (error) setError(null);
                    }}
                    className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[#F3D8BE]"
                  />
                  <span>
                    I consent to receive optional Forma studio emails. I can
                    unsubscribe anytime via the email footer or Account settings.
                  </span>
                </label>

                {error ? (
                  <p role="alert" className="px-1 text-xs font-medium text-[#F3D8BE]">
                    {error}
                  </p>
                ) : null}
              </form>
            )}
          </div>
        </div>

        <div className="mt-14 flex flex-col justify-between gap-3 border-t border-[#FBF6EE]/15 pt-6 text-xs text-[#E5D2C7] sm:flex-row sm:items-center">
          <p>© 2026 {BUSINESS_DETAILS.legalName}.</p>
          <p>Demo storefront · Tax-inclusive prices · No hidden fees</p>
        </div>
      </div>
    </footer>
  );
}

