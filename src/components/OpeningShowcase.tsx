import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { Product } from '../data/products';
import { formatCurrency } from '../utils/catalog';
import {
  formatSlideNumber,
  getCircularOffset,
  normalizeSlideIndex,
} from '../utils/showcase';
import { ImageWithFallback } from './ImageWithFallback';
import { useMagneticTilt } from '../hooks/useMagneticTilt';

interface OpeningShowcaseProps {
  products: Product[];
  onEnterStore: () => void;
  onExploreProduct: (product: Product) => void;
}

const SLIDE_LABELS: Record<string, string> = {
  'reference-monitors-m2': 'Studio Monitors',
  's1-open-back-headphones': 'Open-Back Sound',
  'mono-belt-turntable': 'Vinyl Turntable',
  'solis-task-lamp': 'Task Lighting',
  'atelier-desk-valet': 'Desk Valet Set',
  'sony-wh1000xm5': 'Sony WH-1000XM5',
  'forma-bronze-iem-earphones': 'Bronze IEMs',
};

const SLIDE_TITLES: Record<string, string> = {
  'reference-monitors-m2': 'Reference Monitors',
  's1-open-back-headphones': 'Open-Back Headphones',
  'mono-belt-turntable': 'Mono Turntable',
  'solis-task-lamp': 'Solis Task Lamp',
  'atelier-desk-valet': 'Walnut Valet Set',
  'sony-wh1000xm5': 'WH-1000XM5 ANC',
  'forma-bronze-iem-earphones': 'Bronze Studio IEMs',
};

