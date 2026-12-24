import { ArrowRight, Box, Check, Plus, Star, Truck, Zap } from 'lucide-react';
import type { Product } from '../data/products';
import {
  formatCurrency,
  formatRating,
  getDiscountPercent,
  getStockLabel,
} from '../utils/catalog';
import { ImageWithFallback } from './ImageWithFallback';
import { useMagneticTilt } from '../hooks/useMagneticTilt';

interface ProductCardProps {
  product: Product;
  justAdded: boolean;
  onOpenProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onBuyNow: (product: Product) => void;
}

export function ProductCard({
  product,
  justAdded,
  onOpenProduct,
  onQuickAdd,
  onBuyNow,
}: ProductCardProps) {
  const isOutOfStock = product.stock <= 0;
  const stockLabel = getStockLabel(product.stock);
  const discount = getDiscountPercent(product.priceCents, product.mrpCents);
  const { cardRef, mediaRef, glareRef } = useMagneticTilt<
    HTMLElement,
    HTMLDivElement,
    HTMLDivElement
  >({
    maxRotateDeg: 8.5,
    maxShiftPx: 8,
    maxParallaxPx: 10,
    hoverScale: 1.024,
    proximityPaddingPx: 70,
  });

  return (
    <article
      ref={cardRef}
      data-tilt-active="false"
      className="group flex flex-col justify-between overflow-hidden rounded-[22px] border border-[#FBF6EE]/25 bg-[#FDF9F3] shadow-[0_22px_45px_-16px_rgba(0,0,0,0.62),0_2px_6px_rgba(255,244,230,0.12)] ring-1 ring-white/20"
    >
      <div>
        <div className="relative overflow-hidden bg-[#F2E8DB]">
          <button
            type="button"
            onClick={() => onOpenProduct(product)}
            aria-label={`View details and 3D view for ${product.name}`}
            className="block w-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#6E1426]"
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden">
              <div ref={mediaRef} className="h-full w-full">
                <ImageWithFallback
                  src={product.image}
                  alt={product.imageAlt}
                  fallbackLabel={product.name}
                  className="h-full w-full object-cover sepia-[0.04]"
                />
              </div>
              <div
                ref={glareRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-0"
              />
            </div>
          </button>

          {discount > 0 ? (
            <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-[#6E1426] px-2.5 py-1 text-[11px] font-semibold text-[#FBF6EE] shadow-md">
              {discount}% off
            </span>
          ) : null}

          <button
            type="button"
            onClick={() => onOpenProduct(product)}
            aria-label={`Open 360 degree 3D view for ${product.name}`}
            className="absolute bottom-3 right-3 inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-[#1E060B]/88 px-3 text-[11px] font-medium text-[#FBF6EE] shadow-lg backdrop-blur-sm transition-colors hover:bg-[#4A0E1B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FBF6EE]"
          >
            <Box className="h-3.5 w-3.5" aria-hidden="true" />
            <span>3D 360°</span>
          </button>
        </div>

        <div className="px-5 pt-4">
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#6E4A50]">
            <span className="font-semibold uppercase tracking-[0.06em] text-[#6E1426]">
              {product.brand}
            </span>
            <span
              className="inline-flex items-center gap-1 font-medium text-[#4A0E1B]"
              title="Sample catalog rating for storefront demonstration"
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

          <h3 className="mt-1.5 font-serif text-[19px] font-medium leading-[1.26] tracking-[-0.015em] text-[#4A0E1B]">
            <button
              type="button"
              onClick={() => onOpenProduct(product)}
              className="inline-flex cursor-pointer items-center gap-1.5 text-left transition-colors hover:text-[#7D192D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E1426]"
            >
              <ArrowRight
                className="h-4 w-4 shrink-0 -ml-5 opacity-0 transition-all duration-300 ease-out group-hover:ml-0 group-hover:opacity-100"
                aria-hidden="true"
              />
              <span>{product.name}</span>
            </button>
          </h3>

          <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-[#6E4A50]">
            {product.subtitle}
          </p>

          <div className="mt-3 flex flex-wrap items-baseline gap-2">
            <span className="text-[19px] font-semibold tabular-nums text-[#2B0A11]">
              {formatCurrency(product.priceCents)}
            </span>
            {product.mrpCents > product.priceCents ? (
              <span className="text-xs tabular-nums text-[#5D3B41] line-through">
                MRP {formatCurrency(product.mrpCents)}
              </span>
            ) : null}
          </div>

          {product.offers[0] ? (
            <p className="mt-1 line-clamp-1 text-[11px] font-medium text-[#6E1426]">
              {product.offers[0].title}
            </p>
          ) : null}

          <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-[#6E4A50]">
            <span className="inline-flex items-center gap-1 truncate">
              <Truck className="h-3 w-3 shrink-0 text-[#4A0E1B]" aria-hidden="true" />
              <span className="truncate">{product.deliveryEta}</span>
            </span>
            <span
              className={`shrink-0 ${
                isOutOfStock
                  ? 'font-medium text-[#6E1426]'
                  : product.stock <= 4
                  ? 'font-medium text-[#7D192D]'
                  : 'text-[#6E4A50]'
              }`}
            >
              {stockLabel}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2 border-t border-[#E3D4C6]/80 px-4 py-3.5">
        <button
          type="button"
          disabled={isOutOfStock}
          onClick={() => onQuickAdd(product)}
          aria-label={`Add ${product.name} to bag`}
          className={`inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border px-3 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4A0E1B] ${
            isOutOfStock
              ? 'cursor-not-allowed border-[#E3D4C6] bg-[#E3D4C6] text-[#6E4A50]'
              : justAdded
              ? 'border-[#2B0A11] bg-[#2B0A11] text-[#FBF6EE]'
              : 'border-[#6E1426]/30 bg-white text-[#4A0E1B] hover:border-[#6E1426] hover:bg-[#F5ECE0]'
          }`}
        >
          {justAdded ? (
            <>
              <Check className="h-3.5 w-3.5 stroke-[2.2]" aria-hidden="true" />
              <span>Added</span>
            </>
          ) : (
            <>
              <Plus className="h-3.5 w-3.5 stroke-[2.2]" aria-hidden="true" />
              <span>Add</span>
            </>
          )}
        </button>

        <button
          type="button"
          disabled={isOutOfStock}
          onClick={() => onBuyNow(product)}
          aria-label={`Buy ${product.name} now`}
          className="inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1 rounded-full bg-[#6E1426] px-3 text-xs font-semibold text-[#FBF6EE] whitespace-nowrap shadow-sm transition-colors hover:bg-[#4A0E1B] disabled:cursor-not-allowed disabled:bg-[#E3D4C6] disabled:text-[#6E4A50] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4A0E1B]"
        >
          <Zap className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Buy Now</span>
        </button>
      </div>
    </article>
  );
}
