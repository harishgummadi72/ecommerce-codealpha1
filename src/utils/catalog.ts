import {
  FLAT_SHIPPING_CENTS,
  FREE_SHIPPING_THRESHOLD_CENTS,
  type Product,
  type ProductCategory,
} from '../data/products';

export type SortOption =
  | 'featured'
  | 'price-asc'
  | 'price-desc'
  | 'top-rated'
  | 'discount-desc';

export type DealFilter = 'all' | 'under1500' | 'discount20' | 'toprated' | 'instock';

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface CartTotals {
  itemCount: number;
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  remainingForFreeShippingCents: number;
  qualifiesForFreeShipping: boolean;
}

export function formatCurrency(paise: number): string {
  const rupees = paise / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: paise % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(rupees);
}

export function formatCurrencyExact(paise: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(paise / 100);
}

export function getDiscountPercent(priceCents: number, mrpCents: number): number {
  if (!Number.isFinite(priceCents) || !Number.isFinite(mrpCents)) return 0;
  if (mrpCents <= priceCents || mrpCents <= 0) return 0;
  return Math.round(((mrpCents - priceCents) / mrpCents) * 100);
}

export function formatRating(ratingTenths: number): string {
  const safe = Math.max(0, Math.min(50, ratingTenths || 0));
  return (safe / 10).toFixed(1);
}

export function formatReviewCount(count: number): string {
  return new Intl.NumberFormat('en-IN').format(Math.max(0, Math.round(count || 0)));
}

export function filterAndSortProducts(
  products: Product[],
  options: {
    category: 'All' | ProductCategory;
    query: string;
    sort: SortOption;
    dealFilter?: DealFilter;
  }
): Product[] {
  const normalizedQuery = options.query.trim().toLowerCase();
  const dealFilter = options.dealFilter ?? 'all';

  const filtered = products.filter((product) => {
    const matchesCategory =
      options.category === 'All' || product.category === options.category;
    if (!matchesCategory) {
      return false;
    }

    if (dealFilter === 'under1500') {
      if (product.priceCents > 150000) {
        return false;
      }
    } else if (dealFilter === 'discount20') {
      if (getDiscountPercent(product.priceCents, product.mrpCents) < 20) {
        return false;
      }
    } else if (dealFilter === 'toprated') {
      if (product.ratingTenths < 47) {
        return false;
      }
    } else if (dealFilter === 'instock') {
      if (product.stock <= 0) {
        return false;
      }
    }

    if (!normalizedQuery) {
      return true;
    }
    const haystack = [
      product.name,
      product.brand,
      product.category,
      product.subtitle,
      product.description,
      product.materials,
      product.finish,
      product.offerTag,
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(normalizedQuery);
  });

  const sorted = [...filtered];
  if (options.sort === 'price-asc') {
    sorted.sort((a, b) => a.priceCents - b.priceCents);
  } else if (options.sort === 'price-desc') {
    sorted.sort((a, b) => b.priceCents - a.priceCents);
  } else if (options.sort === 'top-rated') {
    sorted.sort(
      (a, b) => b.ratingTenths - a.ratingTenths || b.reviewCount - a.reviewCount
    );
  } else if (options.sort === 'discount-desc') {
    sorted.sort(
      (a, b) =>
        getDiscountPercent(b.priceCents, b.mrpCents) -
        getDiscountPercent(a.priceCents, a.mrpCents)
    );
  } else {
    sorted.sort(
      (a, b) => Number(b.featured) - Number(a.featured) || b.reviewCount - a.reviewCount
    );
  }

  return sorted;
}

export function addToCart(
  cart: CartItem[],
  product: Product,
  quantityToAdd = 1
): CartItem[] {
  if (product.stock <= 0 || quantityToAdd <= 0) {
    return cart;
  }
  const existing = cart.find((item) => item.productId === product.id);
  if (!existing) {
    return [
      ...cart,
      {
        productId: product.id,
        quantity: Math.min(quantityToAdd, product.stock),
      },
    ];
  }
  return cart.map((item) =>
    item.productId === product.id
      ? {
          ...item,
          quantity: Math.min(item.quantity + quantityToAdd, product.stock),
        }
      : item
  );
}

export function updateCartQuantity(
  cart: CartItem[],
  productId: string,
  nextQuantity: number,
  maxStock: number
): CartItem[] {
  if (nextQuantity <= 0) {
    return cart.filter((item) => item.productId !== productId);
  }
  const clamped = Math.min(nextQuantity, Math.max(1, maxStock));
  return cart.map((item) =>
    item.productId === productId ? { ...item, quantity: clamped } : item
  );
}

export function removeFromCart(cart: CartItem[], productId: string): CartItem[] {
  return cart.filter((item) => item.productId !== productId);
}

export function calculateCartTotals(
  cart: CartItem[],
  products: Product[]
): CartTotals {
  const productMap = new Map(products.map((p) => [p.id, p]));
  let itemCount = 0;
  let subtotalCents = 0;

  for (const item of cart) {
    const product = productMap.get(item.productId);
    if (!product || item.quantity <= 0) {
      continue;
    }
    const validQty = Math.min(item.quantity, product.stock);
    itemCount += validQty;
    subtotalCents += product.priceCents * validQty;
  }

  if (subtotalCents === 0) {
    return {
      itemCount: 0,
      subtotalCents: 0,
      shippingCents: 0,
      totalCents: 0,
      remainingForFreeShippingCents: FREE_SHIPPING_THRESHOLD_CENTS,
      qualifiesForFreeShipping: false,
    };
  }

  const qualifiesForFreeShipping = subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS;
  const shippingCents = qualifiesForFreeShipping ? 0 : FLAT_SHIPPING_CENTS;
  const remainingForFreeShippingCents = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD_CENTS - subtotalCents
  );

  return {
    itemCount,
    subtotalCents,
    shippingCents,
    totalCents: subtotalCents + shippingCents,
    remainingForFreeShippingCents,
    qualifiesForFreeShipping,
  };
}

export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function getStockLabel(stock: number): string {
  if (stock <= 0) return 'Out of stock';
  if (stock <= 4) return `Only ${stock} left`;
  return 'In stock';
}