function IntroTiltCard({
  product,
  isCenter,
  displayTitle,
  onSelect,
}: {
  product: Product;
  isCenter: boolean;
  displayTitle: string;
  onSelect: () => void;
}) {
  const { cardRef, mediaRef, glareRef } = useMagneticTilt<
    HTMLDivElement,
    HTMLDivElement,
    HTMLDivElement
  >(
    {
      maxRotateDeg: 7.5,
      maxShiftPx: 10,
      maxParallaxPx: 12,
      hoverScale: 1.028,
      proximityPaddingPx: 84,
    },
    isCenter
  );

  return (
    <div
      ref={cardRef}
      data-tilt-active="false"
      className={`group relative aspect-[4/3] w-full overflow-hidden rounded-[24px] border bg-[#330711] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.65)] sm:aspect-[16/10] ${
        isCenter
          ? 'border-[#FBF6EE]/45 ring-1 ring-[#FBF6EE]/15'
          : 'border-[#FBF6EE]/20'
      }`}
    >
      <div ref={mediaRef} className="h-full w-full">
        <ImageWithFallback
          src={product.image}
          alt={product.imageAlt}
          fallbackLabel={product.name}
          loading="eager"
          className={`h-full w-full object-cover sepia-[0.08] ${
            isCenter ? 'scale-100' : 'scale-105'
          }`}
        />
      </div>

      {/* Specular pointer glare */}
      {isCenter ? (
        <div
          ref={glareRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0"
        />
      ) : null}

      {/* Measured top scrim so category & price have strong contrast over sunlit cream */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#24060D]/78 via-[#24060D]/32 to-transparent"
      />

      {/* Balanced bottom scrim so ivory serif headline pops cleanly */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#24060D]/90 via-[#4A0E1B]/45 to-transparent"
      />

      {/* Frosted ivory glass edge sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[24px] border border-[#FBF6EE]/20"
      />

      {/* Clickable overlay */}
      <button
        type="button"
        tabIndex={isCenter ? 0 : -1}
        onClick={onSelect}
        aria-label={
          isCenter ? `Explore ${product.name}` : `Preview ${product.name}`
        }
        className="absolute inset-0 flex cursor-pointer flex-col justify-between p-5 text-left focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#FBF6EE] sm:p-8"
      >
        <div className="flex items-center justify-between gap-3 text-xs font-medium text-[#FBF6EE]">
          <span>{product.category}</span>
          <span className="tabular-nums text-[#FBF6EE]">
            {formatCurrency(product.priceCents)}
          </span>
        </div>

        <div className="space-y-2">
          <h2 className="flex items-center gap-2.5 font-serif text-[clamp(1.45rem,3.4vw,2.65rem)] font-normal leading-[1.08] tracking-[-0.02em] text-[#FBF6EE] [text-wrap:balance]">
            {isCenter ? (
              <ArrowRight
                className="h-6 w-6 shrink-0 -translate-x-2 opacity-0 transition-all duration-300 ease-out group-hover:translate-x-0 group-hover:opacity-100"
                aria-hidden="true"
              />
            ) : null}
            <span>{displayTitle}</span>
          </h2>

          {isCenter ? (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="max-w-[34ch] text-xs text-[#E5D2C7] sm:text-sm">
                {product.subtitle}
              </p>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#FBF6EE] underline decoration-[#FBF6EE]/45 underline-offset-4 sm:text-sm">
                <span>View object</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
              </span>
            </div>
          ) : null}
        </div>
      </button>
    </div>
  );
}

export function OpeningShowcase({
  products,
  onEnterStore,
  onExploreProduct,
}: OpeningShowcaseProps) {
  const [phase, setPhase] = useState<'reveal' | 'showcase' | 'exiting'>('reveal');
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const touchStartXRef = useRef<number | null>(null);
  const exitTimerRef = useRef<number | null>(null);
  const total = products.length;

  const activeProduct = products[activeIndex] ?? products[0];

  const triggerExit = useCallback(
    (callback: () => void) => {
      if (phase === 'exiting') return;
      setPhase('exiting');
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
      exitTimerRef.current = window.setTimeout(() => {
        callback();
      }, 420);
    },
    [phase]
  );

  const goToNext = useCallback(() => {
    setActiveIndex((prev) => normalizeSlideIndex(prev + 1, total));
  }, [total]);

  const goToPrev = useCallback(() => {
    setActiveIndex((prev) => normalizeSlideIndex(prev - 1, total));
  }, [total]);

  // Brief atmospheric brand reveal before sweeping into the interactive slide deck
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPhase((current) => (current === 'reveal' ? 'showcase' : current));
    }, 900);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
    };
  }, []);

  // Gentle auto-advance while in showcase phase
  useEffect(() => {
    if (phase !== 'showcase' || isPaused || total <= 1) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const interval = window.setInterval(goToNext, 3400);
    return () => window.clearInterval(interval);
  }, [phase, isPaused, total, goToNext]);

  // Lock background scroll while opening slide is active
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        setPhase((p) => (p === 'reveal' ? 'showcase' : p));
        goToNext();
      } else if (e.key === 'ArrowLeft') {
        setPhase((p) => (p === 'reveal' ? 'showcase' : p));
        goToPrev();
      } else if (e.key === 'Escape') {
        triggerExit(onEnterStore);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goToNext, goToPrev, onEnterStore, triggerExit]);

  // Subtle floating warm ivory cream dust particles matching the video atmosphere
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    let animationId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const count = Math.min(72, Math.max(36, Math.floor((width * height) / 22000)));
    const particles = Array.from({ length: count }, (_, i) => ({
      x: ((i * 197.3) % 1000) / 1000 * width,
      y: ((i * 353.7) % 1000) / 1000 * height,
      r: 0.9 + (i % 4) * 0.55,
      vx: ((i % 7) - 3) * 0.08,
      vy: -0.14 - (i % 5) * 0.05,
      alpha: 0.14 + (i % 6) * 0.07,
    }));

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        if (!prefersReduced) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.y < -10) {
            p.y = height + 10;
            p.x = (p.x + width * 0.37) % width;
          }
          if (p.x < -10) p.x = width + 10;
          if (p.x > width + 10) p.x = -10;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(251, 246, 238, ${p.alpha})`;
        ctx.fill();
      }
      if (!prefersReduced) {
        animationId = window.requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      if (animationId) window.cancelAnimationFrame(animationId);
    };
  }, []);

  if (!activeProduct) return null;

  return (
    <div
      role="region"
      aria-label="Forma opening product showcase"
      data-testid="opening-showcase"
      data-phase={phase}
      className={`fixed inset-0 z-50 flex flex-col justify-between overflow-hidden bg-[#24060D] text-[#FBF6EE] transition-all duration-[420ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
        phase === 'exiting' ? 'pointer-events-none scale-[1.03] opacity-0' : 'scale-100 opacity-100'
      }`}
      style={{
        backgroundImage:
          'radial-gradient(circle at 58% 46%, rgba(110, 20, 38, 0.72) 0%, rgba(74, 14, 27, 0.9) 42%, rgba(36, 6, 13, 1) 100%)',
      }}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={(e) => {
        touchStartXRef.current = e.touches[0]?.clientX ?? null;
        setIsPaused(true);
      }}
      onTouchEnd={(e) => {
        const startX = touchStartXRef.current;
        const endX = e.changedTouches[0]?.clientX ?? null;
        touchStartXRef.current = null;
        setIsPaused(false);
        if (startX === null || endX === null) return;
        const delta = endX - startX;
        if (Math.abs(delta) > 45) {
          if (delta < 0) goToNext();
          else goToPrev();
        }
      }}
    >
      {/* Ambient particle layer */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-75"
      />

      {/* Soft architectural light halo behind active card */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[540px] w-[540px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FBF6EE]/[0.07] blur-[90px] sm:h-[680px] sm:w-[680px]"
      />

      {/* Top minimal chrome */}
      <div className="relative z-20 flex h-16 shrink-0 items-center justify-between px-5 sm:px-8 lg:px-12">
        <span className="font-serif text-[26px] font-medium tracking-[-0.02em] text-[#FBF6EE] whitespace-nowrap">
          Forma
        </span>

        <button
          type="button"
          onClick={() => triggerExit(onEnterStore)}
          className="cursor-pointer rounded-full border border-[#FBF6EE]/30 bg-[#24060D]/40 px-4 py-2 text-xs font-medium tracking-[0.04em] text-[#FBF6EE] backdrop-blur-sm whitespace-nowrap transition-colors hover:border-[#FBF6EE] hover:bg-[#FBF6EE] hover:text-[#4A0E1B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FBF6EE]"
        >
          Skip intro
        </button>
      </div>

      {/* Act 1: Center brand reveal mark */}
      <div
        aria-hidden={phase !== 'reveal'}
        className={`pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          phase === 'reveal'
            ? 'scale-100 opacity-100'
            : 'scale-90 opacity-0'
        }`}
      >
        <div className="flex h-24 w-24 items-center justify-center rounded-full border border-[#FBF6EE]/35 bg-[#4A0E1B]/50 backdrop-blur-md">
          <span className="font-serif text-4xl font-normal tracking-[-0.03em] text-[#FBF6EE]">
            F
          </span>
        </div>
        <p className="mt-6 text-xs font-medium tracking-[0.14em] text-[#E8C9B5] uppercase">
          Curated audio &amp; desk objects
        </p>
      </div>

      {/* Act 2: Signature Left Selector Rail + Top-Aligned 3D Sliding Product Showcase */}
      <div
        className={`relative z-20 mx-auto flex min-h-0 w-full max-w-7xl flex-1 flex-col justify-start gap-5 overflow-hidden px-5 pt-2 pb-2 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] sm:px-8 lg:grid lg:grid-cols-12 lg:items-start lg:gap-10 lg:px-12 lg:pt-8 ${
          phase === 'reveal'
            ? 'pointer-events-none translate-y-8 opacity-0'
            : 'translate-y-0 opacity-100'
        }`}
      >
        {/* Left rail: "What are you looking for?" */}
        <div className="relative z-30 flex flex-col gap-3 lg:col-span-3 lg:gap-4 lg:pt-4">
          <p className="text-xs font-medium tracking-[0.08em] text-[#E8C9B5] uppercase">
            What are you looking for?
          </p>

          <ul
            role="tablist"
            aria-label="Browse featured objects"
            className="flex gap-2 overflow-x-auto pb-1 lg:max-h-[min(56vh,420px)] lg:flex-col lg:gap-1.5 lg:overflow-y-auto lg:pr-1 lg:pb-0"
          >
            {products.map((product, index) => {
              const isActive = index === activeIndex;
              const label = SLIDE_LABELS[product.id] ?? product.name;
              return (
                <li key={product.id} className="shrink-0">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveIndex(index)}
                    className={`flex w-full cursor-pointer items-center gap-3 rounded-full px-3.5 py-2 text-left text-sm transition-all duration-200 whitespace-nowrap lg:rounded-lg lg:px-2 lg:py-1.5 ${
                      isActive
                        ? 'bg-[#FBF6EE] font-medium text-[#4A0E1B] lg:bg-transparent lg:text-[#FBF6EE]'
                        : 'border border-[#FBF6EE]/20 text-[#E5D2C7] hover:text-[#FBF6EE] lg:border-0 lg:text-[#E5D2C7]/75 lg:hover:text-[#FBF6EE]'
                    }`}
                  >
                    <span className="hidden font-serif text-xs tabular-nums text-[#E8C9B5] lg:inline">
                      {formatSlideNumber(index)}
                    </span>
                    <span
                      className={`hidden h-px transition-all duration-300 lg:inline-block ${
                        isActive ? 'w-5 bg-[#FBF6EE]' : 'w-0 bg-transparent'
                      }`}
                      aria-hidden="true"
                    />
                    <span>{label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Center/Right: 3D Perspective Sliding Showcase Track positioned cleanly at the top */}
        <div
          className="relative z-10 h-[min(52vh,440px)] w-full overflow-hidden sm:h-[min(58vh,470px)] lg:col-span-9 lg:h-[min(64vh,500px)]"
          style={{
            perspective: '1400px',
            maskImage:
              'linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)',
            WebkitMaskImage:
              'linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)',
          }}
        >
          {products.map((product, index) => {
            const offset = getCircularOffset(index, activeIndex, total);
            const absOffset = Math.abs(offset);
            const isCenter = offset === 0;
            const isVisible = absOffset <= 1;
            const displayTitle = SLIDE_TITLES[product.id] ?? product.name;

            // Smooth horizontal 3D arc keeping left rail 100% clear
            const translateX =
              offset === 0
                ? '0%'
                : offset === -1
                ? '-54%'
                : offset === 1
                ? '54%'
                : offset < -1
                ? '-90%'
                : '90%';
            const rotateY = offset === 0 ? 0 : offset < 0 ? 22 : -22;
            const scale = isCenter ? 1 : absOffset === 1 ? 0.78 : 0.65;
            const opacity = !isVisible ? 0 : isCenter ? 1 : 0.44;
            const zIndex = 10 - absOffset * 3;

            return (
              <div
                key={product.id}
                aria-hidden={!isCenter}
                className="absolute left-1/2 top-1/2 w-[88%] max-w-[620px] transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] sm:w-[76%] lg:w-[72%]"
                style={{
                  transform: `translate(-50%, -50%) translate3d(${translateX}, 0, ${
                    isCenter ? 0 : -110 * absOffset
                  }px) rotateY(${rotateY}deg) scale(${scale})`,
                  opacity,
                  zIndex,
                  pointerEvents: absOffset <= 1 ? 'auto' : 'none',
                }}
              >
                <IntroTiltCard
                  product={product}
                  isCenter={isCenter}
                  displayTitle={displayTitle}
                  onSelect={() => {
                    if (isCenter) {
                      triggerExit(() => onExploreProduct(product));
                    } else {
                      setActiveIndex(index);
                    }
                  }}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom control bar */}
      <div className="relative z-20 mx-auto flex w-full max-w-7xl shrink-0 flex-wrap items-center justify-between gap-4 px-5 pb-6 pt-2 sm:px-8 sm:pb-8 lg:px-12">
        {/* Slide Arrows & Index */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={goToPrev}
            aria-label="Previous slide"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#FBF6EE]/25 text-[#FBF6EE] transition-colors hover:border-[#FBF6EE] hover:bg-[#FBF6EE] hover:text-[#4A0E1B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FBF6EE]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={goToNext}
            aria-label="Next slide"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#FBF6EE]/25 text-[#FBF6EE] transition-colors hover:border-[#FBF6EE] hover:bg-[#FBF6EE] hover:text-[#4A0E1B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FBF6EE]"
          >
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>

          <span className="ml-1 text-xs tabular-nums text-[#E5D2C7]">
            {formatSlideNumber(activeIndex)} / {formatSlideNumber(total - 1)}
          </span>
        </div>

        {/* Enter Storefront Primary CTA */}
        <button
          type="button"
          onClick={() => triggerExit(onEnterStore)}
          className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-full bg-[#FBF6EE] px-7 text-sm font-medium text-[#4A0E1B] whitespace-nowrap transition-colors hover:bg-[#EFE2D1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FBF6EE]"
        >
          <span>Enter storefront</span>
          <ArrowRight className="h-4 w-4 stroke-[1.9]" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
