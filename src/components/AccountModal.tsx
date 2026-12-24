import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cookie,
  Download,
  Edit3,
  Loader2,
  LogOut,
  Mail,
  MapPin,
  Package,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { authFetch, type AppUser } from '../lib/firebase';
import { formatCurrencyExact } from '../utils/catalog';
import {
  isSafeDeletionConfirmation,
  type LegalTabId,
} from '../utils/compliance';
import {
  PAYMENT_METHOD_LABELS,
  TRACKING_STEPS,
  canChangeOrderAddress,
  getTrackingStageIndex,
  validateAddressInput,
} from '../utils/orders';
import type { OrderRecord, SavedAddress } from '../types/orders';
import type { AccountSectionTab } from './Header';

interface AccountModalProps {
  open: boolean;
  user: AppUser | null;
  authReady: boolean;
  initialTab?: AccountSectionTab;
  initialTrackOrderId?: number | null;
  addresses: SavedAddress[];
  onAddressesChange: (next: SavedAddress[]) => void;
  onUserUpdated?: (next: AppUser) => void;
  onOpenEmailReceipt: (order: OrderRecord) => void;
  onOpenCookieSettings?: () => void;
  onOpenLegal?: (tab: LegalTabId) => void;
  onAccountDeleted?: () => Promise<void>;
  onClose: () => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

const EMPTY_ADDRESS_FORM = {
  label: 'Home',
  fullName: '',
  phone: '',
  addressLine1: '',
  city: '',
  state: '',
  postalCode: '',
  isDefault: false,
};

export function AccountModal({
  open,
  user,
  authReady,
  initialTab = 'orders',
  initialTrackOrderId = null,
  addresses,
  onAddressesChange,
  onUserUpdated,
  onOpenEmailReceipt,
  onOpenCookieSettings,
  onOpenLegal,
  onAccountDeleted,
  onClose,
  onSignIn,
  onSignOut,
}: AccountModalProps) {
  const [tab, setTab] = useState<AccountSectionTab>(initialTab);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  // Privacy & data controls state
  const [marketingOptIn, setMarketingOptIn] = useState(Boolean(user?.marketingOptIn));
  const [prefSaving, setPrefSaving] = useState(false);
  const [privacyNotice, setPrivacyNotice] = useState<string | null>(null);
  const [privacyError, setPrivacyError] = useState<string | null>(null);
  const [exportingData, setExportingData] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  // Track order state
  const [selectedTrackOrderId, setSelectedTrackOrderId] = useState<number | null>(
    initialTrackOrderId
  );

  // Address CRUD state
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<number | null>(null);
  const [addressForm, setAddressForm] = useState(EMPTY_ADDRESS_FORM);
  const [addressSaving, setAddressSaving] = useState(false);
  const [addressError, setAddressError] = useState<string | null>(null);
  const [addressSuccess, setAddressSuccess] = useState<string | null>(null);

  // Change address for existing order state
  const [changingOrderId, setChangingOrderId] = useState<number | null>(null);
  const [orderAddressDraft, setOrderAddressDraft] = useState(EMPTY_ADDRESS_FORM);
  const [orderAddressSaving, setOrderAddressSaving] = useState(false);
  const [orderAddressError, setOrderAddressError] = useState<string | null>(null);

  useEffect(() => {
    setMarketingOptIn(Boolean(user?.marketingOptIn));
  }, [user?.marketingOptIn, user?.uid]);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setAuthError(null);
      setAddressError(null);
      setAddressSuccess(null);
      setPrivacyNotice(null);
      setPrivacyError(null);
      setDeleteConfirmText('');
      setChangingOrderId(null);
      if (initialTrackOrderId) {
        setSelectedTrackOrderId(initialTrackOrderId);
      }
    }
  }, [open, initialTab, initialTrackOrderId]);

  const fetchOrders = useCallback(async () => {
    if (!user) return;
    setLoadingOrders(true);
    setOrdersError(null);
    try {
      const response = await authFetch('/api/orders');
      const payload = (await response.json()) as {
        orders?: OrderRecord[];
        error?: string;
      };
      if (!response.ok) {
        setOrdersError(
          payload.error || 'Could not load your orders right now.'
        );
        return;
      }
      const next = Array.isArray(payload.orders) ? payload.orders : [];
      setOrders(next);
      setSelectedTrackOrderId((curr) =>
        curr && next.some((o) => o.id === curr) ? curr : next[0]?.id ?? null
      );
    } catch {
      setOrdersError(
        'Unable to reach the store server to load your order history.'
      );
    } finally {
      setLoadingOrders(false);
    }
  }, [user]);

  const fetchAddresses = useCallback(async () => {
    if (!user) return;
    try {
      const response = await authFetch('/api/addresses');
      const payload = (await response.json()) as {
        addresses?: SavedAddress[];
      };
      if (response.ok && Array.isArray(payload.addresses)) {
        onAddressesChange(payload.addresses);
      }
    } catch {
      // keep existing addresses
    }
  }, [user, onAddressesChange]);

  useEffect(() => {
    if (open && user) {
      if (tab === 'orders' || tab === 'track') {
        void fetchOrders();
      }
      if (tab === 'addresses' || tab === 'orders') {
        void fetchAddresses();
      }
    }
  }, [open, user, tab, fetchOrders, fetchAddresses]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  const formatPayment = (method: string) =>
    method === 'card' || method === 'upi' || method === 'cod'
      ? PAYMENT_METHOD_LABELS[method]
      : method;

  const handleSignIn = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await onSignIn();
    } catch {
      setAuthError('Could not sign in with Google right now.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    setAuthError(null);
    try {
      await onSignOut();
      setOrders([]);
      onAddressesChange([]);
    } catch {
      setAuthError('Could not sign out right now.');
    }
  };

  const handleToggleMarketing = async (nextValue: boolean) => {
    setPrefSaving(true);
    setPrivacyNotice(null);
    setPrivacyError(null);
    try {
      const res = await authFetch('/api/account/preferences', {
        method: 'PATCH',
        body: JSON.stringify({ marketingOptIn: nextValue }),
      });
      const payload = (await res.json()) as { user?: AppUser; error?: string };
      if (!res.ok || !payload.user) {
        setPrivacyError(payload.error || 'Could not update email preferences.');
        return;
      }
      setMarketingOptIn(Boolean(payload.user.marketingOptIn));
      onUserUpdated?.(payload.user);
      setPrivacyNotice(
        nextValue
          ? 'You opted in to optional studio email updates.'
          : 'You are unsubscribed from optional studio email updates.'
      );
    } catch {
      setPrivacyError('Network error while saving preferences.');
    } finally {
      setPrefSaving(false);
    }
  };

  const handleExportData = async () => {
    setExportingData(true);
    setPrivacyNotice(null);
    setPrivacyError(null);
    try {
      const res = await authFetch('/api/account/export');
      if (!res.ok) {
        setPrivacyError('Could not export your data right now.');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'forma-my-data.json';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setPrivacyNotice('Your account data export (forma-my-data.json) downloaded.');
    } catch {
      setPrivacyError('Network error while exporting data.');
    } finally {
      setExportingData(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!isSafeDeletionConfirmation(deleteConfirmText)) {
      setPrivacyError('Please type DELETE in all caps to confirm permanent deletion.');
      return;
    }
    setDeletingAccount(true);
    setPrivacyNotice(null);
    setPrivacyError(null);
    try {
      const res = await authFetch('/api/account', {
        method: 'DELETE',
        body: JSON.stringify({ confirm: deleteConfirmText.trim() }),
      });
      const payload = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setPrivacyError(payload.error || 'Could not delete account right now.');
        return;
      }
      setOrders([]);
      onAddressesChange([]);
      setDeleteConfirmText('');
      if (onAccountDeleted) {
        await onAccountDeleted();
      } else {
        await onSignOut();
      }
    } catch {
      setPrivacyError('Network error while deleting your account.');
    } finally {
      setDeletingAccount(false);
    }
  };

  const startNewAddress = () => {
    setEditingAddressId(null);
    setAddressForm({
      ...EMPTY_ADDRESS_FORM,
      fullName: user?.displayName || '',
      isDefault: addresses.length === 0,
    });
    setAddressError(null);
    setAddressSuccess(null);
    setShowAddressForm(true);
  };

  const startEditAddress = (addr: SavedAddress) => {
    setEditingAddressId(addr.id);
    setAddressForm({
      label: addr.label,
      fullName: addr.fullName,
      phone: addr.phone,
      addressLine1: addr.addressLine1,
      city: addr.city,
      state: addr.state,
      postalCode: addr.postalCode,
      isDefault: addr.isDefault,
    });
    setAddressError(null);
    setAddressSuccess(null);
    setShowAddressForm(true);
  };

  const handleSaveAddress = async (e: FormEvent) => {
    e.preventDefault();
    setAddressError(null);
    setAddressSuccess(null);
    const check = validateAddressInput(addressForm);
    if (!check.ok) {
      setAddressError(check.error);
      return;
    }
    setAddressSaving(true);
    try {
      const url = editingAddressId
        ? `/api/addresses/${editingAddressId}`
        : '/api/addresses';
      const method = editingAddressId ? 'PUT' : 'POST';
      const res = await authFetch(url, {
        method,
        body: JSON.stringify(check.value),
      });
      const payload = (await res.json()) as {
        addresses?: SavedAddress[];
        error?: string;
      };
      if (!res.ok) {
        setAddressError(payload.error || 'Could not save address.');
        return;
      }
      if (Array.isArray(payload.addresses)) {
        onAddressesChange(payload.addresses);
      }
      setShowAddressForm(false);
      setEditingAddressId(null);
      setAddressSuccess(
        editingAddressId ? 'Address updated.' : 'New delivery address saved.'
      );
    } catch {
      setAddressError('Network error while saving address.');
    } finally {
      setAddressSaving(false);
    }
  };

  const handleSetDefaultAddress = async (id: number) => {
    setAddressError(null);
    try {
      const res = await authFetch(`/api/addresses/${id}/default`, {
        method: 'PATCH',
      });
      const payload = (await res.json()) as { addresses?: SavedAddress[] };
      if (res.ok && Array.isArray(payload.addresses)) {
        onAddressesChange(payload.addresses);
        setAddressSuccess('Default delivery address updated.');
      }
    } catch {
      setAddressError('Could not update default address.');
    }
  };

  const handleDeleteAddress = async (id: number) => {
    setAddressError(null);
    try {
      const res = await authFetch(`/api/addresses/${id}`, {
        method: 'DELETE',
      });
      const payload = (await res.json()) as { addresses?: SavedAddress[] };
      if (res.ok && Array.isArray(payload.addresses)) {
        onAddressesChange(payload.addresses);
        setAddressSuccess('Address removed.');
      }
    } catch {
      setAddressError('Could not remove address.');
    }
  };

  const startChangeOrderAddress = (order: OrderRecord) => {
    setChangingOrderId(order.id);
    setOrderAddressError(null);
    setOrderAddressDraft({
      label: 'Order Delivery',
      fullName: order.customerName,
      phone: order.phone,
      addressLine1: order.addressLine1,
      city: order.city,
      state: order.state,
      postalCode: order.postalCode,
      isDefault: false,
    });
  };

  const applySavedAddressToOrder = async (orderId: number, addr: SavedAddress) => {
    setOrderAddressSaving(true);
    setOrderAddressError(null);
    try {
      const res = await authFetch(`/api/orders/${orderId}/address`, {
        method: 'PATCH',
        body: JSON.stringify({
          label: addr.label,
          fullName: addr.fullName,
          phone: addr.phone,
          addressLine1: addr.addressLine1,
          city: addr.city,
          state: addr.state,
          postalCode: addr.postalCode,
        }),
      });
      const payload = (await res.json()) as { order?: OrderRecord; error?: string };
      if (!res.ok || !payload.order) {
        setOrderAddressError(payload.error || 'Could not update order address.');
        return;
      }
      setOrders((prev) =>
        prev.map((o) => (o.id === payload.order!.id ? payload.order! : o))
      );
      setChangingOrderId(null);
    } catch {
      setOrderAddressError('Network error while changing address.');
    } finally {
      setOrderAddressSaving(false);
    }
  };

  const handleSaveOrderAddress = async (e: FormEvent, orderId: number) => {
    e.preventDefault();
    setOrderAddressError(null);
    const check = validateAddressInput(orderAddressDraft);
    if (!check.ok) {
      setOrderAddressError(check.error);
      return;
    }
    setOrderAddressSaving(true);
    try {
      const res = await authFetch(`/api/orders/${orderId}/address`, {
        method: 'PATCH',
        body: JSON.stringify(check.value),
      });
      const payload = (await res.json()) as { order?: OrderRecord; error?: string };
      if (!res.ok || !payload.order) {
        setOrderAddressError(payload.error || 'Could not update order address.');
        return;
      }
      setOrders((prev) =>
        prev.map((o) => (o.id === payload.order!.id ? payload.order! : o))
      );
      setChangingOrderId(null);
    } catch {
      setOrderAddressError('Network error while changing address.');
    } finally {
      setOrderAddressSaving(false);
    }
  };

  const trackedOrder =
    orders.find((o) => o.id === selectedTrackOrderId) ?? orders[0] ?? null;

  const tabs: Array<{
    id: AccountSectionTab;
    label: string;
    icon: typeof Package;
  }> = [
    { id: 'orders', label: 'Your Orders', icon: Package },
    { id: 'addresses', label: 'Addresses', icon: MapPin },
    { id: 'track', label: 'Track Order', icon: Truck },
    { id: 'profile', label: 'Profile', icon: Star },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B0A11]/78 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-[24px] bg-[#FDF9F3] p-6 text-[#2B0A11] shadow-2xl sm:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close account dialog"
          className="absolute right-4 top-4 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#4A0E1B] transition-colors hover:bg-[#F2E8DB]"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <p className="text-xs font-medium tracking-[0.05em] text-[#7D192D]">
          Forma Account Center
        </p>
        <h2
          id="account-modal-title"
          className="mt-1 pr-10 font-serif text-3xl font-normal text-[#4A0E1B]"
        >
          {user ? user.displayName || 'Your account' : 'Welcome to Forma'}
        </h2>

        {!authReady ? (
          <div className="flex items-center justify-center py-12 text-[#6E4A50]">
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
          </div>
        ) : !user ? (
          <div className="mt-5 space-y-4">
            <p className="text-sm text-[#6E4A50]">
              Sign in to manage Your Orders, saved addresses, live shipment tracking, and confirmation email receipts.
            </p>
            {authError && (
              <div role="alert" className="rounded-xl bg-[#6E1426]/10 px-4 py-3 text-xs text-[#6E1426]">
                {authError}
              </div>
            )}
            <button
              type="button"
              disabled={signingIn}
              onClick={handleSignIn}
              className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#6E1426] text-sm font-medium text-[#FBF6EE] hover:bg-[#4A0E1B]"
            >
              {signingIn ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              <span>Continue with Google</span>
            </button>
          </div>
        ) : (
          <div className="mt-5">
            {/* 4-Tab Amazon-inspired Account Bar */}
            <div
              className="grid grid-cols-2 gap-1 rounded-2xl bg-[#F2E8DB] p-1 sm:grid-cols-4 sm:rounded-full"
              role="tablist"
              aria-label="Account sections"
            >
              {tabs.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTab(item.id)}
                    className={`inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-[#4A0E1B] text-[#FBF6EE] shadow-sm'
                        : 'text-[#6E4A50] hover:text-[#4A0E1B]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* YOUR ORDERS */}
            {tab === 'orders' && (
              <div className="mt-6">
                {loadingOrders ? (
                  <div className="space-y-3" aria-busy="true">
                    {[1, 2].map((n) => (
                      <div key={n} className="h-32 animate-pulse rounded-2xl bg-[#F2E8DB]" />
                    ))}
                  </div>
                ) : ordersError ? (
                  <div role="alert" className="rounded-2xl border border-[#6E1426]/25 bg-[#6E1426]/8 p-5 text-center">
                    <p className="text-sm text-[#4A0E1B]">{ordersError}</p>
                    <button
                      type="button"
                      onClick={() => void fetchOrders()}
                      className="mt-4 inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[#4A0E1B] px-5 text-xs font-medium text-[#FBF6EE]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Try again</span>
                    </button>
                  </div>
                ) : orders.length === 0 ? (
                  <div className="rounded-2xl border border-[#E3D4C6] bg-[#FBF6EE] px-6 py-12 text-center">
                    <Package className="mx-auto h-7 w-7 text-[#4A0E1B]/60" aria-hidden="true" />
                    <h3 className="mt-3 font-serif text-xl text-[#4A0E1B]">
                      No orders yet
                    </h3>
                    <p className="mt-1 text-sm text-[#6E4A50]">
                      Tap Buy Now or check out your bag to receive an instant tracking ID and email receipt.
                    </p>
                  </div>
                ) : (
                  <ul className="space-y-4">
                    {orders.map((order) => {
                      const canEditAddr = canChangeOrderAddress(order.trackingStage);
                      const isChanging = changingOrderId === order.id;

                      return (
                        <li
                          key={order.id}
                          className="rounded-2xl border border-[#E3D4C6] bg-[#FBF6EE] p-5 shadow-sm"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E3D4C6] pb-3">
                            <div>
                              <p className="font-serif text-lg text-[#4A0E1B]">
                                {order.reference}
                              </p>
                              <p className="text-xs text-[#6E4A50]">
                                {formatDate(order.createdAt)} · {formatPayment(order.paymentMethod)}
                              </p>
                              <p className="mt-1 font-mono text-[11px] font-semibold text-[#6E1426]">
                                Tracking: {order.trackingNumber}
                              </p>
                            </div>
                            <div className="text-right">
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#2F5D3A]/12 px-2.5 py-1 text-xs font-semibold text-[#2F5D3A]">
                                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                {order.status}
                              </span>
                              <p className="mt-1 text-[11px] text-[#6E4A50]">
                                {order.estimatedDelivery}
                              </p>
                            </div>
                          </div>

                          <ul className="mt-3 space-y-1.5 text-sm">
                            {order.items.map((item) => (
                              <li key={item.id} className="flex justify-between gap-3">
                                <span className="truncate text-[#2B0A11]">
                                  {item.productName} × {item.quantity}
                                </span>
                                <span className="shrink-0 font-medium tabular-nums text-[#3B0A15]">
                                  {formatCurrencyExact(item.lineTotalPaise)}
                                </span>
                              </li>
                            ))}
                          </ul>

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E3D4C6] pt-3 text-xs text-[#6E4A50]">
                            <span className="inline-flex items-center gap-1.5">
                              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#6E1426]" aria-hidden="true" />
                              <span>
                                {order.customerName} — {order.addressLine1}, {order.city} {order.postalCode}
                              </span>
                            </span>
                            <span className="text-sm font-bold tabular-nums text-[#3B0A15]">
                              {formatCurrencyExact(order.totalPaise)}
                            </span>
                          </div>

                          {/* Amazon-style Order Action Buttons */}
                          <div className="mt-3.5 flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedTrackOrderId(order.id);
                                setTab('track');
                              }}
                              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-[#4A0E1B] px-3.5 text-[11px] font-semibold text-[#FBF6EE] hover:bg-[#6E1426]"
                            >
                              <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Track Order</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => onOpenEmailReceipt(order)}
                              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[#4A0E1B]/25 bg-white px-3.5 text-[11px] font-semibold text-[#4A0E1B] hover:bg-[#F2E8DB]"
                            >
                              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Email Receipt</span>
                            </button>

                            {canEditAddr && (
                              <button
                                type="button"
                                onClick={() =>
                                  isChanging
                                    ? setChangingOrderId(null)
                                    : startChangeOrderAddress(order)
                                }
                                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[#4A0E1B]/25 bg-white px-3.5 text-[11px] font-semibold text-[#4A0E1B] hover:bg-[#F2E8DB]"
                              >
                                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>{isChanging ? 'Cancel Edit' : 'Change Address'}</span>
                              </button>
                            )}
                          </div>

                          {/* Inline Change Address Editor */}
                          {isChanging && (
                            <div className="mt-4 rounded-2xl border border-[#D4BFAC] bg-white p-4">
                              <h4 className="font-serif text-base text-[#4A0E1B]">
                                Update delivery address for {order.reference}
                              </h4>

                              {addresses.length > 0 && (
                                <div className="mt-3">
                                  <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#6E4A50]">
                                    Pick a saved address
                                  </p>
                                  <div className="mt-1.5 flex flex-wrap gap-2">
                                    {addresses.map((addr) => (
                                      <button
                                        key={addr.id}
                                        type="button"
                                        disabled={orderAddressSaving}
                                        onClick={() => void applySavedAddressToOrder(order.id, addr)}
                                        className="cursor-pointer rounded-xl border border-[#D4BFAC] bg-[#FBF6EE] px-3 py-1.5 text-left text-xs hover:border-[#4A0E1B]"
                                      >
                                        <span className="font-semibold text-[#4A0E1B]">
                                          {addr.label}:
                                        </span>{' '}
                                        {addr.city} ({addr.postalCode})
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}

                              <form
                                onSubmit={(e) => void handleSaveOrderAddress(e, order.id)}
                                className="mt-3 space-y-2.5 text-xs"
                              >
                                <div className="grid gap-2 sm:grid-cols-2">
                                  <input
                                    type="text"
                                    value={orderAddressDraft.fullName}
                                    onChange={(e) =>
                                      setOrderAddressDraft((p) => ({
                                        ...p,
                                        fullName: e.target.value,
                                      }))
                                    }
                                    placeholder="Recipient full name"
                                    className="h-9 rounded-xl border border-[#D4BFAC] bg-[#FBF6EE] px-3"
                                  />
                                  <input
                                    type="tel"
                                    value={orderAddressDraft.phone}
                                    onChange={(e) =>
                                      setOrderAddressDraft((p) => ({
                                        ...p,
                                        phone: e.target.value,
                                      }))
                                    }
                                    placeholder="Phone number"
                                    className="h-9 rounded-xl border border-[#D4BFAC] bg-[#FBF6EE] px-3"
                                  />
                                </div>
                                <input
                                  type="text"
                                  value={orderAddressDraft.addressLine1}
                                  onChange={(e) =>
                                    setOrderAddressDraft((p) => ({
                                      ...p,
                                      addressLine1: e.target.value,
                                    }))
                                  }
                                  placeholder="Street address"
                                  className="h-9 w-full rounded-xl border border-[#D4BFAC] bg-[#FBF6EE] px-3"
                                />
                                <div className="grid gap-2 sm:grid-cols-3">
                                  <input
                                    type="text"
                                    value={orderAddressDraft.city}
                                    onChange={(e) =>
                                      setOrderAddressDraft((p) => ({
                                        ...p,
                                        city: e.target.value,
                                      }))
                                    }
                                    placeholder="City"
                                    className="h-9 rounded-xl border border-[#D4BFAC] bg-[#FBF6EE] px-3"
                                  />
                                  <input
                                    type="text"
                                    value={orderAddressDraft.state}
                                    onChange={(e) =>
                                      setOrderAddressDraft((p) => ({
                                        ...p,
                                        state: e.target.value,
                                      }))
                                    }
                                    placeholder="State"
                                    className="h-9 rounded-xl border border-[#D4BFAC] bg-[#FBF6EE] px-3"
                                  />
                                  <input
                                    type="text"
                                    maxLength={6}
                                    value={orderAddressDraft.postalCode}
                                    onChange={(e) =>
                                      setOrderAddressDraft((p) => ({
                                        ...p,
                                        postalCode: e.target.value,
                                      }))
                                    }
                                    placeholder="PIN code"
                                    className="h-9 rounded-xl border border-[#D4BFAC] bg-[#FBF6EE] px-3"
                                  />
                                </div>
                                {orderAddressError && (
                                  <p className="text-xs text-[#6E1426]">{orderAddressError}</p>
                                )}
                                <div className="flex justify-end gap-2 pt-1">
                                  <button
                                    type="button"
                                    onClick={() => setChangingOrderId(null)}
                                    className="h-8 cursor-pointer rounded-full border border-[#D4BFAC] px-4 text-xs"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="submit"
                                    disabled={orderAddressSaving}
                                    className="h-8 cursor-pointer rounded-full bg-[#6E1426] px-4 text-xs font-semibold text-[#FBF6EE]"
                                  >
                                    {orderAddressSaving ? 'Saving…' : 'Save New Address'}
                                  </button>
                                </div>
                              </form>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}

            {/* YOUR ADDRESSES */}
            {tab === 'addresses' && (
              <div className="mt-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-serif text-xl text-[#4A0E1B]">
                      Your Saved Addresses
                    </h3>
                    <p className="text-xs text-[#6E4A50]">
                      Pre-fills Buy Now checkout and lets you switch order delivery addresses fast.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={startNewAddress}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#6E1426] px-4 text-xs font-semibold text-[#FBF6EE] hover:bg-[#4A0E1B]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add Address</span>
                  </button>
                </div>

                {addressSuccess && (
                  <div className="rounded-xl bg-[#2F5D3A]/10 px-4 py-2.5 text-xs font-medium text-[#2F5D3A]">
                    {addressSuccess}
                  </div>
                )}
                {addressError && (
                  <div role="alert" className="flex items-center gap-2 rounded-xl bg-[#6E1426]/10 px-4 py-2.5 text-xs text-[#6E1426]">
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{addressError}</span>
                  </div>
                )}

                {showAddressForm && (
                  <form
                    onSubmit={(e) => void handleSaveAddress(e)}
                    className="space-y-3 rounded-2xl border border-[#D4BFAC] bg-[#FBF6EE] p-5"
                  >
                    <h4 className="font-serif text-lg text-[#4A0E1B]">
                      {editingAddressId ? 'Edit address' : 'New delivery address'}
                    </h4>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <input
                        type="text"
                        value={addressForm.label}
                        onChange={(e) =>
                          setAddressForm((p) => ({ ...p, label: e.target.value }))
                        }
                        placeholder="Label (Home, Office)"
                        className="h-10 rounded-xl border border-[#D4BFAC] bg-white px-3 text-sm"
                      />
                      <input
                        type="text"
                        value={addressForm.fullName}
                        onChange={(e) =>
                          setAddressForm((p) => ({ ...p, fullName: e.target.value }))
                        }
                        placeholder="Recipient full name"
                        className="h-10 rounded-xl border border-[#D4BFAC] bg-white px-3 text-sm"
                      />
                      <input
                        type="tel"
                        value={addressForm.phone}
                        onChange={(e) =>
                          setAddressForm((p) => ({ ...p, phone: e.target.value }))
                        }
                        placeholder="Phone (+91 9876543210)"
                        className="h-10 rounded-xl border border-[#D4BFAC] bg-white px-3 text-sm"
                      />
                    </div>
                    <input
                      type="text"
                      value={addressForm.addressLine1}
                      onChange={(e) =>
                        setAddressForm((p) => ({ ...p, addressLine1: e.target.value }))
                      }
                      placeholder="House / Flat no., street, landmark"
                      className="h-10 w-full rounded-xl border border-[#D4BFAC] bg-white px-3 text-sm"
                    />
                    <div className="grid gap-3 sm:grid-cols-3">
                      <input
                        type="text"
                        value={addressForm.city}
                        onChange={(e) =>
                          setAddressForm((p) => ({ ...p, city: e.target.value }))
                        }
                        placeholder="City"
                        className="h-10 rounded-xl border border-[#D4BFAC] bg-white px-3 text-sm"
                      />
                      <input
                        type="text"
                        value={addressForm.state}
                        onChange={(e) =>
                          setAddressForm((p) => ({ ...p, state: e.target.value }))
                        }
                        placeholder="State"
                        className="h-10 rounded-xl border border-[#D4BFAC] bg-white px-3 text-sm"
                      />
                      <input
                        type="text"
                        maxLength={6}
                        value={addressForm.postalCode}
                        onChange={(e) =>
                          setAddressForm((p) => ({ ...p, postalCode: e.target.value }))
                        }
                        placeholder="6-digit PIN code"
                        className="h-10 rounded-xl border border-[#D4BFAC] bg-white px-3 text-sm tabular-nums"
                      />
                    </div>
                    <label className="flex items-center gap-2 text-xs text-[#4A0E1B]">
                      <input
                        type="checkbox"
                        checked={addressForm.isDefault}
                        onChange={(e) =>
                          setAddressForm((p) => ({ ...p, isDefault: e.target.checked }))
                        }
                        className="accent-[#6E1426]"
                      />
                      <span>Set as my default delivery address</span>
                    </label>
                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setShowAddressForm(false)}
                        className="h-9 cursor-pointer rounded-full border border-[#D4BFAC] px-4 text-xs"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={addressSaving}
                        className="h-9 cursor-pointer rounded-full bg-[#4A0E1B] px-5 text-xs font-semibold text-[#FBF6EE]"
                      >
                        {addressSaving ? 'Saving…' : 'Save Address'}
                      </button>
                    </div>
                  </form>
                )}

                {addresses.length === 0 && !showAddressForm ? (
                  <div className="rounded-2xl border border-[#E3D4C6] bg-[#FBF6EE] px-6 py-12 text-center">
                    <MapPin className="mx-auto h-7 w-7 text-[#4A0E1B]/55" aria-hidden="true" />
                    <p className="mt-3 font-serif text-xl text-[#4A0E1B]">
                      No saved addresses yet
                    </p>
                    <p className="mt-1 text-sm text-[#6E4A50]">
                      Add Home or Work so checkout and address updates take one tap.
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {addresses.map((addr) => (
                      <div
                        key={addr.id}
                        className={`flex flex-col justify-between rounded-2xl border p-4 ${
                          addr.isDefault
                            ? 'border-[#6E1426] bg-[#FBF6EE] shadow-sm'
                            : 'border-[#E3D4C6] bg-white'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold uppercase tracking-[0.06em] text-[#6E1426]">
                              {addr.label}
                            </span>
                            {addr.isDefault && (
                              <span className="rounded-full bg-[#4A0E1B] px-2 py-0.5 text-[10px] font-semibold text-[#FBF6EE]">
                                Default
                              </span>
                            )}
                          </div>
                          <p className="mt-1.5 font-semibold text-[#2B0A11]">
                            {addr.fullName}
                          </p>
                          <p className="mt-0.5 text-xs leading-relaxed text-[#6E4A50]">
                            {addr.addressLine1}
                            <br />
                            {addr.city}, {addr.state} — {addr.postalCode}
                            <br />
                            {addr.phone}
                          </p>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#E3D4C6] pt-3 text-[11px] font-semibold">
                          <button
                            type="button"
                            onClick={() => startEditAddress(addr)}
                            className="inline-flex cursor-pointer items-center gap-1 text-[#4A0E1B] hover:text-[#6E1426]"
                          >
                            <Edit3 className="h-3 w-3" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                          {!addr.isDefault && (
                            <button
                              type="button"
                              onClick={() => void handleSetDefaultAddress(addr.id)}
                              className="cursor-pointer text-[#6E4A50] hover:text-[#4A0E1B]"
                            >
                              Set Default
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleDeleteAddress(addr.id)}
                            className="ml-auto inline-flex cursor-pointer items-center gap-1 text-[#8B152B] hover:underline"
                          >
                            <Trash2 className="h-3 w-3" aria-hidden="true" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TRACK ORDER */}
            {tab === 'track' && (
              <div className="mt-6 space-y-5">
                {loadingOrders ? (
                  <div className="h-44 animate-pulse rounded-2xl bg-[#F2E8DB]" />
                ) : !trackedOrder ? (
                  <div className="rounded-2xl border border-[#E3D4C6] bg-[#FBF6EE] px-6 py-12 text-center">
                    <Truck className="mx-auto h-7 w-7 text-[#4A0E1B]/55" aria-hidden="true" />
                    <h3 className="mt-3 font-serif text-xl text-[#4A0E1B]">
                      No shipments to track yet
                    </h3>
                    <p className="mt-1 text-sm text-[#6E4A50]">
                      Place an order to follow its step-by-step progress here.
                    </p>
                  </div>
                ) : (
                  <>
                    {orders.length > 1 && (
                      <div className="flex flex-wrap items-center gap-2">
                        <label
                          htmlFor="track-order-select"
                          className="text-xs font-semibold text-[#4A0E1B]"
                        >
                          Select order:
                        </label>
                        <select
                          id="track-order-select"
                          value={trackedOrder.id}
                          onChange={(e) => setSelectedTrackOrderId(Number(e.target.value))}
                          className="h-9 rounded-full border border-[#D4BFAC] bg-[#FBF6EE] px-3 text-xs font-medium text-[#3B0A15]"
                        >
                          {orders.map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.reference} ({o.trackingNumber})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div className="rounded-2xl border border-[#E3D4C6] bg-[#FBF6EE] p-5 sm:p-6">
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E3D4C6] pb-4">
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6E1426]">
                            Shipment Status
                          </p>
                          <h3 className="mt-0.5 font-serif text-2xl text-[#3B0A15]">
                            {trackedOrder.estimatedDelivery}
                          </h3>
                          <p className="mt-1 font-mono text-xs text-[#6E4A50]">
                            Order {trackedOrder.reference} · Courier ID {trackedOrder.trackingNumber}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenEmailReceipt(trackedOrder)}
                          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#4A0E1B]/25 bg-white px-4 text-xs font-semibold text-[#4A0E1B] hover:bg-[#F2E8DB]"
                        >
                          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Email Receipt</span>
                        </button>
                      </div>

                      {/* 5-step vertical timeline */}
                      <ol className="mt-5 space-y-4">
                        {TRACKING_STEPS.map((step, idx) => {
                          const currentIdx = getTrackingStageIndex(
                            trackedOrder.trackingStage
                          );
                          const completed = idx <= currentIdx;
                          const isCurrent = idx === currentIdx;
                          return (
                            <li key={step.id} className="relative flex gap-3.5">
                              {idx < TRACKING_STEPS.length - 1 && (
                                <span
                                  className={`absolute left-[11px] top-7 h-full w-0.5 ${
                                    idx < currentIdx ? 'bg-[#2F5D3A]' : 'bg-[#D4BFAC]'
                                  }`}
                                  aria-hidden="true"
                                />
                              )}
                              <span
                                className={`relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                                  completed
                                    ? 'border-[#2F5D3A] bg-[#2F5D3A] text-white'
                                    : 'border-[#D4BFAC] bg-white text-[#5D3B41]'
                                }`}
                              >
                                {completed ? '✓' : idx + 1}
                              </span>
                              <div className="pb-1">
                                <p
                                  className={`text-sm font-semibold ${
                                    isCurrent
                                      ? 'text-[#3B0A15]'
                                      : completed
                                      ? 'text-[#2F5D3A]'
                                      : 'text-[#5D3B41]'
                                  }`}
                                >
                                  {step.label}
                                  {isCurrent ? ' (Current)' : ''}
                                </p>
                                <p className="text-xs text-[#6E4A50]">
                                  {step.description}
                                </p>
                              </div>
                            </li>
                          );
                        })}
                      </ol>

                      <div className="mt-5 rounded-xl border border-[#E3D4C6] bg-white p-4 text-xs">
                        <p className="font-semibold text-[#4A0E1B]">
                          Delivering to: {trackedOrder.customerName}
                        </p>
                        <p className="mt-0.5 text-[#6E4A50]">
                          {trackedOrder.addressLine1}, {trackedOrder.city},{' '}
                          {trackedOrder.state} — {trackedOrder.postalCode} ({trackedOrder.phone})
                        </p>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* PROFILE & PRIVACY CONTROLS */}
            {tab === 'profile' && (
              <div className="mt-6 space-y-5">
                <dl className="divide-y divide-[#E3D4C6] rounded-2xl border border-[#E3D4C6] bg-[#FBF6EE] px-5 text-sm">
                  <div className="flex justify-between gap-4 py-4">
                    <dt className="text-[#5D3B41]">Name</dt>
                    <dd className="text-right font-medium text-[#2B0A11]">
                      {user.displayName || '—'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 py-4">
                    <dt className="text-[#5D3B41]">Email</dt>
                    <dd className="text-right font-medium text-[#2B0A11]">
                      {user.email || '—'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 py-4">
                    <dt className="text-[#5D3B41]">Sign-in method</dt>
                    <dd className="text-right font-medium text-[#2B0A11]">
                      {user.provider === 'password' ? 'Email & password' : 'Google'}
                    </dd>
                  </div>
                </dl>

                {/* Privacy & Data Controls */}
                <section
                  aria-labelledby="privacy-controls-heading"
                  className="space-y-4 rounded-2xl border border-[#E3D4C6] bg-white p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3
                      id="privacy-controls-heading"
                      className="font-serif text-lg text-[#4A0E1B]"
                    >
                      Privacy &amp; Data Controls
                    </h3>
                    {onOpenLegal ? (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenLegal('privacy');
                        }}
                        className="cursor-pointer text-xs font-semibold text-[#6E1426] underline underline-offset-2"
                      >
                        Read Privacy Policy
                      </button>
                    ) : null}
                  </div>

                  <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-[#E3D4C6] bg-[#FBF6EE] p-3.5 text-xs">
                    <div>
                      <span className="font-semibold text-[#3B0A15]">
                        Optional studio email updates
                      </span>
                      <p className="mt-0.5 text-[#5D3B41]">
                        Receive occasional workshop letters. Turn off anytime to
                        unsubscribe immediately.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={marketingOptIn}
                      disabled={prefSaving}
                      onChange={(e) => void handleToggleMarketing(e.target.checked)}
                      className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-[#6E1426]"
                    />
                  </label>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={exportingData}
                      onClick={() => void handleExportData()}
                      className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-[#4A0E1B]/30 bg-[#FBF6EE] px-4 text-xs font-semibold text-[#4A0E1B] hover:bg-[#F2E8DB] disabled:opacity-60"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {exportingData ? 'Preparing…' : 'Download My Data (JSON)'}
                      </span>
                    </button>

                    {onOpenCookieSettings ? (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenCookieSettings();
                        }}
                        className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-[#4A0E1B]/30 bg-[#FBF6EE] px-4 text-xs font-semibold text-[#4A0E1B] hover:bg-[#F2E8DB]"
                      >
                        <Cookie className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Cookie Settings</span>
                      </button>
                    ) : null}
                  </div>

                  {privacyNotice ? (
                    <p
                      role="status"
                      className="rounded-xl bg-[#2F5D3A]/10 px-3.5 py-2 text-xs font-medium text-[#2F5D3A]"
                    >
                      {privacyNotice}
                    </p>
                  ) : null}

                  {privacyError ? (
                    <p
                      role="alert"
                      className="rounded-xl bg-[#6E1426]/10 px-3.5 py-2 text-xs font-medium text-[#6E1426]"
                    >
                      {privacyError}
                    </p>
                  ) : null}

                  <div className="border-t border-[#E3D4C6] pt-4">
                    <p className="text-xs font-semibold text-[#6E1426]">
                      Delete Account &amp; All Data
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#5D3B41]">
                      Permanently erases your profile, saved addresses, and order
                      history from our database. This action cannot be undone.
                    </p>
                    <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
                      <label htmlFor="delete-account-confirm" className="sr-only">
                        Type DELETE to confirm account deletion
                      </label>
                      <input
                        id="delete-account-confirm"
                        type="text"
                        value={deleteConfirmText}
                        onChange={(e) => setDeleteConfirmText(e.target.value)}
                        placeholder="Type DELETE to confirm"
                        className="h-10 flex-1 rounded-xl border border-[#D4BFAC] bg-[#FBF6EE] px-3.5 text-xs text-[#2B0A11] focus:border-[#6E1426] focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={
                          deletingAccount ||
                          !isSafeDeletionConfirmation(deleteConfirmText)
                        }
                        onClick={() => void handleDeleteAccount()}
                        className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#8B152B] px-5 text-xs font-semibold text-[#FBF6EE] hover:bg-[#6E1426] disabled:cursor-not-allowed disabled:bg-[#E3D4C6] disabled:text-[#5D3B41]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {deletingAccount ? 'Deleting…' : 'Delete Account'}
                        </span>
                      </button>
                    </div>
                  </div>
                </section>

                {authError && (
                  <p role="alert" className="text-xs text-[#6E1426]">
                    {authError}
                  </p>
                )}

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-[#4A0E1B]/30 px-5 text-sm font-medium text-[#4A0E1B] transition-colors hover:bg-[#F2E8DB]"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
