import { useState } from 'react';
import {
  Copy,
  Download,
  Edit3,
  FolderOpen,
  Loader2,
  Plus,
  Trash2,
} from 'lucide-react';
import { formatINR } from '../lib/budget';
import { downloadDesignReportPdf } from '../lib/pdfReport';
import type { SavedProject } from '../types/spacecraft';
import { SafeImage } from './SafeImage';

interface ProjectsDashboardProps {
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
  projects: SavedProject[];
  onSignIn: () => void;
  onStartNew: () => void;
  onOpenProject: (project: SavedProject) => void;
  onEditPreferences: (project: SavedProject) => void;
  onRenameProject: (projectId: number, name: string) => Promise<void>;
  onDuplicateProject: (projectId: number) => Promise<void>;
  onDeleteProject: (projectId: number) => Promise<void>;
  onRetry: () => void;
}

export function ProjectsDashboard({
  isAuthenticated,
  loading,
  error,
  projects,
  onSignIn,
  onStartNew,
  onOpenProject,
  onEditPreferences,
  onRenameProject,
  onDuplicateProject,
  onDeleteProject,
  onRetry,
}: ProjectsDashboardProps) {
  const [renamingId, setRenamingId] = useState<number | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const commitRename = async (projectId: number) => {
    const trimmed = renameDraft.trim();
    if (!trimmed) {
      setActionError('Project name cannot be empty.');
      return;
    }
    setActionError(null);
    setBusyId(projectId);
    try {
      await onRenameProject(projectId, trimmed);
      setRenamingId(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to rename project.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDownloadPdf = async (proj: SavedProject) => {
    setActionError(null);
    setBusyId(proj.id ?? null);
    try {
      await downloadDesignReportPdf(proj);
    } catch {
      setActionError(`Unable to export PDF report for "${proj.name}".`);
    } finally {
      setBusyId(null);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="max-w-[900px] mx-auto px-6 md:px-12 py-24 text-center">
        <p className="text-[13px] font-medium text-[#747D64] mb-3">
          Private Workspace
        </p>
        <h1 className="font-editorial font-normal text-4xl md:text-[2.85rem] tracking-[-0.02em] text-[#20221F] mb-4">
          My Projects
        </h1>
        <p className="text-[15px] leading-[1.7] text-[#4B4F48] max-w-lg mx-auto mb-9">
          Sign in to save room redesigns, revisit previous concepts, customize itemized INR budgets,
          and download PDF reports anytime.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={onSignIn}
            className="px-7 py-3.5 bg-[#20221F] text-[#F7F5F0] text-sm font-medium hover:bg-[#747D64] transition-colors cursor-pointer"
          >
            Sign In to Continue
          </button>
          <button
            type="button"
            onClick={onStartNew}
            className="px-7 py-3.5 border border-[#20221F] text-[#20221F] text-sm font-medium hover:bg-[#EAE4D9] transition-colors cursor-pointer"
          >
            Explore Design Studio
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1320px] mx-auto px-6 md:px-12 py-12 md:py-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#DDD3C4] mb-12">
        <div>
          <p className="text-[13px] font-medium text-[#747D64] mb-2">
            Saved Workspace
          </p>
          <h1 className="font-editorial font-normal text-4xl md:text-[2.85rem] tracking-[-0.02em] text-[#20221F]">
            My Projects
          </h1>
        </div>
        <button
          type="button"
          onClick={onStartNew}
          className="inline-flex items-center gap-2 px-6 py-3 bg-[#20221F] text-[#F7F5F0] text-sm font-medium hover:bg-[#747D64] transition-colors self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          New Design
        </button>
      </div>

      {loading && (
        <div className="py-20 flex flex-col items-center justify-center text-[#4B4F48]">
          <Loader2 className="w-6 h-6 animate-spin text-[#747D64] mb-3" aria-hidden="true" />
          <p className="text-sm">Loading your saved interior projects...</p>
        </div>
      )}

      {!loading && (error || actionError) && (
        <div
          role="alert"
          className="mb-6 p-5 border border-[#87312A]/40 bg-[#87312A]/5 text-sm text-[#6E2620] flex flex-wrap items-center justify-between gap-4"
        >
          <span>{actionError || error}</span>
          <button
            type="button"
            onClick={() => {
              setActionError(null);
              if (error) onRetry();
            }}
            className="px-4 py-2 border border-[#6E2620] text-xs font-medium cursor-pointer"
          >
            {error ? 'Try Again' : 'Dismiss'}
          </button>
        </div>
      )}

      {!loading && !error && projects.length === 0 && (
        <div className="py-24 px-6 text-center bg-[#F0ECE3]">
          <FolderOpen className="w-7 h-7 mx-auto text-[#747D64] mb-4" aria-hidden="true" />
          <h2 className="font-editorial font-normal text-2xl md:text-3xl text-[#20221F] mb-2">
            No saved projects yet
          </h2>
          <p className="text-sm text-[#4B4F48] max-w-md mx-auto mb-7 leading-relaxed">
            Generate your first room redesign inside the Design Studio and save it here to keep your
            visuals, preferences, and budget breakdown.
          </p>
          <button
            type="button"
            onClick={onStartNew}
            className="px-6 py-3 bg-[#20221F] text-[#F7F5F0] text-sm font-medium hover:bg-[#747D64] cursor-pointer"
          >
            Start Designing
          </button>
        </div>
      )}

      {!loading && !error && projects.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {projects.map((proj) => {
            const id = proj.id!;
            const isRenaming = renamingId === id;
            const isConfirmingDelete = confirmDeleteId === id;
            const isBusy = busyId === id;

            return (
              <article
                key={id}
                className="group border-b border-[#DDD3C4] flex flex-col justify-between pb-4"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => onOpenProject(proj)}
                    className="block w-full aspect-[4/3] overflow-hidden bg-[#EAE4D9] cursor-pointer mb-4"
                    aria-label={`Open ${proj.name}`}
                  >
                    <SafeImage
                      src={proj.redesignedImage || proj.originalImage}
                      alt={proj.name}
                      className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                    />
                  </button>

                  <div>
                    <p className="text-xs text-[#6E716A] mb-1.5">
                      {proj.style} · {proj.roomType} ·{' '}
                      {proj.sourceType === 'ai' ? 'AI-Generated' : 'Sample Demo'}
                    </p>

                    {isRenaming ? (
                      <div className="flex items-center gap-2 mb-2">
                        <input
                          type="text"
                          value={renameDraft}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitRename(id);
                            if (e.key === 'Escape') setRenamingId(null);
                          }}
                          autoFocus
                          aria-label="New project name"
                          className="flex-1 px-2.5 py-1.5 border border-[#20221F] bg-[#F7F5F0] text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => commitRename(id)}
                          disabled={isBusy}
                          className="px-3 py-1.5 bg-[#20221F] text-[#F7F5F0] text-xs cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <h2 className="font-editorial font-normal text-2xl tracking-[-0.01em] text-[#20221F] mb-1.5 truncate">
                        {proj.name}
                      </h2>
                    )}

                    <p className="text-xs text-[#6E716A] tabular-nums mb-4">
                      Budget {formatINR(proj.targetBudgetInr)} · Created{' '}
                      {proj.createdAt
                        ? new Date(proj.createdAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })
                        : 'Recently'}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#DDD3C4]/70">
                  {isConfirmingDelete ? (
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#6E2620] font-medium">Delete this project?</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-1 border border-[#DDD3C4] bg-[#F7F5F0] text-[#20221F] cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={async () => {
                            setActionError(null);
                            setBusyId(id);
                            try {
                              await onDeleteProject(id);
                              setConfirmDeleteId(null);
                            } catch (err) {
                              setActionError(err instanceof Error ? err.message : 'Unable to delete project.');
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="px-2.5 py-1 bg-[#87312A] text-[#F7F5F0] cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => onOpenProject(proj)}
                        className="font-medium text-[#20221F] hover:text-[#747D64] cursor-pointer"
                      >
                        Open
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setRenameDraft(proj.name);
                            setRenamingId(id);
                          }}
                          title="Rename project"
                          aria-label={`Rename ${proj.name}`}
                          className="p-1.5 text-[#4B4F48] hover:text-[#20221F] cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditPreferences(proj)}
                          title="Edit preferences"
                          aria-label={`Edit preferences for ${proj.name}`}
                          className="px-2 py-1 text-[11px] text-[#4B4F48] hover:text-[#20221F] cursor-pointer"
                        >
                          Refine
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            setActionError(null);
                            setBusyId(id);
                            try {
                              await onDuplicateProject(id);
                            } catch (err) {
                              setActionError(err instanceof Error ? err.message : 'Unable to duplicate project.');
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          disabled={isBusy}
                          title="Duplicate project"
                          aria-label={`Duplicate ${proj.name}`}
                          className="p-1.5 text-[#4B4F48] hover:text-[#20221F] cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDownloadPdf(proj)}
                          title="Download PDF report"
                          aria-label={`Download PDF report for ${proj.name}`}
                          className="p-1.5 text-[#4B4F48] hover:text-[#20221F] cursor-pointer disabled:opacity-40"
                        >
                          <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(id)}
                          title="Delete project"
                          aria-label={`Delete ${proj.name}`}
                          className="p-1.5 text-[#4B4F48] hover:text-[#87312A] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
