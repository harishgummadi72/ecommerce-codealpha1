import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  CreditCard,
  Loader2,
  Mail,
  MapPin,
  Smartphone,
  Truck,
  X,
} from 'lucide-react';
import type { Product } from '../data/products';
import {
  calculateCartTotals,
  formatCurrencyExact,
  type CartItem,
} from '../utils/catalog';
import {
  PAYMENT_METHOD_LABELS,
  validateDeliveryDetails,
  type PaymentMethod,
} from '../utils/orders';
import type { OrderRecord, SavedAddress } from '../types/orders';
import { authFetch, type AppUser } from '../lib/firebase';
import { type LegalTabId } from '../utils/compliance';
import { ImageWithFallback } from './ImageWithFallback';

interface CheckoutModalProps {
  open: boolean;
  user: AppUser | null;
  cart: CartItem[];
  products: Product[];
  savedAddresses: SavedAddress[];
  isBuyNow?: boolean;
  onClose: () => void;
  onSignIn: () => Promise<void>;
  onOpenLampAuth?: () => void;
  onOpenLegal?: (tab: LegalTabId) => void;
  onAddressesUpdated: (addresses: SavedAddress[]) => void;
  onOrderCreated: (order: OrderRecord, emailNote?: string | null) => void;
  onViewOrders: () => void;
  onTrackOrder: (orderId: number) => void;
  onOpenEmailReceipt: (order: OrderRecord, emailNote?: string | null) => void;
}

const PAYMENT_OPTIONS: Array<{
  id: PaymentMethod;
  label: string;
  hint: string;
  icon: typeof CreditCard;
}> = [
  {
    id: 'upi',
    label: 'UPI',
    hint: 'Demo instant',
    icon: Smartphone,
  },
  {
    id: 'card',
    label: 'Card',
    hint: 'Demo card',
    icon: CreditCard,
  },
  {
    id: 'cod',
    label: 'Cash on delivery',
    hint: 'Demo order',
    icon: Banknote,
  },
];

