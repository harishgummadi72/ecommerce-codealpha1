import { ArrowRight, Box, Check, Plus, Star, Tag, Zap } from 'lucide-react';
import type { Product } from '../data/products';
import {
  formatCurrency,
  formatRating,
  getDiscountPercent,
} from '../utils/catalog';
import { ImageWithFallback } from './ImageWithFallback';
import { useMagneticTilt } from '../hooks/useMagneticTilt';

interface DealsStripProps {
  products: Product[];
  recentlyAddedId: string | null;
  onOpenProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onBuyNow: (product: Product) => void;
  onViewAllDeals: () => void;
}

function DealTiltCard({
  product,
  justAdded,
  onOpenProduct,
  onQuickAdd,
  onBuyNow,
}: {
  product: Product;
  justAdded: boolean;
  onOpenProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onBuyNow: (product: Product) => void;
}) {
  const discount = getDiscountPercent(product.priceCents, product.mrpCents);
  const { cardRef, mediaRef, glareRef } = useMagneticTilt<
    HTMLElement,
    HTMLDivElement,
    HTMLDivElement
  >({
    maxRotateDeg: 8,
    maxShiftPx: 7,
    maxParallaxPx: 9,
    hoverScale: 1.022,
    proximityPaddingPx: 64,
  });

  return (
    <article
      ref={cardRef}
      data-tilt-active="false"
      className="group flex w-[274px] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-[22px] border border-[#FBF6EE]/25 bg-[#FDF9F3] text-[#2B0A11] shadow-[0_22px_45px_-16px_rgba(0,0,0,0.62),0_2px_6px_rgba(255,244,230,0.12)] ring-1 ring-white/20 sm:w-[292px]"
    >
      <div>
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F2E8DB]">
          <button
            type="button"
            onClick={() => onOpenProduct(product)}
            aria-label={`Inspect ${product.name} in 3D view`}
            className="block h-full w-full cursor-pointer text-left"
          >
            <div ref={mediaRef} className="h-full w-full">
              <ImageWithFallback
                src={product.image}
                alt={product.imageAlt}
                fallbackLabel={product.name}
                className="h-full w-full object-cover"
              />
            </div>
            <div
              ref={glareRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-0"
            />
          </button>
          <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-[#6E1426] px-2.5 py-1 text-[11px] font-semibold text-[#FBF6EE] shadow-sm">
            {discount}% off
          </span>
          <button
            type="button"
            onClick={() => onOpenProduct(product)}
            className="absolute bottom-3 right-3 inline-flex h-7 cursor-pointer items-center gap-1 rounded-full bg-[#1E060B]/85 px-2.5 text-[11px] font-medium text-[#FBF6EE] backdrop-blur-sm transition-colors hover:bg-[#4A0E1B]"
          >
            <Box className="h-3 w-3" aria-hidden="true" />
            <span>3D View</span>
          </button>
        </div>

        <div className="p-4">
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#6E4A50]">
            <span className="font-semibold uppercase tracking-[0.06em]">
              {product.brand}
            </span>
            <span
              className="inline-flex items-center gap-1 font-medium text-[#4A0E1B]"
              title="Sample catalog rating for demonstration"
            >
              <Star
                className="h-3 w-3 fill-[#B8860B] text-[#B8860B]"
                aria-hidden="true"
              />
              <span className="tabular-nums">
                {formatRating(product.ratingTenths)}
              </span>
              <span className="text-[#5D3B41]">demo</span>
            </span>
          </div>

          <h3 className="mt-1.5 font-serif text-[17px] font-medium text-[#4A0E1B]">
            <button
              type="button"
              onClick={() => onOpenProduct(product)}
              className="flex w-full cursor-pointer items-center gap-1 overflow-hidden text-left hover:text-[#7D192D]"
            >
              <ArrowRight
                className="h-3.5 w-3.5 shrink-0 -ml-4 opacity-0 transition-all duration-300 ease-out group-hover:ml-0 group-hover:opacity-100"
                aria-hidden="true"
              />
              <span className="truncate">{product.name}</span>
            </button>
          </h3>

          <div className="mt-2 flex flex-wrap items-baseline gap-2">
            <span className="text-[17px] font-semibold tabular-nums text-[#2B0A11]">
              {formatCurrency(product.priceCents)}
            </span>
            {product.mrpCents > product.priceCents ? (
              <span className="text-xs tabular-nums text-[#5D3B41] line-through">
                {formatCurrency(product.mrpCents)}
              </span>
            ) : null}
          </div>

          {product.offers[0] ? (
            <p className="mt-1.5 line-clamp-1 text-[11px] font-medium text-[#6E1426]">
              {product.offers[0].title}
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex items-center gap-2 border-t border-[#E3D4C6]/80 px-4 py-3">
        <button
          type="button"
          disabled={product.stock <= 0}
          onClick={() => onQuickAdd(product)}
          aria-label={`Add ${product.name} to bag`}
          className={`inline-flex h-8 flex-1 cursor-pointer items-center justify-center gap-1 rounded-full border px-3 text-xs font-medium transition-colors ${
            justAdded
              ? 'border-[#2B0A11] bg-[#2B0A11] text-[#FBF6EE]'
              : 'border-[#6E1426]/30 bg-white text-[#4A0E1B] hover:border-[#6E1426] hover:bg-[#F5ECE0]'
          }`}
        >
          {justAdded ? (
            <>
              <Check className="h-3 w-3" aria-hidden="true" />
              <span>Added</span>
            </>
          ) : (
            <>
              <Plus className="h-3 w-3" aria-hidden="true" />
              <span>Add</span>
            </>
          )}
        </button>
        <button
          type="button"
          disabled={product.stock <= 0}
          onClick={() => onBuyNow(product)}
          className="inline-flex h-8 flex-1 cursor-pointer items-center justify-center gap-1 rounded-full bg-[#6E1426] px-3 text-xs font-semibold text-[#FBF6EE] transition-colors hover:bg-[#4A0E1B]"
        >
          <Zap className="h-3 w-3" aria-hidden="true" />
          <span>Buy Now</span>
        </button>
      </div>
    </article>
  );
}

export function DealsStrip({
  products,
  recentlyAddedId,
  onOpenProduct,
  onQuickAdd,
  onBuyNow,
  onViewAllDeals,
}: DealsStripProps) {
  const topDeals = [...products]
    .filter((p) => getDiscountPercent(p.priceCents, p.mrpCents) >= 18)
    .sort(
      (a, b) =>
        getDiscountPercent(b.priceCents, b.mrpCents) -
        getDiscountPercent(a.priceCents, a.mrpCents)
    )
    .slice(0, 8);

  if (topDeals.length === 0) return null;

  return (
    <section
      id="deals"
      aria-labelledby="deals-heading"
      className="scroll-mt-20 mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:px-10"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#FBF6EE]/15 pb-6">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.06em] text-[#E8C9B5]">
            <Tag className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Today&apos;s Storefront Offers</span>
          </div>
          <h2
            id="deals-heading"
            className="font-serif text-[clamp(1.75rem,2.8vw,2.4rem)] font-normal leading-[1.12] tracking-[-0.02em] text-[#FBF6EE]"
          >
            Limited-time savings
          </h2>
          <p className="text-sm text-[#E5D2C7]">
            Illustrative demo pricing and sample offers — inclusive of taxes, no real bank charges or hidden fees.
          </p>
        </div>

        <button
          type="button"
          onClick={onViewAllDeals}
          className="h-10 cursor-pointer rounded-full border border-[#FBF6EE]/30 bg-[#3B0A15] px-5 text-sm font-medium text-[#FBF6EE] transition-colors hover:border-[#FBF6EE] hover:bg-[#5E1424]"
        >
          Filter 20%+ off
        </button>
      </div>

      <div className="mt-6 flex snap-x snap-mandatory gap-5 overflow-x-auto pb-8 pt-3">
        {topDeals.map((product) => (
          <DealTiltCard
            key={product.id}
            product={product}
            justAdded={recentlyAddedId === product.id}
            onOpenProduct={onOpenProduct}
            onQuickAdd={onQuickAdd}
            onBuyNow={onBuyNow}
          />
        ))}
      </div>
    </section>
  );
}
