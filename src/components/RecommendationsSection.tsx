import { formatINR } from '../lib/budget';
import type { FurnitureRecommendation, MaterialRecommendation } from '../types/spacecraft';

interface RecommendationsSectionProps {
  furniture: FurnitureRecommendation[];
  materials: MaterialRecommendation[];
}

export function RecommendationsSection({
  furniture,
  materials,
}: RecommendationsSectionProps) {
  return (
    <div className="space-y-16">
      {/* Furniture */}
      <section>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#DDD3C4] mb-10">
          <div>
            <p className="text-[13px] font-medium text-[#747D64] mb-1.5">
              Specification Sheet
            </p>
            <h2 className="font-editorial font-normal text-3xl md:text-[2.15rem] tracking-[-0.015em] text-[#20221F]">
              Furniture Recommendations
            </h2>
          </div>
          <p className="text-xs text-[#6E716A] max-w-sm md:text-right leading-relaxed">
            Indicative pricing only. SpaceCraft AI does not fabricate live inventory or retailer
            stock links.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {furniture.map((item, idx) => (
            <article
              key={`${item.name}-${idx}`}
              className="bg-[#F0ECE3] p-7 md:p-8 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-5 border-b border-[#DDD3C4] pb-4 mb-5">
                  <div>
                    <p className="text-xs text-[#747D64] font-medium mb-1.5 tabular-nums">
                      0{idx + 1} · {item.dimensions || 'Standard proportions'}
                    </p>
                    <h3 className="font-editorial font-normal text-2xl tracking-[-0.01em] text-[#20221F]">
                      {item.name}
                    </h3>
                  </div>
                  <p className="text-[13px] font-medium text-[#20221F] tabular-nums whitespace-nowrap pt-1">
                    Est. {formatINR(item.estimatedPriceInr)}
                  </p>
                </div>

                <dl className="space-y-3.5 text-[13.5px]">
                  <div>
                    <dt className="text-xs text-[#6E716A] mb-0.5">Material</dt>
                    <dd className="text-[#20221F] font-medium">{item.material}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#6E716A] mb-0.5">Design rationale</dt>
                    <dd className="text-[#4B4F48] leading-[1.68]">{item.reason}</dd>
                  </div>
                </dl>
              </div>

              <div className="mt-6 pt-4 border-t border-[#DDD3C4] text-xs leading-relaxed min-h-[3.25rem]">
                <span className="font-medium text-[#5B634E]">Affordable alternative — </span>
                <span className="text-[#4B4F48]">{item.affordableAlternative}</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Materials */}
      <section className="pt-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#DDD3C4] mb-8">
          <div>
            <p className="text-[13px] font-medium text-[#747D64] mb-1.5">
              Finishes & Sustainability
            </p>
            <h2 className="font-editorial font-normal text-3xl md:text-[2.15rem] tracking-[-0.015em] text-[#20221F]">
              Material Library
            </h2>
          </div>
          <p className="text-xs text-[#6E716A] max-w-sm md:text-right leading-relaxed">
            Curated pairings across timber, stone, laminate, glass, metal, natural fabrics, and
            sustainable alternatives.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-10">
          {materials.map((mat, idx) => (
            <article
              key={`${mat.name}-${idx}`}
              className="border-b border-[#DDD3C4] pb-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs mb-2">
                  <span className="text-[#747D64] font-medium">{mat.category}</span>
                  <span className="text-[#20221F] font-medium tabular-nums">
                    Est. {formatINR(mat.estimatedPriceInr)}
                  </span>
                </div>
                <h3 className="font-editorial font-normal text-[1.4rem] leading-snug text-[#20221F] mb-1.5">
                  {mat.name}
                </h3>
                <p className="text-xs text-[#6E716A] mb-3">{mat.application}</p>
                <p className="text-[13.5px] text-[#4B4F48] leading-[1.68]">{mat.reason}</p>
              </div>
              <div className="mt-5 text-xs leading-relaxed">
                <span className="font-medium text-[#20221F]">Budget option — </span>
                <span className="text-[#4B4F48]">{mat.affordableAlternative}</span>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
