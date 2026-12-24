import { useEffect, useState } from 'react';
import {
  BadgePercent,
  CheckCircle2,
  CreditCard,
  Minus,
  PackageCheck,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  X,
  Zap,
} from 'lucide-react';
import type { Product } from '../data/products';
import {
  formatCurrency,
  formatCurrencyExact,
  formatRating,
  getDiscountPercent,
  getStockLabel,
} from '../utils/catalog';
import { Product3DViewer } from './Product3DViewer';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onBuyNow: (product: Product, quantity: number) => void;
}

export function ProductModal({
  product,
  onClose,
  onAddToCart,
  onBuyNow,
}: ProductModalProps) {
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setQuantity(1);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const isOutOfStock = product.stock <= 0;
  const discount = getDiscountPercent(product.priceCents, product.mrpCents);
  const savingsCents =
    product.mrpCents > product.priceCents ? product.mrpCents - product.priceCents : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#180408]/75 p-3 backdrop-blur-[3px] sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-[24px] bg-[#FDF9F3] text-[#2B0A11] shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="fixed right-6 top-6 z-20 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[#FDF9F3]/95 text-[#4A0E1B] shadow-lg transition-colors hover:bg-[#4A0E1B] hover:text-[#FBF6EE] sm:absolute sm:right-4 sm:top-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E1426]"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="grid items-stretch lg:grid-cols-12">
          {/* Left: Interactive True 3D 360° Product Viewer */}
          <div className="bg-[#F2E9DB] lg:sticky lg:top-0 lg:col-span-6 lg:h-[min(92vh,740px)]">
            <Product3DViewer product={product} discountPct={discount} />
          </div>

          {/* Right: Amazon.in-inspired rich product details */}
          <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#6E4A50]">
                <span className="font-semibold uppercase tracking-[0.08em] text-[#6E1426]">
                  {product.brand}
                </span>
                <span aria-hidden="true">·</span>
                <span>{product.category}</span>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    product.stock <= 4 && product.stock > 0
                      ? 'font-medium text-[#7D192D]'
                      : isOutOfStock
                      ? 'font-medium text-[#6E1426]'
                      : 'text-[#2F5D3A] font-medium'
                  }
                >
                  {getStockLabel(product.stock)}
                </span>
              </div>

              <h2
                id="product-modal-title"
                className="mt-2 font-serif text-[27px] font-normal leading-[1.15] tracking-[-0.015em] text-[#4A0E1B] sm:text-[30px]"
              >
                {product.name}
              </h2>

              <p className="mt-1 text-sm text-[#6E4A50]">{product.subtitle}</p>

              {/* Rating row */}
              <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#4A0E1B] px-2.5 py-0.5 text-xs font-semibold text-[#FBF6EE]">
                  <span className="tabular-nums">
                    {formatRating(product.ratingTenths)}
                  </span>
                  <Star className="h-3 w-3 fill-[#F59E0B] text-[#F59E0B]" aria-hidden="true" />
                </span>
                <span className="text-xs font-medium text-[#5D3B41]">
                  Sample catalog rating (demo — not a verified review)
                </span>
                {product.offerTag ? (
                  <span className="rounded-full bg-[#F2E8DB] px-2.5 py-0.5 text-[11px] font-semibold text-[#6E1426]">
                    {product.offerTag}
                  </span>
                ) : null}
              </div>

              {/* Price block */}
              <div className="mt-4 rounded-[16px] border border-[#E3D4C6] bg-[#FBF6EE] p-4">
                <div className="flex flex-wrap items-baseline gap-2.5">
                  {discount > 0 ? (
                    <span className="text-xl font-medium tabular-nums text-[#8B152B]">
                      -{discount}%
                    </span>
                  ) : null}
                  <span className="text-[28px] font-semibold tabular-nums leading-none text-[#2B0A11]">
                    {formatCurrency(product.priceCents)}
                  </span>
                </div>
                {savingsCents > 0 ? (
                  <p className="mt-1.5 text-xs text-[#5D3B41]">
                    M.R.P.:{' '}
                    <span className="tabular-nums line-through">
                      {formatCurrency(product.mrpCents)}
                    </span>{' '}
                    · Inclusive of all taxes · No hidden fees ·{' '}
                    <span className="font-semibold text-[#2F5D3A]">
                      Demo savings {formatCurrency(savingsCents)}
                    </span>
                  </p>
                ) : (
                  <p className="mt-1.5 text-xs text-[#5D3B41]">
                    Inclusive of all taxes · No hidden fees
                  </p>
                )}
              </div>

              {/* Offers list */}
              {product.offers.length > 0 ? (
                <div className="mt-4">
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-[#4A0E1B]">
                    <BadgePercent className="h-4 w-4 text-[#6E1426]" aria-hidden="true" />
                    <span>Illustrative demo offers (not charged)</span>
                  </h3>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {product.offers.map((offer, idx) => {
                      const spanBoth =
                        product.offers.length % 2 === 1 &&
                        idx === product.offers.length - 1;
                      return (
                        <div
                          key={`${offer.kind}-${offer.title}`}
                          className={`rounded-[12px] border border-[#E3D4C6] bg-[#FDF9F3] p-3 text-xs ${
                            spanBoth ? 'sm:col-span-2' : ''
                          }`}
                        >
                          <div className="flex items-center gap-1.5 font-semibold text-[#6E1426]">
                            <CreditCard className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{offer.kind}</span>
                          </div>
                          <p className="mt-1 font-medium text-[#2B0A11]">
                            {offer.title}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#6E4A50]">
                            {offer.detail}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {/* Delivery & Warranty row */}
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-y border-[#E3D4C6] py-3 text-xs text-[#4A0E1B]">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Truck className="h-4 w-4 text-[#6E1426]" aria-hidden="true" />
                  <span>{product.deliveryEta}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <ShieldCheck className="h-4 w-4 text-[#6E1426]" aria-hidden="true" />
                  <span>{product.warranty}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <PackageCheck className="h-4 w-4 text-[#6E1426]" aria-hidden="true" />
                  <span>7-day easy replacement</span>
                </span>
              </div>

              {/* Purchase Controls */}
              <div className="mt-4 space-y-2.5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div
                    className="flex h-12 items-center justify-between rounded-full border border-[#D4BFAC] bg-[#FBF6EE] px-2 sm:w-32"
                    role="group"
                    aria-label="Quantity"
                  >
                    <button
                      type="button"
                      disabled={quantity <= 1 || isOutOfStock}
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#4A0E1B] transition-colors hover:bg-[#E3D4C6] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <span className="text-sm font-semibold tabular-nums text-[#2B0A11]">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      disabled={quantity >= product.stock || isOutOfStock}
                      onClick={() =>
                        setQuantity((q) => Math.min(product.stock, q + 1))
                      }
                      aria-label="Increase quantity"
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#4A0E1B] transition-colors hover:bg-[#E3D4C6] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={isOutOfStock}
                    onClick={() => {
                      onAddToCart(product, quantity);
                      onClose();
                    }}
                    className="flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full border border-[#6E1426]/35 bg-white px-5 text-sm font-medium text-[#4A0E1B] whitespace-nowrap transition-colors hover:border-[#6E1426] hover:bg-[#F5ECE0] disabled:cursor-not-allowed disabled:bg-[#E3D4C6] disabled:text-[#6E4A50] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4A0E1B]"
                  >
                    <ShoppingBag className="h-4 w-4 stroke-[1.9]" aria-hidden="true" />
                    <span>
                      {isOutOfStock ? 'Out of stock' : 'Add to bag'}
                    </span>
                  </button>
                </div>

                <button
                  type="button"
                  disabled={isOutOfStock}
                  onClick={() => {
                    onBuyNow(product, quantity);
                    onClose();
                  }}
                  className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#6E1426] px-6 text-sm font-semibold text-[#FBF6EE] shadow-md transition-colors hover:bg-[#4A0E1B] disabled:cursor-not-allowed disabled:bg-[#E3D4C6] disabled:text-[#6E4A50]"
                >
                  <Zap className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {isOutOfStock
                      ? 'Unavailable'
                      : `Buy Now — ${formatCurrencyExact(product.priceCents * quantity)}`}
                  </span>
                </button>
              </div>

              {/* Description & Highlights */}
              <p className="mt-5 text-sm leading-[1.68] text-[#6E4A50]">
                {product.description}
              </p>

              {product.highlights.length > 0 ? (
                <div className="mt-4">
                  <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-[#4A0E1B]">
                    About this item
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-[13px] text-[#3E1F25]">
                    {product.highlights.map((bullet) => (
                      <li key={bullet} className="flex items-start gap-2">
                        <CheckCircle2
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6E1426]"
                          aria-hidden="true"
                        />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {/* Technical Specs */}
              <dl className="mt-5 space-y-2 border-t border-[#E3D4C6] pt-4 text-xs">
                <div className="flex justify-between gap-4">
                  <dt className="text-[#6E4A50]">Materials</dt>
                  <dd className="text-right font-medium text-[#2B0A11]">
                    {product.materials}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#6E4A50]">Finish</dt>
                  <dd className="text-right font-medium text-[#2B0A11]">
                    {product.finish}
                  </dd>
                </div>
                {product.specs.map((spec) => (
                  <div key={spec.label} className="flex justify-between gap-4">
                    <dt className="text-[#6E4A50]">{spec.label}</dt>
                    <dd className="text-right font-medium tabular-nums text-[#2B0A11]">
                      {spec.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
