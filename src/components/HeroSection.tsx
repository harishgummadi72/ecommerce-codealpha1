import { ArrowRight } from 'lucide-react';
import { HERO_IMAGE } from '../data/products';
import { ImageWithFallback } from './ImageWithFallback';

interface HeroSectionProps {
  onExploreCollection: () => void;
  onExploreCraft: () => void;
}

export function HeroSection({
  onExploreCollection,
  onExploreCraft,
}: HeroSectionProps) {
  return (
    <section
      id="top"
      aria-labelledby="hero-heading"
      className="mx-auto max-w-7xl px-5 pb-12 pt-6 sm:px-8 sm:pb-16 sm:pt-8 lg:px-10 lg:pb-20 lg:pt-10"
    >
      <div className="overflow-hidden rounded-[24px] bg-[#FBF6EE] text-[#2B0A11] shadow-[0_24px_60px_-24px_rgba(0,0,0,0.45)]">
        <div className="grid items-stretch lg:grid-cols-12">
          {/* Left editorial copy column */}
          <div className="flex flex-col justify-between gap-10 px-7 py-10 sm:px-10 sm:py-12 lg:col-span-5 lg:px-12 lg:py-14">
            <div className="space-y-6">
              <p className="text-xs font-medium tracking-[0.06em] text-[#7D192D]">
                Audio Equipment · Desk Objects
              </p>

              <h1
                id="hero-heading"
                className="font-serif text-[clamp(2.35rem,4.2vw,3.5rem)] font-normal leading-[1.08] tracking-[-0.02em] text-[#4A0E1B] [text-wrap:balance]"
              >
                Quiet objects for listening and work.
              </h1>

              <p className="max-w-[38ch] text-[15px] leading-[1.65] text-[#6E4A50] sm:text-base">
                Studio monitors, open-back headphones, lighting, and desk tools
                crafted in oiled American walnut, saddle leather, and brushed
                metal accents.
              </p>
            </div>

            <div className="space-y-7">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
                <button
                  type="button"
                  onClick={onExploreCollection}
                  className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-full bg-[#6E1426] px-7 text-sm font-medium text-[#FBF6EE] whitespace-nowrap transition-colors hover:bg-[#4A0E1B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4A0E1B]"
                >
                  <span>Explore collection</span>
                  <ArrowRight className="h-4 w-4 stroke-[1.9]" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={onExploreCraft}
                  className="inline-flex min-h-[44px] cursor-pointer items-center px-1 text-sm font-medium text-[#4A0E1B] underline decoration-[#4A0E1B]/40 underline-offset-[6px] whitespace-nowrap transition-colors hover:text-[#7D192D] hover:decoration-[#7D192D] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#6E1426]"
                >
                  Our materials
                </button>
              </div>

              <div className="border-t border-[#E3D4C6] pt-5">
                <p className="flex flex-col gap-1 text-xs text-[#6E4A50] sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-3">
                  <span>Complimentary shipping over ₹15,000</span>
                  <span aria-hidden="true" className="hidden text-[#C9AE9F] sm:inline">·</span>
                  <span>Five-year repair promise</span>
                </p>
              </div>
            </div>
          </div>

          {/* Right studio photograph */}
          <div className="relative min-h-[300px] bg-[#F2E8DB] sm:min-h-[400px] lg:col-span-7 lg:min-h-[520px]">
            <ImageWithFallback
              src={HERO_IMAGE}
              alt="Forma walnut desk speaker, open-back headphones, and articulated desk lamp arranged on a honed limestone desk in afternoon sunlight"
              fallbackLabel="Forma Studio Listening Desk"
              loading="eager"
              className="h-full w-full object-cover object-center sepia-[0.08]"
            />
            <div
              className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#4A0E1B]/12 via-transparent to-[#FBF6EE]/10"
              aria-hidden="true"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
