import { ArrowRight } from 'lucide-react';
import {
  COLLECTIONS_META,
  type Product,
  type ProductCategory,
} from '../data/products';
import { ImageWithFallback } from './ImageWithFallback';

interface CollectionsGridProps {
  products: Product[];
  activeCategory: 'All' | ProductCategory;
  onSelectCollection: (category: ProductCategory) => void;
}

export function CollectionsGrid({
  products,
  activeCategory,
  onSelectCollection,
}: CollectionsGridProps) {
  const counts = new Map<ProductCategory, number>();
  for (const product of products) {
    counts.set(product.category, (counts.get(product.category) ?? 0) + 1);
  }

  return (
    <section
      id="collections"
      aria-labelledby="collections-heading"
      className="scroll-mt-20 mx-auto max-w-7xl px-5 pb-14 pt-2 sm:px-8 lg:px-10"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#FBF6EE]/15 pb-6">
        <div className="space-y-1.5">
          <p className="text-xs font-medium tracking-[0.06em] text-[#E8C9B5]">
            Shop by Department
          </p>
          <h2
            id="collections-heading"
            className="font-serif text-[clamp(1.75rem,2.8vw,2.4rem)] font-normal leading-[1.12] tracking-[-0.02em] text-[#FBF6EE]"
          >
            Explore 6 curated collections
          </h2>
        </div>
        <span className="text-sm tabular-nums text-[#D5BEB2]">
          {products.length} total objects
        </span>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {COLLECTIONS_META.map((col) => {
          const itemCount = counts.get(col.category) ?? 0;
          const isSelected = activeCategory === col.category;

          return (
            <button
              key={col.category}
              type="button"
              onClick={() => onSelectCollection(col.category)}
              className={`group flex cursor-pointer items-stretch overflow-hidden rounded-[20px] border text-left transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FBF6EE] ${
                isSelected
                  ? 'border-[#E8C9B5] bg-[#5E1424] shadow-[0_18px_36px_-16px_rgba(0,0,0,0.65)]'
                  : 'border-[#FBF6EE]/14 bg-[#3B0A15] hover:-translate-y-0.5 hover:border-[#E8C9B5]/60 hover:bg-[#4F101E]'
              }`}
            >
              <div className="w-[38%] min-w-[116px] shrink-0 overflow-hidden bg-[#2B0A11]">
                <ImageWithFallback
                  src={col.image}
                  alt={col.title}
                  fallbackLabel={col.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.06]"
                />
              </div>

              <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#E8C9B5]">
                    <span>{col.eyebrow}</span>
                    <span className="tabular-nums font-medium text-[#FBF6EE]">
                      {itemCount}
                    </span>
                  </div>
                  <h3 className="mt-1 font-serif text-[19px] font-medium leading-[1.2] text-[#FBF6EE]">
                    {col.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#D5BEB2]">
                    {col.description}
                  </p>
                </div>

                <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[#E8C9B5] transition-transform group-hover:translate-x-0.5">
                  <span>Browse</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
