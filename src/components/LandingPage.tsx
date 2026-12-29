import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { ASSETS, DESIGN_STYLES, FEATURED_TRANSFORMATIONS } from '../data/catalog';
import { formatINR } from '../lib/budget';
import type { DesignStyleId, RoomType } from '../types/spacecraft';
import { BeforeAfterSlider } from './BeforeAfterSlider';
import { SafeImage } from './SafeImage';

interface LandingPageProps {
  onStartDesigning: (preset?: { style?: DesignStyleId; roomType?: RoomType }) => void;
  onExploreStyles: () => void;
  onOpenFeatured: (id: string) => void;
}

const PROCESS_STEPS = [
  {
    number: '01',
    title: 'Photograph the existing room',
    description:
      'Upload a clear JPG, PNG, or WEBP photograph alongside optional room dimensions in feet or meters. Natural daylight frames help retain existing openings, wall planes, and ceiling height.',
  },
  {
    number: '02',
    title: 'Specify style, materials & budget',
    description:
      'Select from ten architectural directions—from Japandi and Scandinavian to Traditional Indian—define your INR investment range, and flag pieces worth preserving.',
  },
  {
    number: '03',
    title: 'Review, adjust costs & export',
    description:
      'Compare the transformation interactively, inspect furniture and material alternatives, fine-tune itemized INR estimates, and export a formatted PDF design proposal.',
  },
];

