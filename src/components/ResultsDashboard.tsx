import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  RefreshCw,
  Save,
} from 'lucide-react';
import { formatINR } from '../lib/budget';
import { downloadDesignReportPdf } from '../lib/pdfReport';
import type { BudgetItem, SavedProject } from '../types/spacecraft';
import { BeforeAfterSlider } from './BeforeAfterSlider';
import { BudgetPlanner } from './BudgetPlanner';
import { RecommendationsSection } from './RecommendationsSection';
import { SafeImage } from './SafeImage';

interface ResultsDashboardProps {
  project: SavedProject;
  isAuthenticated: boolean;
  saving: boolean;
  saveStatusMessage: string | null;
  onUpdateProject: (updated: SavedProject) => void;
  onSaveProject: (project: SavedProject) => Promise<void>;
  onPersistBudget: (project: SavedProject) => Promise<void>;
  onRegenerate: (project: SavedProject) => void;
  onRequireAuth: () => void;
}

type ResultTab = 'overview' | 'budget' | 'specs';

export function ResultsDashboard({
  project,
  isAuthenticated,
  saving,
  saveStatusMessage,
  onUpdateProject,
  onSaveProject,
  onPersistBudget,
  onRegenerate,
  onRequireAuth,
}: ResultsDashboardProps) {
  const [activeTab, setActiveTab] = useState<ResultTab>('overview');
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  const concept = project.conceptJson;

  const handleCopyHex = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
      setCopiedHex(hex);
      window.setTimeout(() => setCopiedHex(null), 1600);
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = hex;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        setCopiedHex(hex);
        window.setTimeout(() => setCopiedHex(null), 1600);
      } catch {
        // Ignore if copying is blocked entirely
      }
    }
  };

  const handleExportPdf = async () => {
    setPdfError(null);
    setExportingPdf(true);
    try {
      await downloadDesignReportPdf(project);
    } catch {
      setPdfError('Unable to generate PDF report right now.');
    } finally {
      setExportingPdf(false);
    }
  };

  const handleSaveClick = async () => {
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    await onSaveProject(project);
  };

  const handleBudgetItemsChange = (items: BudgetItem[]) => {
    onUpdateProject({ ...project, budgetItems: items });
  };

  return (
    <div className="max-w-[1320px] mx-auto px-6 md:px-12 py-10 md:py-12">
      {/* Compact Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-7 border-b border-[#DDD3C4]">
        <div>
          <p className="text-[13px] font-medium text-[#747D64] mb-1.5">
            {project.sourceType === 'ai' ? 'AI-Generated Design' : 'Sample Demonstration'} ·{' '}
            {project.style} · {project.roomType}
          </p>
          <h1 className="font-editorial font-normal text-3xl md:text-[2.75rem] leading-[1.08] tracking-[-0.02em] text-[#20221F]">
            {project.name}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onRegenerate(project)}
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#DDD3C4] bg-[#F7F5F0] text-[13px] font-medium text-[#20221F] hover:border-[#20221F] transition-colors cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            Refine
          </button>
          <button
            type="button"
            onClick={handleSaveClick}
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#20221F]/85 text-[13px] font-medium text-[#20221F] hover:bg-[#EAE4D9] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" aria-hidden="true" />
            {saving ? 'Saving...' : project.id ? 'Update Project' : 'Save Project'}
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            disabled={exportingPdf}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#20221F] text-[#F7F5F0] text-[13px] font-medium hover:bg-[#5B634E] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            {exportingPdf ? 'Generating PDF...' : 'Download PDF Report'}
          </button>
        </div>
      </div>

      {saveStatusMessage && (
        <div className="mt-5 px-4 py-3 border border-[#747D64]/40 bg-[#F0ECE3] text-sm text-[#20221F]">
          {saveStatusMessage}
        </div>
      )}

      {project.imageGenerationWarning && (
        <div className="mt-5 px-4 py-3 border border-[#A58B69]/60 bg-[#F0ECE3] text-sm text-[#20221F]">
          {project.imageGenerationWarning}
        </div>
      )}

      {pdfError && (
        <div role="alert" className="mt-5 px-4 py-3 border border-[#87312A]/40 bg-[#87312A]/5 text-sm text-[#87312A]">
          {pdfError}
        </div>
      )}

      {/* Balanced 12-Column Visual Showcase + Project Dossier Summary */}
      <div className="my-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
        <div className="lg:col-span-8">
          {project.originalImage && project.redesignedImage ? (
            <BeforeAfterSlider
              beforeImage={project.originalImage}
              afterImage={project.redesignedImage}
              beforeLabel="Original"
              afterLabel={`${project.style} Redesign`}
              aspectClass="aspect-[16/10]"
            />
          ) : project.redesignedImage ? (
            <div className="aspect-[16/10] max-h-[500px] w-full overflow-hidden bg-[#EAE4D9]">
              <SafeImage
                src={project.redesignedImage}
                alt={`${project.style} redesigned ${project.roomType}`}
                className="w-full h-full object-cover"
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {project.originalImage && (
                <div className="aspect-[4/3] overflow-hidden bg-[#EAE4D9]">
                  <SafeImage
                    src={project.originalImage}
                    alt="Original room photograph"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="aspect-[4/3] bg-[#F0ECE3] p-8 flex flex-col justify-center">
                <p className="font-editorial text-2xl text-[#20221F] mb-2">Design plan ready</p>
                <p className="text-sm text-[#4B4F48]">
                  A redesigned visualization could not be generated for this run, but your spatial
                  analysis, colour palette, furniture specs, and INR budget below are complete.
                </p>
              </div>
            </div>
          )}
        </div>

        <aside className="lg:col-span-4 bg-[#F0ECE3] p-6 md:p-8 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-[#747D64] mb-2">Design Summary</p>
            <h2 className="font-editorial font-normal text-2xl leading-snug text-[#20221F] mb-3">
              {concept.conceptTitle}
            </h2>
            <p className="text-[13.5px] leading-[1.68] text-[#4B4F48] mb-6 line-clamp-5">
              {concept.designConcept}
            </p>
          </div>

          <dl className="border-t border-[#DDD3C4] pt-4 space-y-2.5 text-xs">
            <div className="flex justify-between gap-4">
              <dt className="text-[#6E716A]">Target budget</dt>
              <dd className="font-medium text-[#20221F] tabular-nums">
                {formatINR(project.targetBudgetInr)}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#6E716A]">Dimensions</dt>
              <dd className="text-[#20221F] tabular-nums">
                {project.length && project.width
                  ? `${project.length} × ${project.width}${project.height ? ` × ${project.height}` : ''} ${project.unit}`
                  : 'Not specified'}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#6E716A]">Furniture pieces</dt>
              <dd className="text-[#20221F] tabular-nums">{concept.furniture?.length || 0} curated</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#6E716A]">Palette tones</dt>
              <dd className="flex items-center gap-1">
                {(concept.colorPalette || []).slice(0, 5).map((sw) => (
                  <span
                    key={sw.hex}
                    className="w-3.5 h-3.5 border border-[#20221F]/15"
                    style={{ backgroundColor: sw.hex }}
                    title={`${sw.name} ${sw.hex}`}
                  />
                ))}
              </dd>
            </div>
          </dl>
        </aside>
      </div>

      {/* Sub-navigation Tabs */}
      <div
        role="tablist"
        aria-label="Design result sections"
        className="flex items-center gap-6 border-b border-[#DDD3C4] mb-10 overflow-x-auto"
      >
        {[
          { id: 'overview' as const, label: 'Design Concept' },
          { id: 'budget' as const, label: 'Budget Planner' },
          { id: 'specs' as const, label: 'Furniture & Materials' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`py-3.5 text-[13.5px] font-medium whitespace-nowrap border-b transition-colors cursor-pointer ${
              activeTab === tab.id
                ? 'border-[#20221F] text-[#20221F]'
                : 'border-transparent text-[#6E716A] hover:text-[#20221F]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-14">
          {/* Concept & Spatial Analysis */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-7">
              <p className="text-[13px] font-medium text-[#747D64] mb-2">
                Architectural Concept
              </p>
              <h2 className="font-editorial font-normal text-3xl md:text-[2.15rem] tracking-[-0.015em] text-[#20221F] mb-4">
                {concept.conceptTitle}
              </h2>
              <p className="text-[15px] leading-[1.75] text-[#4B4F48] max-w-[65ch]">
                {concept.designConcept}
              </p>
            </div>
            <div className="lg:col-span-5 p-7 bg-[#F0ECE3]">
              <h3 className="font-editorial font-normal text-xl text-[#20221F] mb-3">
                Existing Room Analysis
              </h3>
              <p className="text-[13.5px] leading-[1.7] text-[#4B4F48]">{concept.roomAnalysis}</p>
            </div>
          </div>

          {/* Recommended Colour Palette */}
          {concept.colorPalette?.length > 0 && (
            <section className="border-t border-[#DDD3C4] pt-10">
              <h3 className="font-editorial font-normal text-2xl tracking-[-0.01em] text-[#20221F] mb-6">
                Recommended Colour Palette
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
                {concept.colorPalette.map((swatch) => (
                  <button
                    key={`${swatch.hex}-${swatch.name}`}
                    type="button"
                    onClick={() => handleCopyHex(swatch.hex)}
                    className="group flex flex-col text-left cursor-pointer border-b border-[#DDD3C4] pb-4 hover:border-[#20221F] transition-colors"
                  >
                    <div
                      className="h-24 w-full mb-3.5 border border-[#20221F]/8"
                      style={{ backgroundColor: swatch.hex }}
                    />
                    <div className="flex items-center justify-between gap-2 mb-1 w-full">
                      <span className="text-[13px] font-medium text-[#20221F] truncate">
                        {swatch.name}
                      </span>
                      {copiedHex === swatch.hex ? (
                        <Check className="w-3.5 h-3.5 text-[#747D64] shrink-0" aria-hidden="true" />
                      ) : (
                        <Copy
                          className="w-3 h-3 text-[#6E716A] opacity-60 group-hover:opacity-100 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <p className="text-[11px] font-mono text-[#6E716A] tabular-nums mb-1.5">
                      {copiedHex === swatch.hex ? 'Copied!' : swatch.hex.toUpperCase()}
                    </p>
                    <p className="text-xs text-[#4B4F48] leading-relaxed">{swatch.usage}</p>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Layout, Lighting & Space Optimization */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-10 lg:gap-12 border-t border-[#DDD3C4] pt-10">
            <div>
              <h3 className="font-editorial font-normal text-2xl tracking-[-0.01em] text-[#20221F] mb-5">
                Layout Improvements
              </h3>
              <ul className="space-y-3.5 text-[13.5px] leading-[1.68] text-[#4B4F48]">
                {(concept.layoutSuggestions || []).map((item, idx) => (
                  <li key={idx} className="pb-3.5 border-b border-[#DDD3C4]/60 last:border-b-0">
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-editorial font-normal text-2xl tracking-[-0.01em] text-[#20221F] mb-5">
                Lighting Recommendations
              </h3>
              <ul className="space-y-3.5 text-[13.5px] leading-[1.68] text-[#4B4F48]">
                {(concept.lightingRecommendations || []).map((item, idx) => (
                  <li key={idx} className="pb-3.5 border-b border-[#DDD3C4]/60 last:border-b-0">
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-editorial font-normal text-2xl tracking-[-0.01em] text-[#20221F] mb-5">
                Space Optimization
              </h3>
              <ul className="space-y-3.5 text-[13.5px] leading-[1.68] text-[#4B4F48]">
                {(concept.spaceOptimization || []).map((item, idx) => (
                  <li key={idx} className="pb-3.5 border-b border-[#DDD3C4]/60 last:border-b-0">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>
      )}

      {activeTab === 'budget' && (
        <BudgetPlanner
          targetBudgetInr={project.targetBudgetInr}
          items={project.budgetItems}
          onChangeTargetBudget={(amount) =>
            onUpdateProject({ ...project, targetBudgetInr: amount })
          }
          onChangeItems={handleBudgetItemsChange}
          canPersist={Boolean(project.id && isAuthenticated)}
          savingBudget={saving}
          onPersistBudget={() => onPersistBudget(project)}
        />
      )}

      {activeTab === 'specs' && (
        <RecommendationsSection
          furniture={concept.furniture || []}
          materials={concept.materials || []}
        />
      )}
    </div>
  );
}
