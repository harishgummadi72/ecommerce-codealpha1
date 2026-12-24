import { ArrowRight } from 'lucide-react';

interface StudioFeatureCardProps {
  onSelectDeskPairing: () => void;
}

export function StudioFeatureCard({
  onSelectDeskPairing,
}: StudioFeatureCardProps) {
  return (
    <article className="flex flex-col justify-between overflow-hidden rounded-[20px] border border-[#FBF6EE]/20 bg-[#2B0A11] text-[#FBF6EE] shadow-[0_14px_32px_-16px_rgba(0,0,0,0.5)]">
      <div className="space-y-5 p-7 sm:p-8">
        <p className="text-xs font-medium tracking-[0.05em] text-[#E8C9B5]">
          Studio Pairing · Free Shipping
        </p>

        <h3 className="font-serif text-[28px] font-normal leading-[1.18] tracking-[-0.015em] text-[#FBF6EE] [text-wrap:balance]">
          Built to live together on one desk.
        </h3>

        <p className="text-sm leading-[1.7] text-[#E5D2C7]">
          Every piece shares oiled walnut grain, tailored finishes, and solid
          machined hardware so your listening setup and workspace stay calm and
          cohesive. Orders over ₹15,000 ship insured at no charge.
        </p>
      </div>

      <div className="border-t border-[#FBF6EE]/15 px-7 py-4 sm:px-8">
        <button
          type="button"
          onClick={onSelectDeskPairing}
          className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-[#FBF6EE] px-5 text-sm font-medium text-[#4A0E1B] whitespace-nowrap transition-colors hover:bg-[#EFE2D1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FBF6EE]"
        >
          <span>Browse audio pieces</span>
          <ArrowRight className="h-4 w-4 stroke-[1.9]" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
