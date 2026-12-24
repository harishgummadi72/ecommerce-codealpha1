export const FREE_SHIPPING_THRESHOLD_PAISE = 1500000; // ₹15,000.00
export const FLAT_SHIPPING_PAISE = 49900; // ₹499.00

export type PaymentMethod = 'card' | 'upi' | 'cod';

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  card: 'Card (Demo)',
  upi: 'UPI (Demo)',
  cod: 'Cash on Delivery (Demo)',
};

export interface DeliveryDetailsInput {
  customerName: string;
  customerEmail: string;
  phone: string;
  addressLine1: string;
  city: string;
  state: string;
  postalCode: string;
  paymentMethod: PaymentMethod;
}

export interface OrderItemRequest {
  productId: string;
  quantity: number;
}

export interface AuthoritativeProduct {
  id: string;
  name: string;
  pricePaise: number;
  stock: number;
}

export interface ComputedOrderLine {
  productId: string;
  productName: string;
  unitPricePaise: number;
  quantity: number;
  lineTotalPaise: number;
}

export interface ComputedOrderTotals {
  items: ComputedOrderLine[];
  subtotalPaise: number;
  shippingPaise: number;
  totalPaise: number;
}

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INDIAN_PIN_REGEX = /^[1-9][0-9]{5}$/;
const PHONE_DIGITS_REGEX = /^[0-9]{10,13}$/;

export function isValidPaymentMethod(value: unknown): value is PaymentMethod {
  return value === 'card' || value === 'upi' || value === 'cod';
}

export function validateDeliveryDetails(
  raw: unknown
): ValidationResult<DeliveryDetailsInput> {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Please provide your delivery details.' };
  }
  const input = raw as Record<string, unknown>;
  const customerName =
    typeof input['customerName'] === 'string'
      ? input['customerName'].trim()
      : '';
  const customerEmail =
    typeof input['customerEmail'] === 'string'
      ? input['customerEmail'].trim()
      : '';
  const phone =
    typeof input['phone'] === 'string' ? input['phone'].trim() : '';
  const addressLine1 =
    typeof input['addressLine1'] === 'string'
      ? input['addressLine1'].trim()
      : '';
  const city = typeof input['city'] === 'string' ? input['city'].trim() : '';
  const state = typeof input['state'] === 'string' ? input['state'].trim() : '';
  const postalCode =
    typeof input['postalCode'] === 'string' ? input['postalCode'].trim() : '';
  const paymentMethod = input['paymentMethod'];

  if (customerName.length < 2 || customerName.length > 100) {
    return { ok: false, error: 'Please enter your full name.' };
  }
  if (!EMAIL_REGEX.test(customerEmail) || customerEmail.length > 160) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  const phoneDigits = phone.replace(/[\s\-+()]/g, '');
  if (!PHONE_DIGITS_REGEX.test(phoneDigits)) {
    return {
      ok: false,
      error: 'Please enter a valid phone number (10 to 13 digits).',
    };
  }
  if (addressLine1.length < 5 || addressLine1.length > 240) {
    return { ok: false, error: 'Please enter your complete street address.' };
  }
  if (city.length < 2 || city.length > 80) {
    return { ok: false, error: 'Please enter your city.' };
  }
  if (state.length < 2 || state.length > 80) {
    return { ok: false, error: 'Please enter your state.' };
  }
  if (!INDIAN_PIN_REGEX.test(postalCode)) {
    return {
      ok: false,
      error: 'Please enter a valid 6-digit Indian PIN code.',
    };
  }
  if (!isValidPaymentMethod(paymentMethod)) {
    return { ok: false, error: 'Please select a payment option.' };
  }

  return {
    ok: true,
    value: {
      customerName,
      customerEmail,
      phone,
      addressLine1,
      city,
      state,
      postalCode,
      paymentMethod,
    },
  };
}

export function validateOrderItems(
  raw: unknown
): ValidationResult<OrderItemRequest[]> {
  if (!Array.isArray(raw) || raw.length === 0) {
    return { ok: false, error: 'Your shopping bag is empty.' };
  }
  if (raw.length > 25) {
    return { ok: false, error: 'Too many line items in a single order.' };
  }

  const merged = new Map<string, number>();

  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') {
      return { ok: false, error: 'Invalid item in order request.' };
    }
    const item = entry as Record<string, unknown>;
    const productId =
      typeof item['productId'] === 'string' ? item['productId'].trim() : '';
    const quantity = item['quantity'];

    if (!productId || productId.length > 100) {
      return { ok: false, error: 'Invalid product identifier in bag.' };
    }
    if (
      typeof quantity !== 'number' ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 99
    ) {
      return {
        ok: false,
        error: 'Each item quantity must be a whole number between 1 and 99.',
      };
    }

    const nextQty = (merged.get(productId) ?? 0) + quantity;
    if (nextQty > 99) {
      return {
        ok: false,
        error: 'Quantity per item cannot exceed 99 units.',
      };
    }
    merged.set(productId, nextQty);
  }

  return {
    ok: true,
    value: Array.from(merged.entries()).map(([productId, quantity]) => ({
      productId,
      quantity,
    })),
  };
}

