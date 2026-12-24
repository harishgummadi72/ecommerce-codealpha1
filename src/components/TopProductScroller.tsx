import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Box,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react';
import type { Product } from '../data/products';
import {
  formatCurrency,
  formatRating,
  getDiscountPercent,
} from '../utils/catalog';
import { ImageWithFallback } from './ImageWithFallback';
import { useMagneticTilt } from '../hooks/useMagneticTilt';

interface TopProductScrollerProps {
  products: Product[];
  onOpenProduct: (product: Product) => void;
  onBuyNow: (product: Product) => void;
  onFilterUnder1500: () => void;
  onFilterDeals: () => void;
}

export function TopProductScroller({
  products,
  onOpenProduct,
  onBuyNow,
  onFilterUnder1500,
  onFilterDeals,
}: TopProductScrollerProps) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const { cardRef, mediaRef, glareRef } = useMagneticTilt<
    HTMLButtonElement,
    HTMLDivElement,
    HTMLDivElement
  >({
    maxRotateDeg: 9,
    maxShiftPx: 9,
    maxParallaxPx: 10,
    hoverScale: 1.03,
    proximityPaddingPx: 80,
  });

  const marqueeItems = [
    ...products.filter((p) => p.priceCents <= 150000).slice(0, 6),
    ...products.filter((p) => getDiscountPercent(p.priceCents, p.mrpCents) >= 24).slice(0, 6),
  ].filter(
    (item, idx, arr) => arr.findIndex((other) => other.id === item.id) === idx
  );

  const spotlightSlides = [
    {
      id: 'under-1500',
      eyebrow: 'Everyday Studio Picks · Under ₹1,500',
      title: 'Small upgrades, starting at ₹349',
      subtitle:
        'Braided 100W cables, walnut cable anchors, cork coasters, bronze IEMs, and 15W leather chargers — up to 50% off.',
      ctaLabel: 'Shop Under ₹1,500',
      action: onFilterUnder1500,
      product:
        products.find((p) => p.id === 'forma-bronze-iem-earphones') ??
        products.find((p) => p.priceCents <= 150000) ??
        products[0],
      accent: 'from-[#2A0710] via-[#4A0E1B] to-[#6A1B2A]',
    },
    {
      id: 'flash-deals',
      eyebrow: 'Festival Savings · Up to 50% Off',
      title: 'Spin every product in true 3D 360°',
      subtitle:
        'Inspect flagship ANC headphones, studio monitors, and walnut turntables from every angle with illustrative demo offers.',
      ctaLabel: 'Browse 20%+ Off Deals',
      action: onFilterDeals,
      product:
        products.find((p) => p.id === 'sony-wh1000xm5') ??
        products[0],
      accent: 'from-[#1F070C] via-[#3B0A15] to-[#5B2028]',
    },
    {
      id: 'desk-craft',
      eyebrow: 'Wireless Desk & Charging',
      title: 'Leather & Brass 15W Wireless Pad',
      subtitle:
        'Ultra-thin stitched espresso leather charging pad with brushed brass collar. Ships free by tomorrow.',
      ctaLabel: 'View Deal · ₹1,499',
      action: () => {
        const target = products.find((p) => p.id === 'forma-qi-charging-pad');
        if (target) onOpenProduct(target);
      },
      product:
        products.find((p) => p.id === 'forma-qi-charging-pad') ??
        products[0],
      accent: 'from-[#2D0A12] via-[#4A131C] to-[#742830]',
    },
  ];

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % spotlightSlides.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [paused, spotlightSlides.length]);

  const current = spotlightSlides[slideIndex] ?? spotlightSlides[0];
  if (!current || !current.product) return null;

  const currentDiscount = getDiscountPercent(
    current.product.priceCents,
    current.product.mrpCents
  );

  // Duplicate list for seamless infinite scrolling ticker
  const tickerItems = [...marqueeItems, ...marqueeItems];

  return (
    <section
      aria-label="Featured deals and scrolling products"
      className="border-b border-[#FBF6EE]/12 bg-[#320812]"
    >
      {/* Amazon-style auto-scrolling hero spotlight strip */}
      <div
        className={`relative overflow-hidden bg-gradient-to-r ${current.accent}`}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-5 px-5 py-6 sm:flex-row sm:justify-between sm:px-8 lg:px-10 lg:py-7">
          <div className="max-w-xl text-center sm:text-left">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#FBF6EE]/20 bg-[#FBF6EE]/10 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#F3D8BE]">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>{current.eyebrow}</span>
            </div>
            <h2 className="mt-2.5 font-serif text-[clamp(1.45rem,2.6vw,2.2rem)] font-normal leading-[1.12] tracking-[-0.02em] text-[#FBF6EE]">
              {current.title}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#E5D2C7]">
              {current.subtitle}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5 sm:justify-start">
              <button
                type="button"
                onClick={current.action}
                className="h-10 cursor-pointer rounded-full bg-[#FBF6EE] px-5 text-xs font-semibold text-[#3B0A15] shadow-md transition-transform hover:-translate-y-0.5 hover:bg-[#F3E6D3]"
              >
                {current.ctaLabel}
              </button>
              <button
                type="button"
                onClick={() => onBuyNow(current.product)}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[#FBF6EE]/35 bg-[#1F040A]/45 px-5 text-xs font-semibold text-[#FBF6EE] transition-colors hover:bg-[#FBF6EE]/15"
              >
                <Zap className="h-3.5 w-3.5 text-[#F3D8BE]" aria-hidden="true" />
                <span>Buy Now · {formatCurrency(current.product.priceCents)}</span>
              </button>
            </div>
          </div>

          {/* Floating spotlight product preview card */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() =>
                setSlideIndex(
                  (prev) => (prev - 1 + spotlightSlides.length) % spotlightSlides.length
                )
              }
              aria-label="Previous featured offer"
              className="hidden h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#FBF6EE]/25 bg-[#1E050A]/55 text-[#FBF6EE] transition-colors hover:bg-[#FBF6EE]/20 sm:flex"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              ref={cardRef}
              type="button"
              onClick={() => onOpenProduct(current.product)}
              className="group relative flex w-[288px] cursor-pointer items-center gap-3.5 rounded-[20px] border border-[#FBF6EE]/20 bg-[#FDF9F3] p-3 text-left text-[#2B0A11] shadow-[0_24px_48px_-14px_rgba(0,0,0,0.68)] sm:w-[356px]"
            >
              <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-[#F2E8DB]">
                <div ref={mediaRef} className="h-full w-full">
                  <ImageWithFallback
                    src={current.product.image}
                    alt={current.product.imageAlt}
                    fallbackLabel={current.product.name}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div
                  ref={glareRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-0"
                />
                {currentDiscount > 0 && (
                  <span className="absolute left-1.5 top-1.5 rounded-full bg-[#6E1426] px-1.5 py-0.5 text-[10px] font-bold text-[#FBF6EE]">
                    -{currentDiscount}%
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.06em] text-[#6E1426]">
                  <Box className="h-3 w-3" aria-hidden="true" />
                  <span>3D 360° Ready</span>
                </div>
                <p className="mt-0.5 flex items-center gap-1 font-serif text-[15px] font-medium leading-snug text-[#3B0A15]">
                  <ArrowRight
                    className="h-3.5 w-3.5 shrink-0 -ml-4 opacity-0 transition-all duration-300 ease-out group-hover:ml-0 group-hover:opacity-100"
                    aria-hidden="true"
                  />
                  <span className="line-clamp-2">{current.product.name}</span>
                </p>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="text-[15px] font-bold tabular-nums text-[#2B0A11]">
                    {formatCurrency(current.product.priceCents)}
                  </span>
                  {current.product.mrpCents > current.product.priceCents && (
                    <span className="text-[11px] tabular-nums text-[#5D3B41] line-through">
                      {formatCurrency(current.product.mrpCents)}
                    </span>
                  )}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                setSlideIndex((prev) => (prev + 1) % spotlightSlides.length)
              }
              aria-label="Next featured offer"
              className="hidden h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#FBF6EE]/25 bg-[#1E050A]/55 text-[#FBF6EE] transition-colors hover:bg-[#FBF6EE]/20 sm:flex"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Slide dots */}
        <div className="flex justify-center gap-1.5 pb-3">
          {spotlightSlides.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => setSlideIndex(idx)}
              aria-label={`Show offer ${idx + 1}: ${slide.title}`}
              className={`h-1.5 cursor-pointer rounded-full transition-all ${
                idx === slideIndex
                  ? 'w-7 bg-[#F3D8BE]'
                  : 'w-2 bg-[#FBF6EE]/30 hover:bg-[#FBF6EE]/55'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Continuous Horizontal Scrolling Product Strip (Amazon-style moving shelf) */}
      <div className="relative overflow-hidden border-t border-[#FBF6EE]/10 bg-[#25050C] py-3.5">
        <div className="animate-forma-marquee gap-3 px-4">
          {tickerItems.map((item, idx) => {
            const pct = getDiscountPercent(item.priceCents, item.mrpCents);
            return (
              <button
                key={`${item.id}-${idx}`}
                type="button"
                onClick={() => onOpenProduct(item)}
                className="group flex w-[238px] shrink-0 cursor-pointer items-center gap-3 rounded-2xl border border-[#FBF6EE]/15 bg-[#FDF9F3] p-2.5 text-left text-[#2B0A11] shadow-[0_14px_28px_-12px_rgba(0,0,0,0.65)] transition-transform duration-200 hover:-translate-y-1 hover:shadow-[0_20px_36px_-10px_rgba(0,0,0,0.75)]"
              >
                <div className="relative h-14 w-16 shrink-0 overflow-hidden rounded-xl bg-[#F2E8DB]">
                  <ImageWithFallback
                    src={item.image}
                    alt={item.imageAlt}
                    fallbackLabel={item.name}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-serif text-[13px] font-medium text-[#3B0A15]">
                    {item.name}
                  </p>
                  <div className="mt-0.5 flex items-center gap-1.5">
                    <span className="text-[13px] font-bold tabular-nums text-[#2B0A11]">
                      {formatCurrency(item.priceCents)}
                    </span>
                    {pct > 0 && (
                      <span className="rounded-full bg-[#6E1426]/12 px-1.5 py-0.5 text-[10px] font-semibold text-[#6E1426]">
                        {pct}% off
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1 text-[10px] text-[#6E4A50]">
                    <Star className="h-2.5 w-2.5 fill-[#B8860B] text-[#B8860B]" aria-hidden="true" />
                    <span className="tabular-nums">{formatRating(item.ratingTenths)}</span>
                    <span>· 3D view</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
