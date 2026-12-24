import { CRAFT_PILLARS } from '../data/products';

export function CraftSection() {
  return (
    <section
      id="craft"
      aria-labelledby="craft-heading"
      className="bg-[#FBF6EE] text-[#2B0A11]"
    >
      <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24 lg:px-10 lg:py-28">
        <div className="max-w-2xl space-y-4">
          <p className="text-xs font-medium tracking-[0.06em] text-[#7D192D]">
            Materials & Repairability
          </p>
          <h2
            id="craft-heading"
            className="font-serif text-[clamp(2rem,3.4vw,2.75rem)] font-normal leading-[1.12] tracking-[-0.02em] text-[#4A0E1B] [text-wrap:balance]"
          >
            Honest materials chosen to age with quiet warmth.
          </h2>
        </div>

        <div className="mt-14 grid gap-10 border-t border-[#E3D4C6] pt-12 md:grid-cols-3 md:gap-8 lg:gap-12">
          {CRAFT_PILLARS.map((pillar) => (
            <div key={pillar.number} className="space-y-4">
              <span className="block font-serif text-lg tabular-nums text-[#7D192D]">
                {pillar.number}
              </span>
              <h3 className="font-serif text-[22px] font-medium leading-[1.25] text-[#4A0E1B]">
                {pillar.title}
              </h3>
              <p className="text-[15px] leading-[1.7] text-[#6E4A50]">
                {pillar.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