export function CheckoutModal({
  open,
  user,
  cart,
  products,
  savedAddresses,
  isBuyNow = false,
  onClose,
  onSignIn,
  onOpenLampAuth,
  onOpenLegal,
  onAddressesUpdated,
  onOrderCreated,
  onViewOrders,
  onTrackOrder,
  onOpenEmailReceipt,
}: CheckoutModalProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [saveAddress, setSaveAddress] = useState(false);
  const [orderTermsAccepted, setOrderTermsAccepted] = useState(false);
  const [checkoutMarketingOptIn, setCheckoutMarketingOptIn] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);
  const [emailNote, setEmailNote] = useState<string | null>(null);

  const applySavedAddress = (addr: SavedAddress) => {
    setCustomerName(addr.fullName);
    setPhone(addr.phone);
    setAddressLine1(addr.addressLine1);
    setCity(addr.city);
    setState(addr.state);
    setPostalCode(addr.postalCode);
    setSaveAddress(false);
  };

  useEffect(() => {
    if (!open) {
      setError(null);
      setSubmitting(false);
      setConfirmedOrder(null);
      setEmailNote(null);
      return;
    }
    if (user) {
      setCustomerEmail((prev) => prev || user.email || '');
      const defaultAddr =
        savedAddresses.find((a) => a.isDefault) ?? savedAddresses[0];
      if (defaultAddr) {
        setCustomerName(defaultAddr.fullName);
        setPhone(defaultAddr.phone);
        setAddressLine1(defaultAddr.addressLine1);
        setCity(defaultAddr.city);
        setState(defaultAddr.state);
        setPostalCode(defaultAddr.postalCode);
        setSaveAddress(false);
      } else {
        setCustomerName((prev) => prev || user.displayName || '');
      }
    }
  }, [open, user, savedAddresses]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, submitting]);

  if (!open) return null;

  const productMap = new Map(products.map((p) => [p.id, p]));
  const totals = calculateCartTotals(cart, products);

  const handleGoogleSignIn = async () => {
    setError(null);
    setSigningIn(true);
    try {
      await onSignIn();
    } catch (err: unknown) {
      const message =
        err instanceof Error && err.message.includes('popup-closed-by-user')
          ? 'Sign-in popup was closed before completing.'
          : 'Could not sign in with Google right now. Please try again.';
      setError(message);
    } finally {
      setSigningIn(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!user) {
      setError('Please sign in with Google before placing your order.');
      return;
    }

    const validation = validateDeliveryDetails({
      customerName,
      customerEmail,
      phone,
      addressLine1,
      city,
      state,
      postalCode,
      paymentMethod,
    });

    if (!validation.ok) {
      setError(validation.error);
      return;
    }

    if (cart.length === 0) {
      setError('Your bag is empty. Add an item before checking out.');
      return;
    }

    if (!orderTermsAccepted) {
      setError('Please acknowledge the Terms of Service and Refund Policy before placing your demo order.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await authFetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          delivery: validation.value,
          items: cart.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
          })),
        }),
      });

      const payload = (await response.json()) as {
        order?: OrderRecord;
        emailNote?: string;
        error?: string;
      };

      if (!response.ok || !payload.order) {
        setError(
          payload.error ||
            'Could not place your order right now. Please try again.'
        );
        return;
      }

      if (saveAddress) {
        void authFetch('/api/addresses', {
          method: 'POST',
          body: JSON.stringify({
            label: 'Home',
            fullName: validation.value.customerName,
            phone: validation.value.phone,
            addressLine1: validation.value.addressLine1,
            city: validation.value.city,
            state: validation.value.state,
            postalCode: validation.value.postalCode,
            isDefault: savedAddresses.length === 0,
          }),
        })
          .then(async (addrRes) => {
            if (!addrRes.ok) return;
            const addrData = (await addrRes.json()) as {
              addresses?: SavedAddress[];
            };
            if (Array.isArray(addrData.addresses)) {
              onAddressesUpdated(addrData.addresses);
            }
          })
          .catch(() => {
            // Non-blocking save
          });
      }

      if (checkoutMarketingOptIn) {
        void authFetch('/api/account/preferences', {
          method: 'PATCH',
          body: JSON.stringify({ marketingOptIn: true }),
        }).catch(() => {
          // Non-blocking preference sync
        });
      }

      setEmailNote(payload.emailNote ?? null);
      setConfirmedOrder(payload.order);
      onOrderCreated(payload.order, payload.emailNote ?? null);
    } catch {
      setError(
        'We could not reach the store server. Please check your connection and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const paymentLabel = (method: string) =>
    method === 'card' || method === 'upi' || method === 'cod'
      ? PAYMENT_METHOD_LABELS[method]
      : method;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B0A11]/78 p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="relative max-h-[92vh] w-full max-w-[960px] overflow-y-auto rounded-[24px] bg-[#FDF9F3] text-[#2B0A11] shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          disabled={submitting}
          aria-label="Close checkout"
          className="absolute right-4 top-4 z-10 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[#FDF9F3] text-[#4A0E1B] transition-colors hover:bg-[#F2E8DB] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E1426]"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        {confirmedOrder ? (
          <div className="p-7 sm:p-10">
            <div className="mx-auto max-w-xl text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#4A0E1B] text-[#FBF6EE]">
                <CheckCircle2 className="h-7 w-7 stroke-[1.75]" aria-hidden="true" />
              </div>
              <p className="mt-5 text-xs font-medium tracking-[0.06em] text-[#7D192D]">
                Order confirmed
              </p>
              <h2
                id="checkout-modal-title"
                className="mt-1 font-serif text-3xl font-normal text-[#4A0E1B] sm:text-4xl"
              >
                Thank you for your order
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#6E4A50]">
                Reference{' '}
                <strong className="font-semibold tabular-nums text-[#4A0E1B]">
                  {confirmedOrder.reference}
                </strong>{' '}
                · Tracking{' '}
                <strong className="font-mono text-[#6E1426]">
                  {confirmedOrder.trackingNumber}
                </strong>
                . {confirmedOrder.estimatedDelivery}.
              </p>
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#F5ECE0] px-3.5 py-1.5 text-xs font-medium text-[#4A0E1B]">
                <Mail className="h-3.5 w-3.5 text-[#6E1426]" aria-hidden="true" />
                <span>
                  {emailNote ||
                    `Confirmation receipt saved for ${confirmedOrder.customerEmail}`}
                </span>
              </p>
            </div>

            <div className="mt-8 grid gap-6 rounded-2xl border border-[#E3D4C6] bg-[#FBF6EE] p-6 sm:grid-cols-2">
              <div className="space-y-1.5 text-sm">
                <h3 className="text-xs font-semibold tracking-[0.05em] text-[#7D192D]">
                  Delivery details
                </h3>
                <p className="font-medium text-[#2B0A11]">
                  {confirmedOrder.customerName}
                </p>
                <p className="text-[#6E4A50]">{confirmedOrder.addressLine1}</p>
                <p className="text-[#6E4A50]">
                  {confirmedOrder.city}, {confirmedOrder.state}{' '}
                  {confirmedOrder.postalCode}
                </p>
                <p className="text-[#6E4A50]">{confirmedOrder.phone}</p>
                <p className="pt-1 text-xs text-[#6E4A50]">
                  Payment: {paymentLabel(confirmedOrder.paymentMethod)}
                </p>
              </div>

              <div className="space-y-2 text-sm">
                <h3 className="text-xs font-semibold tracking-[0.05em] text-[#7D192D]">
                  Order summary
                </h3>
                <ul className="space-y-1.5 text-[#2B0A11]">
                  {confirmedOrder.items.map((item) => (
                    <li key={item.id} className="flex justify-between gap-3">
                      <span>
                        {item.productName} × {item.quantity}
                      </span>
                      <span className="shrink-0 tabular-nums font-medium">
                        {formatCurrencyExact(item.lineTotalPaise)}
                      </span>
                    </li>
                  ))}
                </ul>
                <dl className="mt-3 space-y-1 border-t border-[#E3D4C6] pt-3">
                  <div className="flex justify-between text-[#6E4A50]">
                    <dt>Subtotal</dt>
                    <dd className="tabular-nums">
                      {formatCurrencyExact(confirmedOrder.subtotalPaise)}
                    </dd>
                  </div>
                  <div className="flex justify-between text-[#6E4A50]">
                    <dt>Shipping</dt>
                    <dd className="tabular-nums">
                      {confirmedOrder.shippingPaise === 0
                        ? 'Complimentary'
                        : formatCurrencyExact(confirmedOrder.shippingPaise)}
                    </dd>
                  </div>
                  <div className="flex justify-between pt-1 font-semibold text-[#4A0E1B]">
                    <dt>Total</dt>
                    <dd className="tabular-nums">
                      {formatCurrencyExact(confirmedOrder.totalPaise)}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => onOpenEmailReceipt(confirmedOrder, emailNote)}
                className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-full bg-[#6E1426] px-6 text-sm font-semibold text-[#FBF6EE] transition-colors hover:bg-[#4A0E1B]"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
                <span>View Email Receipt</span>
              </button>
              <button
                type="button"
                onClick={() => onTrackOrder(confirmedOrder.id)}
                className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-full border border-[#4A0E1B]/30 bg-white px-6 text-sm font-medium text-[#4A0E1B] transition-colors hover:bg-[#F2E8DB]"
              >
                <Truck className="h-4 w-4" aria-hidden="true" />
                <span>Track Order</span>
              </button>
              <button
                type="button"
                onClick={onViewOrders}
                className="h-12 cursor-pointer rounded-full border border-[#4A0E1B]/30 px-6 text-sm font-medium text-[#4A0E1B] transition-colors hover:bg-[#F2E8DB]"
              >
                Your Orders
              </button>
            </div>
          </div>
        ) : (
          <div className="grid md:grid-cols-12">
            {/* Left: Delivery details & simulated payment */}
            <div className="p-6 sm:px-8 sm:py-7 md:col-span-7">
              <p className="text-xs font-medium tracking-[0.06em] text-[#7D192D]">
                {isBuyNow ? 'Express Buy Now Checkout' : 'Checkout'}
              </p>
              <h2
                id="checkout-modal-title"
                className="mt-1 font-serif text-[28px] font-normal leading-tight text-[#4A0E1B]"
              >
                Delivery &amp; payment
              </h2>

              {user && savedAddresses.length > 0 && (
                <div className="mt-4 rounded-2xl border border-[#E3D4C6] bg-[#F5ECE0]/70 p-3.5">
                  <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6E1426]">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Saved Addresses</span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {savedAddresses.map((addr) => (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => applySavedAddress(addr)}
                        className="cursor-pointer rounded-xl border border-[#D4BFAC] bg-white px-3 py-1.5 text-left text-xs text-[#2B0A11] transition-colors hover:border-[#6E1426]"
                      >
                        <span className="font-semibold text-[#4A0E1B]">
                          {addr.label}:
                        </span>{' '}
                        {addr.city}, {addr.postalCode}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {!user ? (
                <div className="mt-4 flex flex-col items-start justify-between gap-3 rounded-2xl border border-[#4A0E1B]/20 bg-[#F2E8DB] p-4 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="font-serif text-base text-[#4A0E1B]">
                      Sign in to place your order
                    </h3>
                    <p className="mt-0.5 text-xs text-[#6E4A50]">
                      Order history saves to your Google account.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={signingIn}
                      onClick={handleGoogleSignIn}
                      className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#4A0E1B] px-5 text-xs font-medium text-[#FBF6EE] whitespace-nowrap transition-colors hover:bg-[#6E1426] disabled:opacity-60"
                    >
                      {signingIn ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          <span>Signing in…</span>
                        </>
                      ) : (
                        <span>Continue with Google</span>
                      )}
                    </button>
                    {onOpenLampAuth ? (
                      <button
                        type="button"
                        onClick={onOpenLampAuth}
                        className="cursor-pointer px-2 text-xs font-medium text-[#4A0E1B] underline underline-offset-4 hover:text-[#6E1426]"
                      >
                        Full sign-in
                      </button>
                    ) : null}
                  </div>
                </div>
              ) : null}

              <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-3.5">
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label
                      htmlFor="checkout-name"
                      className="block text-xs font-medium text-[#4A0E1B]"
                    >
                      Full name
                    </label>
                    <input
                      id="checkout-name"
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Ananya Rao"
                      className="h-10 w-full rounded-xl border border-[#D4BFAC] bg-[#FBF6EE] px-3.5 text-sm text-[#2B0A11] focus:border-[#4A0E1B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6E1426]/35"
                    />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="checkout-email"
                      className="block text-xs font-medium text-[#4A0E1B]"
                    >
                      Email address
                    </label>
                    <input
                      id="checkout-email"
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="h-10 w-full rounded-xl border border-[#D4BFAC] bg-[#FBF6EE] px-3.5 text-sm text-[#2B0A11] focus:border-[#4A0E1B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6E1426]/35"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="checkout-phone"
                    className="block text-xs font-medium text-[#4A0E1B]"
                  >
                    Phone number
                  </label>
                  <input
                    id="checkout-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="h-10 w-full rounded-xl border border-[#D4BFAC] bg-[#FBF6EE] px-3.5 text-sm text-[#2B0A11] focus:border-[#4A0E1B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6E1426]/35"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="checkout-address"
                    className="block text-xs font-medium text-[#4A0E1B]"
                  >
                    Street address
                  </label>
                  <input
                    id="checkout-address"
                    type="text"
                    value={addressLine1}
                    onChange={(e) => setAddressLine1(e.target.value)}
                    placeholder="House no., street, landmark"
                    className="h-10 w-full rounded-xl border border-[#D4BFAC] bg-[#FBF6EE] px-3.5 text-sm text-[#2B0A11] focus:border-[#4A0E1B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6E1426]/35"
                  />
                </div>

                <div className="grid gap-3.5 sm:grid-cols-3">
                  <div className="space-y-1">
                    <label
                      htmlFor="checkout-city"
                      className="block text-xs font-medium text-[#4A0E1B]"
                    >
                      City
                    </label>
                    <input
                      id="checkout-city"
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Bengaluru"
                      className="h-10 w-full rounded-xl border border-[#D4BFAC] bg-[#FBF6EE] px-3.5 text-sm text-[#2B0A11] focus:border-[#4A0E1B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6E1426]/35"
                    />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="checkout-state"
                      className="block text-xs font-medium text-[#4A0E1B]"
                    >
                      State
                    </label>
                    <input
                      id="checkout-state"
                      type="text"
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                      placeholder="Karnataka"
                      className="h-10 w-full rounded-xl border border-[#D4BFAC] bg-[#FBF6EE] px-3.5 text-sm text-[#2B0A11] focus:border-[#4A0E1B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6E1426]/35"
                    />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="checkout-pin"
                      className="block text-xs font-medium text-[#4A0E1B]"
                    >
                      PIN code
                    </label>
                    <input
                      id="checkout-pin"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="560038"
                      className="h-10 w-full rounded-xl border border-[#D4BFAC] bg-[#FBF6EE] px-3.5 text-sm tabular-nums text-[#2B0A11] focus:border-[#4A0E1B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6E1426]/35"
                    />
                  </div>
                </div>

                {user && (
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-[#4A0E1B]">
                    <input
                      type="checkbox"
                      checked={saveAddress}
                      onChange={(e) => setSaveAddress(e.target.checked)}
                      className="accent-[#6E1426]"
                    />
                    <span>Save this address to Your Addresses (Optional)</span>
                  </label>
                )}

                <div className="space-y-2 rounded-xl border border-[#E3D4C6] bg-[#FBF6EE] p-3 text-xs text-[#3E1F25]">
                  <label className="flex cursor-pointer items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={orderTermsAccepted}
                      onChange={(e) => setOrderTermsAccepted(e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[#6E1426]"
                    />
                    <span>
                      I acknowledge this is a simulated demo order and agree to the{' '}
                      <button
                        type="button"
                        onClick={() => onOpenLegal?.('terms')}
                        className="cursor-pointer font-semibold text-[#6E1426] underline underline-offset-2"
                      >
                        Terms of Service
                      </button>{' '}
                      and{' '}
                      <button
                        type="button"
                        onClick={() => onOpenLegal?.('refund')}
                        className="cursor-pointer font-semibold text-[#6E1426] underline underline-offset-2"
                      >
                        Refund Policy
                      </button>
                      . (Required)
                    </span>
                  </label>
                  <label className="flex cursor-pointer items-start gap-2.5 border-t border-[#E3D4C6] pt-2">
                    <input
                      type="checkbox"
                      checked={checkoutMarketingOptIn}
                      onChange={(e) => setCheckoutMarketingOptIn(e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[#6E1426]"
                    />
                    <span className="text-[#5D3B41]">
                      Send me optional studio updates (Optional, unchecked by default; unsubscribe anytime).
                    </span>
                  </label>
                </div>

                <fieldset className="pt-1">
                  <legend className="text-xs font-medium text-[#4A0E1B]">
                    Payment method (demo — no real charge)
                  </legend>
                  <div className="mt-2 grid gap-2.5 sm:grid-cols-3">
                    {PAYMENT_OPTIONS.map((option) => {
                      const Icon = option.icon;
                      const active = paymentMethod === option.id;
                      return (
                        <label
                          key={option.id}
                          className={`flex h-full cursor-pointer flex-col justify-between gap-1 rounded-xl border px-3 py-2.5 transition-colors ${
                            active
                              ? 'border-[#4A0E1B] bg-[#4A0E1B] text-[#FBF6EE]'
                              : 'border-[#D4BFAC] bg-[#FBF6EE] text-[#2B0A11] hover:border-[#4A0E1B]/50'
                          }`}
                        >
                          <input
                            type="radio"
                            name="paymentMethod"
                            value={option.id}
                            checked={active}
                            onChange={() => setPaymentMethod(option.id)}
                            className="sr-only"
                          />
                          <div className="flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap">
                            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{option.label}</span>
                          </div>
                          <span
                            className={`text-[11px] ${
                              active ? 'text-[#E5D2C7]' : 'text-[#6E4A50]'
                            }`}
                          >
                            {option.hint}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>

                {error ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-[#6E1426]/30 bg-[#6E1426]/10 px-4 py-3 text-xs leading-relaxed text-[#4A0E1B]"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#6E1426]" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                ) : null}

                <button
                  type="submit"
                  disabled={submitting || !user || cart.length === 0}
                  className="mt-2 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#6E1426] text-sm font-medium text-[#FBF6EE] transition-colors hover:bg-[#4A0E1B] disabled:cursor-not-allowed disabled:bg-[#E3D4C6] disabled:text-[#6E4A50] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4A0E1B]"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Confirming order…</span>
                    </>
                  ) : (
                    <span>
                      Place demo order — {formatCurrencyExact(totals.totalCents)}
                    </span>
                  )}
                </button>
              </form>
            </div>

            {/* Right: Order summary */}
            <aside className="flex flex-col justify-between border-t border-[#E3D4C6] bg-[#F2E8DB]/75 p-6 sm:px-8 sm:py-7 md:col-span-5 md:border-l md:border-t-0">
              <div>
                <h3 className="pr-10 font-serif text-xl font-normal text-[#4A0E1B]">
                  Order summary
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#6E4A50]">
                  Final totals and stock are re-verified from our catalog when
                  you confirm.
                </p>

                <ul className="mt-5 divide-y divide-[#E3D4C6]">
                  {cart.map((item) => {
                    const product = productMap.get(item.productId);
                    if (!product) return null;
                    return (
                      <li key={item.productId} className="flex items-start gap-3 py-3.5 first:pt-0">
                        <div className="h-14 w-16 shrink-0 overflow-hidden rounded-lg bg-[#FDF9F3]">
                          <ImageWithFallback
                            src={product.image}
                            alt={product.imageAlt}
                            fallbackLabel={product.name}
                            className="h-full w-full object-cover sepia-[0.06]"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 font-serif text-sm leading-snug text-[#4A0E1B]">
                            {product.name}
                          </p>
                          <div className="mt-1 flex items-center justify-between gap-2 text-xs">
                            <span className="text-[#6E4A50] tabular-nums">
                              Qty {item.quantity}
                            </span>
                            <span className="shrink-0 font-semibold tabular-nums text-[#2B0A11]">
                              {formatCurrencyExact(product.priceCents * item.quantity)}
                            </span>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="mt-6 border-t border-[#D4BFAC] pt-5">
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between text-[#6E4A50]">
                    <dt>Subtotal</dt>
                    <dd className="tabular-nums font-medium text-[#2B0A11]">
                      {formatCurrencyExact(totals.subtotalCents)}
                    </dd>
                  </div>
                  <div className="flex justify-between text-[#6E4A50]">
                    <dt>Shipping</dt>
                    <dd className="tabular-nums font-medium text-[#2B0A11]">
                      {totals.shippingCents === 0
                        ? 'Complimentary'
                        : formatCurrencyExact(totals.shippingCents)}
                    </dd>
                  </div>
                  <div className="flex justify-between border-t border-[#D4BFAC] pt-3 text-base font-semibold text-[#4A0E1B]">
                    <dt>Total</dt>
                    <dd className="tabular-nums">
                      {formatCurrencyExact(totals.totalCents)}
                    </dd>
                  </div>
                </dl>
                <p className="mt-2 text-xs text-[#5D3B41]">
                  Inclusive of all taxes · No hidden fees · Demo checkout only.
                </p>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
