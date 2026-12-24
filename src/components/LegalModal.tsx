import { useEffect } from 'react';
import {
  Building2,
  Cookie,
  FileText,
  RotateCcw,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  BUSINESS_DETAILS,
  FONT_AND_MEDIA_LICENSES,
  STORAGE_DISCLOSURES,
  THIRD_PARTY_SDKS,
  type LegalTabId,
} from '../utils/compliance';

interface LegalModalProps {
  open: boolean;
  activeTab: LegalTabId;
  onTabChange: (tab: LegalTabId) => void;
  onClose: () => void;
  onOpenCookieSettings: () => void;
  onOpenDataControls?: () => void;
  isSignedIn?: boolean;
}

const TABS: Array<{ id: LegalTabId; label: string; icon: typeof ShieldCheck }> = [
  { id: 'privacy', label: 'Privacy Policy', icon: ShieldCheck },
  { id: 'terms', label: 'Terms of Service', icon: FileText },
  { id: 'refund', label: 'Refund Policy', icon: RotateCcw },
  { id: 'cookies', label: 'Cookie Policy', icon: Cookie },
  { id: 'sdks', label: 'SDKs & Licenses', icon: FileText },
  { id: 'business', label: 'Business & Data', icon: Building2 },
];

export function LegalModal({
  open,
  activeTab,
  onTabChange,
  onClose,
  onOpenCookieSettings,
  onOpenDataControls,
  isSignedIn = false,
}: LegalModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#180408]/85 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-[24px] bg-[#FDF9F3] text-[#2B0A11] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#E3D4C6] bg-[#F5ECE0] px-6 py-5 sm:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#6E1426]">
              Policies, Trust &amp; Transparency
            </p>
            <h2
              id="legal-modal-title"
              className="mt-1 font-serif text-2xl font-normal text-[#3B0A15] sm:text-3xl"
            >
              Forma Legal Center
            </h2>
            <p className="mt-1 text-xs text-[#5D3B41]">
              Last updated {BUSINESS_DETAILS.lastUpdated} · {BUSINESS_DETAILS.demoNotice}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close legal center"
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#FDF9F3] text-[#4A0E1B] hover:bg-[#E3D4C6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E1426]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Legal and compliance documents"
          className="flex gap-1.5 overflow-x-auto border-b border-[#E3D4C6] bg-[#FBF6EE] px-4 py-3 sm:px-8"
        >
          {TABS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onTabChange(item.id)}
                className={`inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4A0E1B] ${
                  active
                    ? 'bg-[#4A0E1B] text-[#FBF6EE]'
                    : 'border border-[#D4BFAC] bg-white text-[#4A0E1B] hover:bg-[#F2E8DB]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6 text-sm leading-relaxed text-[#3E1F25] sm:px-8">
          {activeTab === 'privacy' && (
            <div className="space-y-5">
              <section className="space-y-2">
                <h3 className="font-serif text-xl text-[#4A0E1B]">
                  1. Data Minimization — What We Collect
                </h3>
                <p>
                  Forma collects only the minimum information required to operate
                  your account and fulfill orders. We do <strong>not</strong> ask for
                  dates of birth, government IDs, gender, or behavioral ad profiles.
                </p>
                <ul className="list-disc space-y-1 pl-5 text-[13.5px]">
                  <li>
                    <strong>Account data:</strong> Name, email address, sign-in method,
                    and salted <code>scrypt</code> password hash (never plain text).
                  </li>
                  <li>
                    <strong>Consent timestamps:</strong> When you confirm age eligibility,
                    accept policies, or opt in/out of optional studio emails.
                  </li>
                  <li>
                    <strong>Order &amp; delivery data:</strong> Recipient name, phone,
                    postal address, items ordered, and simulated payment method label.
                  </li>
                  <li>
                    <strong>Shopping bag &amp; consent choice:</strong> Stored locally in
                    your browser only (no advertising cookies).
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h3 className="font-serif text-xl text-[#4A0E1B]">
                  2. How We Use Your Data &amp; Zero Ad Tracking
                </h3>
                <p>
                  Data is used solely to authenticate your session, save your
                  addresses, display order history, generate confirmation receipts,
                  and send optional studio notes only if you explicitly opt in. We do
                  not sell personal data or load third-party ad pixels.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-serif text-xl text-[#4A0E1B]">
                  3. Children&apos;s Data &amp; Age Consent
                </h3>
                <p>
                  Forma is intended for adults aged <strong>18 and older</strong>.
                  Creating an account requires confirming you are 18+ or acting with
                  verifiable parental or legal guardian consent. If you believe a child
                  has submitted personal data without consent, email{' '}
                  <strong>{BUSINESS_DETAILS.privacyEmail}</strong> and we will remove
                  the account and associated data promptly.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-serif text-xl text-[#4A0E1B]">
                  4. Email Preferences &amp; Unsubscribe
                </h3>
                <p>
                  Optional marketing emails are unchecked by default. Every order
                  confirmation email includes a signed one-click{' '}
                  <strong>Unsubscribe</strong> link that immediately opts you out, and
                  you can update preferences anytime inside Account → Profile.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-serif text-xl text-[#4A0E1B]">
                  5. Your Rights (Export &amp; Erasure)
                </h3>
                <p>
                  You can download a complete JSON copy of your account, saved
                  addresses, and order history, or permanently erase your account and
                  all linked records directly from <strong>Account → Profile</strong>.
                </p>
              </section>
            </div>
          )}

          {activeTab === 'terms' && (
            <div className="space-y-5">
              <section className="space-y-2">
                <h3 className="font-serif text-xl text-[#4A0E1B]">
                  1. Demonstration Storefront Scope
                </h3>
                <p>
                  {BUSINESS_DETAILS.legalName} operates as an interactive storefront
                  demonstration. Checkout flows, payment selections (UPI, Card, Cash
                  on Delivery), shipping timelines, and indicative bank/EMI labels are
                  simulated — no real charges are processed.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-serif text-xl text-[#4A0E1B]">
                  2. Transparent Pricing &amp; No Hidden Fees
                </h3>
                <p>
                  Displayed product prices are inclusive of applicable taxes (GST
                  inclusive note). Shipping is flat ₹499 for orders under ₹15,000 and
                  complimentary at ₹15,000 or above. No surprise convenience fees or
                  pre-checked add-ons are added at checkout.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-serif text-xl text-[#4A0E1B]">
                  3. Sample Catalog Ratings &amp; Offers
                </h3>
                <p>
                  Star ratings shown on storefront cards are labeled as{' '}
                  <strong>sample catalog ratings</strong> for demonstration and do not
                  represent verified third-party customer reviews. Offer cards labeled
                  as illustrative do not trigger external bank charges or EMIs.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-serif text-xl text-[#4A0E1B]">
                  4. Account Responsibility &amp; Governing Law
                </h3>
                <p>
                  Keep your password confidential and ensure delivery details are
                  accurate. These terms are governed by the laws of India, with
                  jurisdiction in {BUSINESS_DETAILS.jurisdiction}.
                </p>
              </section>
            </div>
          )}

          {activeTab === 'refund' && (
            <div className="space-y-5">
              <section className="space-y-2">
                <h3 className="font-serif text-xl text-[#4A0E1B]">
                  7-Day Replacement &amp; Refund Policy (Demo Terms)
                </h3>
                <p>
                  In this demo storefront, no real funds are collected. For a live
                  production deployment, the following standard terms apply:
                </p>
                <ul className="list-disc space-y-1.5 pl-5 text-[13.5px]">
                  <li>
                    <strong>Damaged or defective items:</strong> Request a free
                    replacement or full refund within 7 calendar days of delivery with
                    unboxing photos.
                  </li>
                  <li>
                    <strong>Unopened returns:</strong> Eligible within 7 days of
                    delivery in original packaging with accessories intact.
                  </li>
                  <li>
                    <strong>Cancellations &amp; address edits:</strong> Delivery
                    addresses can be changed inside <em>Your Orders</em> until the
                    shipment moves to out-for-delivery.
                  </li>
                  <li>
                    <strong>Refund timeline:</strong> Approved refunds return to the
                    original payment method within 5–7 business days with zero hidden
                    restocking fee.
                  </li>
                </ul>
              </section>
              <p className="rounded-xl border border-[#E3D4C6] bg-[#FBF6EE] p-4 text-xs text-[#5D3B41]">
                To submit a refund or support inquiry, contact{' '}
                <strong>{BUSINESS_DETAILS.supportEmail}</strong> with your order
                reference number.
              </p>
            </div>
          )}

          {activeTab === 'cookies' && (
            <div className="space-y-5">
              <p>
                Forma uses minimal browser storage and does <strong>not</strong> run
                third-party advertising cookies, cross-site pixels, or behavioral
                analytics trackers. You can accept or reject non-essential preferences
                with equal ease at any time.
              </p>

              <div className="overflow-x-auto rounded-2xl border border-[#E3D4C6]">
                <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                  <thead className="bg-[#F5ECE0] text-[#3B0A15]">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Storage / Cookie</th>
                      <th className="px-4 py-3 font-semibold">Type</th>
                      <th className="px-4 py-3 font-semibold">Category</th>
                      <th className="px-4 py-3 font-semibold">Purpose &amp; Retention</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E3D4C6] bg-white">
                    {STORAGE_DISCLOSURES.map((row) => (
                      <tr key={row.name}>
                        <td className="px-4 py-3 font-medium text-[#2B0A11]">
                          {row.name}
                        </td>
                        <td className="px-4 py-3 text-[#5D3B41]">{row.type}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              row.category === 'Essential'
                                ? 'bg-[#4A0E1B]/10 text-[#4A0E1B]'
                                : 'bg-[#2F5D3A]/12 text-[#2F5D3A]'
                            }`}
                          >
                            {row.category}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-[#3E1F25]">
                          {row.purpose}{' '}
                          <span className="text-[#5D3B41]">({row.retention})</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCookieSettings();
                }}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-[#4A0E1B] px-5 text-xs font-semibold text-[#FBF6EE] hover:bg-[#6E1426]"
              >
                <Cookie className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Manage Cookie Preferences</span>
              </button>
            </div>
          )}

          {activeTab === 'sdks' && (
            <div className="space-y-6">
              <section className="space-y-3">
                <h3 className="font-serif text-xl text-[#4A0E1B]">
                  Third-Party SDK &amp; Service Audit
                </h3>
                <p className="text-[13.5px]">
                  Every installed runtime package and external endpoint used by Forma
                  is listed below. There are zero ad networks, session-replay scripts,
                  or analytics pixels installed.
                </p>
                <div className="overflow-x-auto rounded-2xl border border-[#E3D4C6]">
                  <table className="w-full min-w-[560px] border-collapse text-left text-xs">
                    <thead className="bg-[#F5ECE0] text-[#3B0A15]">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Service / SDK</th>
                        <th className="px-4 py-3 font-semibold">Category</th>
                        <th className="px-4 py-3 font-semibold">Data Shared</th>
                        <th className="px-4 py-3 font-semibold">Ads / Tracking</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E3D4C6] bg-white">
                      {THIRD_PARTY_SDKS.map((sdk) => (
                        <tr key={sdk.name}>
                          <td className="px-4 py-3 font-semibold text-[#2B0A11]">
                            {sdk.name}
                          </td>
                          <td className="px-4 py-3 text-[#5D3B41]">{sdk.category}</td>
                          <td className="px-4 py-3 text-[#3E1F25]">
                            <p>{sdk.purpose}</p>
                            <p className="mt-0.5 text-[11px] text-[#5D3B41]">
                              {sdk.dataShared}
                            </p>
                          </td>
                          <td className="px-4 py-3 font-semibold text-[#2F5D3A]">
                            {sdk.trackingOrAds}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="space-y-3">
                <h3 className="font-serif text-xl text-[#4A0E1B]">
                  Licensed Fonts &amp; Media Assets
                </h3>
                <div className="overflow-x-auto rounded-2xl border border-[#E3D4C6]">
                  <table className="w-full min-w-[520px] border-collapse text-left text-xs">
                    <thead className="bg-[#F5ECE0] text-[#3B0A15]">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Asset</th>
                        <th className="px-4 py-3 font-semibold">Source</th>
                        <th className="px-4 py-3 font-semibold">License</th>
                        <th className="px-4 py-3 font-semibold">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E3D4C6] bg-white">
                      {FONT_AND_MEDIA_LICENSES.map((item) => (
                        <tr key={item.asset}>
                          <td className="px-4 py-3 font-semibold text-[#2B0A11]">
                            {item.asset}
                          </td>
                          <td className="px-4 py-3 text-[#5D3B41]">{item.source}</td>
                          <td className="px-4 py-3 font-medium text-[#4A0E1B]">
                            {item.license}
                          </td>
                          <td className="px-4 py-3 text-[#3E1F25]">{item.notes}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {activeTab === 'business' && (
            <div className="space-y-6">
              <section className="space-y-3">
                <h3 className="font-serif text-xl text-[#4A0E1B]">
                  Business Details (Demo Entity)
                </h3>
                <dl className="divide-y divide-[#E3D4C6] rounded-2xl border border-[#E3D4C6] bg-white px-5 text-[13px]">
                  <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row">
                    <dt className="font-semibold text-[#4A0E1B]">Legal Name</dt>
                    <dd className="text-[#2B0A11]">{BUSINESS_DETAILS.legalName}</dd>
                  </div>
                  <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row">
                    <dt className="font-semibold text-[#4A0E1B]">Registered Office</dt>
                    <dd className="max-w-md text-left text-[#3E1F25] sm:text-right">
                      {BUSINESS_DETAILS.registeredAddress}
                    </dd>
                  </div>
                  <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row">
                    <dt className="font-semibold text-[#4A0E1B]">Customer Support</dt>
                    <dd className="text-[#2B0A11]">{BUSINESS_DETAILS.supportEmail}</dd>
                  </div>
                  <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row">
                    <dt className="font-semibold text-[#4A0E1B]">Privacy &amp; Grievance</dt>
                    <dd className="text-left text-[#2B0A11] sm:text-right">
                      {BUSINESS_DETAILS.grievanceOfficer} · {BUSINESS_DETAILS.privacyEmail}
                    </dd>
                  </div>
                  <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row">
                    <dt className="font-semibold text-[#4A0E1B]">Tax Registration</dt>
                    <dd className="max-w-md text-left text-[#5D3B41] sm:text-right">
                      {BUSINESS_DETAILS.gstinNote}
                    </dd>
                  </div>
                </dl>
              </section>

              <section className="space-y-3 rounded-2xl border border-[#6E1426]/20 bg-[#FBF6EE] p-5">
                <h3 className="flex items-center gap-2 font-serif text-xl text-[#4A0E1B]">
                  <Trash2 className="h-5 w-5 text-[#6E1426]" aria-hidden="true" />
                  <span>Data Export &amp; Deletion Requests</span>
                </h3>
                <p className="text-[13.5px] text-[#3E1F25]">
                  Signed-in users can instantly download all stored account data as
                  JSON or permanently delete their account (erasing profile, saved
                  addresses, orders, and order items) inside{' '}
                  <strong>Account → Profile → Privacy &amp; Data Controls</strong>.
                </p>
                <p className="text-xs text-[#5D3B41]">
                  You may also email <strong>{BUSINESS_DETAILS.privacyEmail}</strong>{' '}
                  from your registered address for manual deletion requests.
                </p>
                {isSignedIn && onOpenDataControls ? (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenDataControls();
                    }}
                    className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-[#6E1426] px-5 text-xs font-semibold text-[#FBF6EE] hover:bg-[#4A0E1B]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Open Privacy &amp; Data Controls</span>
                  </button>
                ) : null}
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
