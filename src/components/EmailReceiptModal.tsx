import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Mail,
  Printer,
  RefreshCw,
  Truck,
  X,
} from 'lucide-react';
import type { OrderRecord } from '../types/orders';
import { formatCurrencyExact } from '../utils/catalog';
import { PAYMENT_METHOD_LABELS, type PaymentMethod } from '../utils/orders';
import { authFetch } from '../lib/firebase';
import { BUSINESS_DETAILS } from '../utils/compliance';

interface EmailReceiptModalProps {
  order: OrderRecord | null;
  emailNote?: string | null;
  onClose: () => void;
  onOrderUpdated?: (updated: OrderRecord) => void;
  onManagePreferences?: () => void;
}

export function EmailReceiptModal({
  order,
  emailNote,
  onClose,
  onOrderUpdated,
  onManagePreferences,
}: EmailReceiptModalProps) {
  const [copied, setCopied] = useState(false);
  const [resending, setResending] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(emailNote ?? null);

  useEffect(() => {
    setStatusMessage(emailNote ?? null);
    setCopied(false);
  }, [order?.id, emailNote]);

  useEffect(() => {
    if (!order) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [order, onClose]);

  if (!order) return null;

  const paymentLabel =
    PAYMENT_METHOD_LABELS[order.paymentMethod as PaymentMethod] ??
    order.paymentMethod;

  const formattedDate = (() => {
    try {
      return new Intl.DateTimeFormat('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(order.createdAt));
    } catch {
      return order.createdAt;
    }
  })();

  const plainReceiptText = [
    `From: Forma Orders <orders@forma.store>`,
    `To: ${order.customerEmail}`,
    `Subject: Order Confirmed — ${order.reference} | Forma`,
    ``,
    `Hi ${order.customerName},`,
    `Your Forma order is confirmed!`,
    ``,
    `Order Reference: ${order.reference}`,
    `Tracking Number: ${order.trackingNumber}`,
    `Estimated Delivery: ${order.estimatedDelivery}`,
    `Payment Method: ${paymentLabel}`,
    ``,
    `Items:`,
    ...order.items.map(
      (i) => `• ${i.productName} × ${i.quantity} — ${formatCurrencyExact(i.lineTotalPaise)}`
    ),
    ``,
    `Subtotal: ${formatCurrencyExact(order.subtotalPaise)}`,
    `Shipping: ${order.shippingPaise === 0 ? 'Complimentary' : formatCurrencyExact(order.shippingPaise)}`,
    `Total: ${formatCurrencyExact(order.totalPaise)}`,
    ``,
    `Delivery Address:`,
    `${order.customerName}`,
    `${order.addressLine1}`,
    `${order.city}, ${order.state} — ${order.postalCode}`,
    `Phone: ${order.phone}`,
  ].join('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(plainReceiptText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    setStatusMessage(null);
    try {
      const response = await authFetch(`/api/orders/${order.id}/resend-email`, {
        method: 'POST',
      });
      const payload = (await response.json()) as {
        order?: OrderRecord;
        emailNote?: string;
        error?: string;
      };
      if (!response.ok) {
        setStatusMessage(payload.error || 'Could not dispatch confirmation email.');
        return;
      }
      if (payload.order && onOrderUpdated) {
        onOrderUpdated(payload.order);
      }
      setStatusMessage(
        payload.emailNote ||
          'Confirmation receipt refreshed and saved to your account inbox.'
      );
    } catch {
      setStatusMessage('Unable to reach server right now. Please try again.');
    } finally {
      setResending(false);
    }
  };

  const isExternallySent = order.emailStatus === 'sent';

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#180408]/82 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="email-receipt-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[24px] bg-[#FDF9F3] text-[#2B0A11] shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close confirmation email receipt"
          className="absolute right-4 top-4 z-10 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#FBF6EE] text-[#4A0E1B] hover:bg-[#E3D4C6]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* Email Header Chrome */}
        <div className="border-b border-[#E3D4C6] bg-[#F5ECE0] px-6 py-5 pr-14 sm:px-8">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#6E1426]">
            <Mail className="h-4 w-4" aria-hidden="true" />
            <span>Confirmed Order Email Receipt</span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                isExternallySent
                  ? 'bg-[#2F5D3A]/15 text-[#2F5D3A]'
                  : 'bg-[#4A0E1B]/10 text-[#4A0E1B]'
              }`}
            >
              {isExternallySent ? 'Sent to inbox' : 'Saved in account inbox'}
            </span>
          </div>

          <h2
            id="email-receipt-title"
            className="mt-2 font-serif text-2xl font-normal text-[#3B0A15]"
          >
            Order Confirmed — {order.reference}
          </h2>

          <dl className="mt-3 grid gap-1 text-xs text-[#6E4A50]">
            <div className="flex gap-2">
              <dt className="w-16 shrink-0 font-semibold text-[#4A0E1B]">From</dt>
              <dd>Forma Orders &lt;orders@forma.store&gt;</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-16 shrink-0 font-semibold text-[#4A0E1B]">To</dt>
              <dd className="break-all font-medium text-[#2B0A11]">
                {order.customerEmail}
              </dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-16 shrink-0 font-semibold text-[#4A0E1B]">Date</dt>
              <dd>{formattedDate}</dd>
            </div>
          </dl>
        </div>

        {/* Rendered Email Body */}
        <div className="space-y-5 p-6 sm:p-8">
          <div className="overflow-hidden rounded-2xl border border-[#E3D4C6] bg-white shadow-sm">
            <div className="bg-[#3B0A15] px-6 py-5 text-[#FBF6EE]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-serif text-xl">Forma</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FBF6EE]/15 px-2.5 py-1 text-[11px] font-medium text-[#F3D8BE]">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Confirmed
                </span>
              </div>
              <p className="mt-2 text-sm text-[#E5D2C7]">
                Hi {order.customerName}, thank you for shopping with Forma. Your order is confirmed and queued for dispatch.
              </p>
            </div>

            <div className="space-y-4 p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#FBF6EE] px-4 py-3 text-xs">
                <div>
                  <span className="text-[#6E4A50]">Tracking ID</span>
                  <p className="font-mono text-sm font-semibold text-[#3B0A15]">
                    {order.trackingNumber}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 font-medium text-[#2F5D3A]">
                  <Truck className="h-4 w-4" aria-hidden="true" />
                  <span>{order.estimatedDelivery}</span>
                </div>
              </div>

              <ul className="divide-y divide-[#E3D4C6] text-sm">
                {order.items.map((item) => (
                  <li key={item.id} className="flex justify-between gap-4 py-3">
                    <div>
                      <p className="font-medium text-[#2B0A11]">
                        {item.productName}
                      </p>
                      <p className="text-xs text-[#6E4A50]">
                        Qty {item.quantity} × {formatCurrencyExact(item.unitPricePaise)}
                      </p>
                    </div>
                    <span className="shrink-0 font-semibold tabular-nums text-[#3B0A15]">
                      {formatCurrencyExact(item.lineTotalPaise)}
                    </span>
                  </li>
                ))}
              </ul>

              <dl className="space-y-1.5 border-t border-[#E3D4C6] pt-3 text-sm">
                <div className="flex justify-between text-[#6E4A50]">
                  <dt>Subtotal</dt>
                  <dd className="tabular-nums">
                    {formatCurrencyExact(order.subtotalPaise)}
                  </dd>
                </div>
                <div className="flex justify-between text-[#6E4A50]">
                  <dt>Shipping</dt>
                  <dd className="tabular-nums">
                    {order.shippingPaise === 0
                      ? 'Complimentary'
                      : formatCurrencyExact(order.shippingPaise)}
                  </dd>
                </div>
                <div className="flex justify-between text-[#6E4A50]">
                  <dt>Payment</dt>
                  <dd>{paymentLabel}</dd>
                </div>
                <div className="flex justify-between border-t border-[#D4BFAC] pt-2 text-base font-bold text-[#3B0A15]">
                  <dt>Total</dt>
                  <dd className="tabular-nums">
                    {formatCurrencyExact(order.totalPaise)}
                  </dd>
                </div>
              </dl>

              <div className="rounded-xl border border-[#E3D4C6] bg-[#FDF9F3] p-4 text-xs leading-relaxed">
                <p className="font-semibold uppercase tracking-[0.06em] text-[#6E1426]">
                  Delivering to
                </p>
                <p className="mt-1 font-semibold text-[#2B0A11]">
                  {order.customerName}
                </p>
                <p className="text-[#5D3B41]">{order.addressLine1}</p>
                <p className="text-[#5D3B41]">
                  {order.city}, {order.state} — {order.postalCode}
                </p>
                <p className="text-[#5D3B41]">Phone: {order.phone}</p>
              </div>

              <div className="border-t border-[#E3D4C6] pt-3 text-[11px] leading-relaxed text-[#5D3B41]">
                <p>
                  {BUSINESS_DETAILS.legalName} · {BUSINESS_DETAILS.registeredAddress}
                </p>
                <p className="mt-1">
                  All prices are inclusive of applicable taxes with no hidden fees.{' '}
                  {onManagePreferences ? (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onManagePreferences();
                      }}
                      className="cursor-pointer font-semibold text-[#6E1426] underline underline-offset-2"
                    >
                      Unsubscribe or manage email preferences
                    </button>
                  ) : (
                    'Every dispatched email includes a signed one-click unsubscribe link.'
                  )}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[#4A0E1B]/15 bg-[#F5ECE0] px-4 py-3 text-xs leading-relaxed text-[#4A0E1B]">
            {statusMessage ||
              (isExternallySent
                ? `Dispatched to ${order.customerEmail}.`
                : 'Receipt saved to your account inbox. To deliver live external emails to Gmail/Outlook, add RESEND_API_KEY in the server environment.')}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={handleResend}
              disabled={resending}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[#4A0E1B]/25 bg-white px-4 text-xs font-semibold text-[#4A0E1B] hover:bg-[#F5ECE0] disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${resending ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{resending ? 'Sending…' : 'Send to Email'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[#4A0E1B]/25 bg-white px-4 text-xs font-semibold text-[#4A0E1B] hover:bg-[#F5ECE0]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#2F5D3A]" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy Receipt</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[#4A0E1B] px-5 text-xs font-semibold text-[#FBF6EE] hover:bg-[#6E1426]"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Print Receipt</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