export function LandingPage({
  onStartDesigning,
  onExploreStyles,
  onOpenFeatured,
}: LandingPageProps) {
  const showcasedStyles = DESIGN_STYLES.filter((s) => s.hasDedicatedPhoto).slice(0, 4);

  return (
    <div className="bg-[#F7F5F0] text-[#20221F]">
      {/* Editorial Hero */}
      <section className="max-w-[1320px] mx-auto px-6 md:px-12 pt-10 pb-16 md:pt-14 md:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between py-2">
            <div>
              <p className="text-[13px] font-medium text-[#747D64] mb-6">
                Reimagine Your Space.
              </p>
              <h1 className="font-editorial font-normal text-[clamp(2.85rem,5.2vw,4.6rem)] leading-[1.03] tracking-[-0.025em] text-[#20221F] mb-7">
                Your Space.
                <br />
                Reimagined.
              </h1>
              <p className="text-[15.5px] md:text-[17px] leading-[1.68] text-[#4B4F48] max-w-[38ch] mb-11">
                An editorial interior design studio combining spatial analysis, realistic room
                visualizations, and itemized INR budget planning.
              </p>
              <div className="flex flex-wrap items-center gap-7">
                <button
                  type="button"
                  onClick={() => onStartDesigning()}
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-[#20221F] text-[#F7F5F0] text-[13px] font-medium tracking-[0.02em] hover:bg-[#5B634E] transition-colors duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#747D64]"
                >
                  Start Designing
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onExploreStyles}
                  className="sc-link text-[13px] font-medium text-[#20221F] hover:text-[#5B634E] transition-colors whitespace-nowrap cursor-pointer"
                >
                  Explore Styles
                </button>
              </div>
            </div>

            <div className="pt-8 mt-12 border-t border-[#DDD3C4]">
              <p className="text-xs leading-relaxed text-[#6E716A]">
                Spatial room analysis · Material &amp; lighting direction · INR cost planning ·
                Downloadable PDF dossiers
              </p>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="h-full min-h-[340px] lg:min-h-[560px] overflow-hidden bg-[#EAE4D9]">
              <SafeImage
                src={ASSETS.heroLiving}
                alt="Sunlit contemporary living room with warm ivory limewash walls, olive linen modular sofa, and travertine table"
                className="w-full h-full object-cover object-center"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Before & After Transformation */}
      <section className="border-t border-[#DDD3C4] bg-[#F0ECE3]">
        <div className="max-w-[1320px] mx-auto px-6 md:px-12 py-20 md:py-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
            <div className="lg:col-span-4">
              <p className="text-[13px] font-medium text-[#747D64] mb-3">Before &amp; After</p>
              <h2 className="font-editorial font-normal text-[clamp(2rem,3.2vw,2.65rem)] leading-[1.12] tracking-[-0.015em] text-[#20221F] mb-5">
                Same architecture. Transformed atmosphere.
              </h2>
              <p className="text-[15px] leading-[1.7] text-[#4B4F48] mb-7">
                Drag across the frame to compare an unrenovated apartment living room against a
                proposed Japandi redesign preserving window height, walls, and perspective.
              </p>
              <dl className="space-y-2 text-xs text-[#4B4F48] border-t border-[#DDD3C4] pt-5 mb-8">
                <div className="flex justify-between gap-4">
                  <dt className="text-[#6E716A]">Case study</dt>
                  <dd className="text-[#20221F] font-medium">Bandra West Living Room</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#6E716A]">Style</dt>
                  <dd className="text-[#20221F]">Japandi</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#6E716A]">Estimated scope</dt>
                  <dd className="text-[#20221F] tabular-nums">{formatINR(320000)}</dd>
                </div>
              </dl>
              <button
                type="button"
                onClick={() => onOpenFeatured('featured-japandi')}
                className="sc-link text-[13px] font-medium text-[#20221F] hover:text-[#5B634E] transition-colors cursor-pointer"
              >
                Inspect full design report
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="lg:col-span-8">
              <BeforeAfterSlider
                beforeImage={ASSETS.roomBefore}
                afterImage={ASSETS.roomAfterJapandi}
                beforeLabel="Original Room"
                afterLabel="Japandi Redesign"
                aspectClass="aspect-[4/3]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Asymmetric Editorial Design Process */}
      <section className="border-t border-[#DDD3C4] max-w-[1320px] mx-auto px-6 md:px-12 py-20 md:py-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
          <div className="lg:col-span-4">
            <p className="text-[13px] font-medium text-[#747D64] mb-3">Design Process</p>
            <h2 className="font-editorial font-normal text-[clamp(2rem,3vw,2.6rem)] leading-[1.12] tracking-[-0.015em] text-[#20221F] mb-5">
              From photograph to clear specification
            </h2>
            <p className="text-[15px] leading-[1.68] text-[#4B4F48] max-w-[32ch]">
              Structured like an interior studio briefing—so decisions stay grounded in dimensions,
              materials, and realistic budgets.
            </p>
          </div>

          <div className="lg:col-span-8 divide-y divide-[#DDD3C4] border-y border-[#DDD3C4]">
            {PROCESS_STEPS.map((step) => (
              <div
                key={step.number}
                className="py-8 md:py-10 grid grid-cols-1 sm:grid-cols-12 gap-4 sm:gap-8 items-baseline"
              >
                <span className="sm:col-span-2 font-editorial text-2xl text-[#747D64] tabular-nums">
                  {step.number}
                </span>
                <div className="sm:col-span-10">
                  <h3 className="font-editorial font-normal text-2xl text-[#20221F] mb-2.5">
                    {step.title}
                  </h3>
                  <p className="text-[15px] leading-[1.7] text-[#4B4F48] max-w-[60ch]">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Curated Gallery of Interior Design Styles */}
      <section className="border-t border-[#DDD3C4] bg-[#F0ECE3]">
        <div className="max-w-[1320px] mx-auto px-6 md:px-12 py-20 md:py-28">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
            <div>
              <p className="text-[13px] font-medium text-[#747D64] mb-3">Design Archive</p>
              <h2 className="font-editorial font-normal text-[clamp(2rem,3vw,2.6rem)] leading-[1.12] tracking-[-0.015em] text-[#20221F]">
                Architectural vocabularies for every room
              </h2>
            </div>
            <button
              type="button"
              onClick={onExploreStyles}
              className="sc-link text-[13px] font-medium text-[#20221F] hover:text-[#5B634E] transition-colors whitespace-nowrap self-start md:self-auto cursor-pointer"
            >
              View all 10 styles
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-7">
            {showcasedStyles.map((style) => (
              <button
                key={style.id}
                type="button"
                onClick={() => onStartDesigning({ style: style.id })}
                className="group text-left flex flex-col cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#747D64]"
              >
                <div className="aspect-[4/5] w-full overflow-hidden bg-[#EAE4D9] mb-4">
                  <SafeImage
                    src={style.image}
                    alt={`${style.name} interior design reference`}
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.035]"
                  />
                </div>
                <div className="flex items-center gap-1.5 mb-2.5">
                  {style.palette.map((c) => (
                    <span
                      key={c.hex}
                      className="w-3.5 h-3.5 border border-[#20221F]/10"
                      style={{ backgroundColor: c.hex }}
                      title={`${c.name} ${c.hex}`}
                    />
                  ))}
                </div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <h3 className="font-editorial font-normal text-[21px] text-[#20221F] group-hover:text-[#5B634E] transition-colors">
                    {style.name}
                  </h3>
                  <ArrowUpRight
                    className="w-4 h-4 text-[#6E716A] opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                    aria-hidden="true"
                  />
                </div>
                <p className="text-[13px] text-[#4B4F48] leading-relaxed">{style.tagline}</p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Room Transformations */}
      <section className="border-t border-[#DDD3C4] max-w-[1320px] mx-auto px-6 md:px-12 py-20 md:py-28">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <div className="max-w-xl">
            <p className="text-[13px] font-medium text-[#747D64] mb-3">Sample Case Studies</p>
            <h2 className="font-editorial font-normal text-[clamp(2rem,3vw,2.6rem)] leading-[1.12] tracking-[-0.015em] text-[#20221F]">
              Featured room transformations
            </h2>
          </div>
          <p className="text-xs text-[#6E716A] max-w-xs">
            Curated demonstration briefs illustrating concept narrative, materials, and INR budget
            distribution.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          {FEATURED_TRANSFORMATIONS.map((item) => (
            <article key={item.id} className="group flex flex-col">
              <button
                type="button"
                onClick={() => onOpenFeatured(item.id)}
                className="aspect-[4/3] w-full overflow-hidden bg-[#EAE4D9] mb-5 cursor-pointer block text-left"
                aria-label={`Open ${item.title}`}
              >
                <SafeImage
                  src={item.afterImage}
                  alt={`${item.title} redesigned in ${item.style} style`}
                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
              </button>
              <p className="text-xs text-[#6E716A] mb-2">
                {item.style} · {item.roomType} · {item.area}
              </p>
              <h3 className="font-editorial font-normal text-2xl text-[#20221F] mb-2.5 leading-snug">
                {item.title}
              </h3>
              <p className="text-[14px] leading-[1.68] text-[#4B4F48] mb-6 flex-1">{item.summary}</p>
              <div className="flex items-center justify-between pt-4 border-t border-[#DDD3C4]">
                <span className="text-xs text-[#6E716A] tabular-nums">
                  Est. {formatINR(item.budgetInr)}
                </span>
                <button
                  type="button"
                  onClick={() => onOpenFeatured(item.id)}
                  className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#20221F] hover:text-[#5B634E] transition-colors cursor-pointer"
                >
                  Open study
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="bg-[#20221F] text-[#F7F5F0]">
        <div className="max-w-[1320px] mx-auto px-6 md:px-12 py-24 md:py-28 flex flex-col md:flex-row md:items-end justify-between gap-12">
          <div className="max-w-2xl">
            <p className="text-[13px] font-medium text-[#CBBFA9] mb-4">Begin Your Redesign</p>
            <h2 className="font-editorial font-normal text-[clamp(2.2rem,4vw,3.6rem)] leading-[1.08] tracking-[-0.02em] mb-5">
              Bring architectural clarity to the room you live in.
            </h2>
            <p className="text-[15px] leading-relaxed text-[#DDD3C4]/80 max-w-lg">
              Upload a photograph, define your style and INR budget, and generate a cohesive
              material, lighting, and furniture specification.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onStartDesigning()}
            className="inline-flex items-center gap-2.5 px-8 py-4 bg-[#F7F5F0] text-[#20221F] text-[13px] font-medium tracking-[0.02em] hover:bg-[#DDD3C4] transition-colors whitespace-nowrap self-start md:self-auto cursor-pointer"
          >
            Start Designing
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Quiet Editorial Footer */}
      <footer className="bg-[#F7F5F0] border-t border-[#DDD3C4]">
        <div className="max-w-[1320px] mx-auto px-6 md:px-12 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 text-xs text-[#6E716A]">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-editorial text-lg text-[#20221F]">SpaceCraft AI</span>
            <span aria-hidden="true" className="text-[#CBBFA9]">·</span>
            <span>Reimagine Your Space.</span>
          </div>
          <div className="flex items-center gap-7">
            <button
              type="button"
              onClick={() => onStartDesigning()}
              className="hover:text-[#20221F] transition-colors cursor-pointer"
            >
              Design Studio
            </button>
            <button
              type="button"
              onClick={onExploreStyles}
              className="hover:text-[#20221F] transition-colors cursor-pointer"
            >
              Explore Styles
            </button>
            <span>© {new Date().getFullYear()} SpaceCraft AI</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