export function computeAuthoritativeOrderTotals(
  requestedItems: OrderItemRequest[],
  catalogProducts: AuthoritativeProduct[]
): ValidationResult<ComputedOrderTotals> {
  if (requestedItems.length === 0) {
    return { ok: false, error: 'Your shopping bag is empty.' };
  }

  const productMap = new Map(catalogProducts.map((p) => [p.id, p]));
  const items: ComputedOrderLine[] = [];
  let subtotalPaise = 0;

  for (const req of requestedItems) {
    const product = productMap.get(req.productId);
    if (!product) {
      return {
        ok: false,
        error: 'One of the items in your bag is no longer available.',
      };
    }
    if (product.stock <= 0) {
      return {
        ok: false,
        error: `${product.name} is currently out of stock.`,
      };
    }
    if (req.quantity > product.stock) {
      return {
        ok: false,
        error: `Only ${product.stock} ${product.stock === 1 ? 'unit' : 'units'} of ${product.name} ${product.stock === 1 ? 'is' : 'are'} currently available.`,
      };
    }

    const lineTotalPaise = product.pricePaise * req.quantity;
    subtotalPaise += lineTotalPaise;
    items.push({
      productId: product.id,
      productName: product.name,
      unitPricePaise: product.pricePaise,
      quantity: req.quantity,
      lineTotalPaise,
    });
  }

  const shippingPaise =
    subtotalPaise >= FREE_SHIPPING_THRESHOLD_PAISE ? 0 : FLAT_SHIPPING_PAISE;

  return {
    ok: true,
    value: {
      items,
      subtotalPaise,
      shippingPaise,
      totalPaise: subtotalPaise + shippingPaise,
    },
  };
}

export function formatOrderReference(
  year: number,
  randomSuffix: string
): string {
  const cleanSuffix = randomSuffix.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  return `FRM-${year}-${cleanSuffix}`;
}

export function formatTrackingNumber(randomSuffix: string): string {
  const cleanSuffix = randomSuffix.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  return `FRM-IN-${cleanSuffix}`;
}

export type TrackingStage =
  | 'confirmed'
  | 'packed'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered';

export interface TrackingStepMeta {
  id: TrackingStage;
  label: string;
  description: string;
}

export const TRACKING_STEPS: TrackingStepMeta[] = [
  {
    id: 'confirmed',
    label: 'Order confirmed',
    description: 'Order received and confirmation email receipt generated.',
  },
  {
    id: 'packed',
    label: 'Packed at studio',
    description: 'Inspected, foam-cushioned, and sealed with GST invoice.',
  },
  {
    id: 'shipped',
    label: 'Shipped',
    description: 'Handed to Forma Express courier hub for inter-city transit.',
  },
  {
    id: 'out_for_delivery',
    label: 'Out for delivery',
    description: 'With your local delivery partner for doorstep handoff.',
  },
  {
    id: 'delivered',
    label: 'Delivered',
    description: 'Package delivered and signed at your chosen address.',
  },
];

export function isValidTrackingStage(value: unknown): value is TrackingStage {
  return (
    value === 'confirmed' ||
    value === 'packed' ||
    value === 'shipped' ||
    value === 'out_for_delivery' ||
    value === 'delivered'
  );
}

export function getTrackingStageIndex(stage: string): number {
  const idx = TRACKING_STEPS.findIndex((s) => s.id === stage);
  return idx >= 0 ? idx : 0;
}

export function canChangeOrderAddress(stage: string): boolean {
  return stage !== 'out_for_delivery' && stage !== 'delivered';
}

export interface AddressInput {
  label: string;
  fullName: string;
  phone: string;
  addressLine1: string;
  city: string;
  state: string;
  postalCode: string;
  isDefault?: boolean;
}

export function validateAddressInput(
  raw: unknown
): ValidationResult<AddressInput> {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Please fill in your address details.' };
  }
  const input = raw as Record<string, unknown>;
  const rawLabel =
    typeof input['label'] === 'string' && input['label'].trim()
      ? input['label'].trim()
      : 'Home';
  const fullName =
    typeof input['fullName'] === 'string' ? input['fullName'].trim() : '';
  const phone =
    typeof input['phone'] === 'string' ? input['phone'].trim() : '';
  const addressLine1 =
    typeof input['addressLine1'] === 'string'
      ? input['addressLine1'].trim()
      : '';
  const city = typeof input['city'] === 'string' ? input['city'].trim() : '';
  const state = typeof input['state'] === 'string' ? input['state'].trim() : '';
  const postalCode =
    typeof input['postalCode'] === 'string' ? input['postalCode'].trim() : '';
  const isDefault = Boolean(input['isDefault']);

  if (rawLabel.length > 32) {
    return { ok: false, error: 'Address label must be under 32 characters.' };
  }
  if (fullName.length < 2 || fullName.length > 100) {
    return { ok: false, error: 'Please enter the recipient full name.' };
  }
  const phoneDigits = phone.replace(/[\s\-+()]/g, '');
  if (!PHONE_DIGITS_REGEX.test(phoneDigits)) {
    return {
      ok: false,
      error: 'Please enter a valid phone number (10 to 13 digits).',
    };
  }
  if (addressLine1.length < 5 || addressLine1.length > 240) {
    return { ok: false, error: 'Please enter the complete street address.' };
  }
  if (city.length < 2 || city.length > 80) {
    return { ok: false, error: 'Please enter a valid city.' };
  }
  if (state.length < 2 || state.length > 80) {
    return { ok: false, error: 'Please enter a valid state.' };
  }
  if (!INDIAN_PIN_REGEX.test(postalCode)) {
    return {
      ok: false,
      error: 'Please enter a valid 6-digit Indian PIN code.',
    };
  }

  return {
    ok: true,
    value: {
      label: rawLabel,
      fullName,
      phone,
      addressLine1,
      city,
      state,
      postalCode,
      isDefault,
    },
  };
}

