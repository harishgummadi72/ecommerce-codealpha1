import type { OrderDto } from '../db/queries.ts';
import { BUSINESS_DETAILS, escapeHtmlServer } from '../utils/compliance.ts';
import { PAYMENT_METHOD_LABELS, type PaymentMethod } from '../utils/orders.ts';
import { signUnsubscribeToken } from './local-auth.ts';

function formatInrServer(paise: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: paise % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(paise / 100);
}

export function buildUnsubscribeUrl(email: string, baseUrl?: string): string {
  const token = signUnsubscribeToken(email);
  const path = `/api/email/unsubscribe?token=${encodeURIComponent(token)}`;
  const cleanBase = baseUrl?.trim().replace(/\/+$/, '');
  return cleanBase ? `${cleanBase}${path}` : path;
}

export function buildOrderConfirmationEmail(
  order: OrderDto,
  options?: { baseUrl?: string; unsubscribeUrl?: string }
): {
  subject: string;
  html: string;
  text: string;
  unsubscribeUrl: string;
} {
  const paymentLabel =
    PAYMENT_METHOD_LABELS[order.paymentMethod as PaymentMethod] ??
    order.paymentMethod;
  const subject = `Order Confirmed — ${order.reference} | Forma`;
  const unsubscribeUrl =
    options?.unsubscribeUrl ?? buildUnsubscribeUrl(order.customerEmail, options?.baseUrl);

  const itemsText = order.items
    .map(
      (item) =>
        `• ${item.productName} × ${item.quantity} — ${formatInrServer(item.lineTotalPaise)}`
    )
    .join('\n');

  const text = [
    `Hello ${order.customerName},`,
    ``,
    `Thank you for your order with Forma! Your order is confirmed.`,
    ``,
    `Order Reference: ${order.reference}`,
    `Tracking Number: ${order.trackingNumber}`,
    `Estimated Delivery: ${order.estimatedDelivery}`,
    `Payment Method: ${paymentLabel}`,
    ``,
    `Items:`,
    itemsText,
    ``,
    `Subtotal: ${formatInrServer(order.subtotalPaise)}`,
    `Shipping: ${order.shippingPaise === 0 ? 'Complimentary' : formatInrServer(order.shippingPaise)}`,
    `Total (inclusive of all taxes, no hidden fees): ${formatInrServer(order.totalPaise)}`,
    ``,
    `Delivering to:`,
    `${order.customerName}`,
    `${order.addressLine1}`,
    `${order.city}, ${order.state} — ${order.postalCode}`,
    `Phone: ${order.phone}`,
    ``,
    `Track your shipment anytime from Your Orders inside Forma.`,
    ``,
    `---`,
    `${BUSINESS_DETAILS.legalName}`,
    `${BUSINESS_DETAILS.registeredAddress}`,
    `Support: ${BUSINESS_DETAILS.supportEmail}`,
    `Unsubscribe from optional studio emails: ${unsubscribeUrl}`,
  ].join('\n');

  const rowsHtml = order.items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #eadfce;color:#2b1116;font-size:14px;">
          ${escapeHtmlServer(item.productName)} <span style="color:#5d3b41;">× ${item.quantity}</span>
        </td>
        <td style="padding:10px 0;border-bottom:1px solid #eadfce;color:#2b1116;font-size:14px;text-align:right;font-weight:600;">
          ${formatInrServer(item.lineTotalPaise)}
        </td>
      </tr>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#f5ede0;font-family:Inter,Arial,sans-serif;color:#2b1116;">
    <div style="max-width:560px;margin:0 auto;background:#fdf9f3;border:1px solid #e6d7c5;border-radius:16px;overflow:hidden;">
      <div style="background:#3b0a15;color:#fbf6ee;padding:24px 28px;">
        <div style="font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#e8c9b5;">Forma Studio</div>
        <h1 style="margin:8px 0 4px;font-family:Georgia,serif;font-weight:400;font-size:26px;">Order Confirmed</h1>
        <p style="margin:0;font-size:13px;color:#eadfd4;">Reference ${escapeHtmlServer(order.reference)} · Tracking ${escapeHtmlServer(order.trackingNumber)}</p>
      </div>
      <div style="padding:24px 28px;">
        <p style="margin:0 0 16px;font-size:14px;line-height:1.5;">
          Hi ${escapeHtmlServer(order.customerName)}, your order is confirmed and queued at our studio warehouse. ${escapeHtmlServer(order.estimatedDelivery)}.
        </p>
        <table style="width:100%;border-collapse:collapse;margin-bottom:16px;">
          ${rowsHtml}
          <tr>
            <td style="padding:10px 0 4px;font-size:13px;color:#5d3b41;">Subtotal</td>
            <td style="padding:10px 0 4px;font-size:13px;text-align:right;">${formatInrServer(order.subtotalPaise)}</td>
          </tr>
          <tr>
            <td style="padding:4px 0;font-size:13px;color:#5d3b41;">Shipping</td>
            <td style="padding:4px 0;font-size:13px;text-align:right;">${order.shippingPaise === 0 ? 'Complimentary' : formatInrServer(order.shippingPaise)}</td>
          </tr>
          <tr>
            <td style="padding:10px 0 0;font-size:15px;font-weight:700;border-top:1px solid #d9c7b1;">Total (tax inclusive)</td>
            <td style="padding:10px 0 0;font-size:15px;font-weight:700;text-align:right;border-top:1px solid #d9c7b1;">${formatInrServer(order.totalPaise)}</td>
          </tr>
        </table>
        <div style="background:#f5ede0;border-radius:12px;padding:14px 16px;font-size:13px;line-height:1.5;">
          <div style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#5d3b41;margin-bottom:4px;">Delivery Address</div>
          <strong>${escapeHtmlServer(order.customerName)}</strong><br/>
          ${escapeHtmlServer(order.addressLine1)}<br/>
          ${escapeHtmlServer(order.city)}, ${escapeHtmlServer(order.state)} — ${escapeHtmlServer(order.postalCode)}<br/>
          Phone: ${escapeHtmlServer(order.phone)}
        </div>
        <div style="margin-top:20px;padding-top:14px;border-top:1px solid #eadfce;font-size:11px;line-height:1.55;color:#5d3b41;">
          ${escapeHtmlServer(BUSINESS_DETAILS.legalName)} · ${escapeHtmlServer(BUSINESS_DETAILS.registeredAddress)}<br/>
          You received this transactional receipt because you placed an order. No hidden fees apply.
          <a href="${escapeHtmlServer(unsubscribeUrl)}" style="color:#6e1426;font-weight:600;">Unsubscribe from optional studio emails</a>
        </div>
      </div>
    </div>
  </body>
</html>`;

  return { subject, html, text, unsubscribeUrl };
}

export async function dispatchOrderConfirmationEmail(
  order: OrderDto,
  options?: { baseUrl?: string }
): Promise<{
  status: 'sent' | 'saved_in_app';
  note: string;
  unsubscribeUrl: string;
}> {
  const email = buildOrderConfirmationEmail(order, options);
  const apiKey = process.env['RESEND_API_KEY']?.trim();
  const fromAddress =
    process.env['ORDER_EMAIL_FROM']?.trim() || 'Forma Orders <onboarding@resend.dev>';

  if (!apiKey) {
    return {
      status: 'saved_in_app',
      note: 'Confirmation receipt saved to your account inbox. Add RESEND_API_KEY on the server to deliver live external emails.',
      unsubscribeUrl: email.unsubscribeUrl,
    };
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [order.customerEmail],
        subject: email.subject,
        html: email.html,
        text: email.text,
        headers: {
          'List-Unsubscribe': `<${email.unsubscribeUrl}>`,
        },
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text().catch(() => '');
      console.error('Resend API email failed:', response.status, errorBody);
      return {
        status: 'saved_in_app',
        note: 'Email provider rejected delivery right now; your receipt is safely saved in your account.',
        unsubscribeUrl: email.unsubscribeUrl,
      };
    }

    return {
      status: 'sent',
      note: `Confirmation email sent to ${order.customerEmail}.`,
      unsubscribeUrl: email.unsubscribeUrl,
    };
  } catch (error) {
    console.error('Resend email network error:', error);
    return {
      status: 'saved_in_app',
      note: 'Could not reach email provider right now; your receipt is safely saved in your account.',
      unsubscribeUrl: email.unsubscribeUrl,
    };
  }
}
