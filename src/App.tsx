import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { AuthModal } from './components/AuthModal';
import { DesignStudio } from './components/DesignStudio';
import { ExploreStyles } from './components/ExploreStyles';
import { LandingPage } from './components/LandingPage';
import { Navbar } from './components/Navbar';
import { ProjectsDashboard } from './components/ProjectsDashboard';
import { ResultsDashboard } from './components/ResultsDashboard';
import { FEATURED_TRANSFORMATIONS, createSampleDemoProject } from './data/catalog';
import { auth, authFetch } from './lib/firebase';
import type {
  AppView,
  BudgetItem,
  DesignStyleId,
  RoomType,
  SavedProject,
  StudioFormState,
  UserProfile,
} from './types/spacecraft';

function defaultStudioState(overrides: Partial<StudioFormState> = {}): StudioFormState {
  return {
    projectName: overrides.projectName ?? '',
    originalImage: overrides.originalImage ?? '',
    roomType: overrides.roomType ?? 'Living Room',
    style: overrides.style ?? 'Japandi',
    unit: overrides.unit ?? 'ft',
    length: overrides.length ?? '',
    width: overrides.width ?? '',
    height: overrides.height ?? '',
    targetBudgetInr: overrides.targetBudgetInr ?? 300000,
    furniturePreferences: overrides.furniturePreferences ?? '',
    preferredColors: overrides.preferredColors ?? '',
    materialPreferences: overrides.materialPreferences ?? '',
    keepExistingFurniture: overrides.keepExistingFurniture ?? false,
    additionalInstructions: overrides.additionalInstructions ?? '',
  };
}

function hydrateProject(raw: Record<string, unknown>): SavedProject {
  const rawItems = Array.isArray(raw.budgetItems) ? raw.budgetItems : [];
  const budgetItems: BudgetItem[] = rawItems.map((item: Record<string, unknown>, idx: number) => ({
    id: typeof item.id === 'number' ? item.id : undefined,
    clientId: `db-${String(item.id ?? idx)}`,
    category: (item.category as BudgetItem['category']) || 'Miscellaneous',
    name: String(item.name || ''),
    estimatedCost: Number(item.estimatedCost) || 0,
    quantity: Number(item.quantity) || 1,
    notes: String(item.notes || ''),
    isManualOverride: Boolean(item.isManualOverride),
  }));

  return {
    id: typeof raw.id === 'number' ? raw.id : undefined,
    name: String(raw.name || 'Untitled Project'),
    roomType: String(raw.roomType || 'Living Room'),
    style: String(raw.style || 'Japandi'),
    unit: raw.unit === 'm' ? 'm' : 'ft',
    length: String(raw.length || ''),
    width: String(raw.width || ''),
    height: String(raw.height || ''),
    targetBudgetInr: Number(raw.targetBudgetInr) || 300000,
    furniturePreferences: String(raw.furniturePreferences || ''),
    preferredColors: String(raw.preferredColors || ''),
    materialPreferences: String(raw.materialPreferences || ''),
    keepExistingFurniture: Boolean(raw.keepExistingFurniture),
    additionalInstructions: String(raw.additionalInstructions || ''),
    originalImage: String(raw.originalImage || ''),
    redesignedImage: String(raw.redesignedImage || ''),
    sourceType: raw.sourceType === 'ai' ? 'ai' : 'demo',
    conceptJson: (raw.conceptJson as SavedProject['conceptJson']) ?? {
      roomAnalysis: '',
      conceptTitle: 'Design Concept',
      designConcept: '',
      colorPalette: [],
      materials: [],
      furniture: [],
      layoutSuggestions: [],
      lightingRecommendations: [],
      spaceOptimization: [],
    },
    budgetItems,
    createdAt: raw.createdAt ? String(raw.createdAt) : undefined,
    updatedAt: raw.updatedAt ? String(raw.updatedAt) : undefined,
  };
}

export default function App() {
  const [view, setView] = useState<AppView>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1' ? 'studio' : 'landing';
  });
  const [studioState, setStudioState] = useState<StudioFormState>(() => defaultStudioState());
  const [studioSeedKey, setStudioSeedKey] = useState(0);
  const [activeProject, setActiveProject] = useState<SavedProject | null>(null);
  const [aiConfigured, setAiConfigured] = useState(true);

  // Auth & PostgreSQL state
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [projects, setProjects] = useState<SavedProject[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [projectsError, setProjectsError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.aiConfigured === 'boolean') {
          setAiConfigured(data.aiConfigured);
        }
      })
      .catch(() => {
        // Leave default true; server responds explicitly if unconfigured
      });
  }, []);

  const loadAccountData = useCallback(async () => {
    setProjectsLoading(true);
    setProjectsError(null);
    try {
      const [meRes, projRes] = await Promise.all([
        authFetch('/api/me'),
        authFetch('/api/projects'),
      ]);
      if (meRes.ok) {
        const meJson = await meRes.json();
        setProfile(meJson.user ?? null);
      }
      if (!projRes.ok) {
        const errJson = await projRes.json().catch(() => ({}));
        setProjectsError(errJson.error || 'Could not load saved projects.');
      } else {
        const projJson = await projRes.json();
        setProjects((projJson.projects || []).map(hydrateProject));
      }
    } catch (err) {
      setProjectsError(err instanceof Error ? err.message : 'Unable to reach server.');
    } finally {
      setProjectsLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      if (user) {
        loadAccountData();
      } else {
        setProfile(null);
        setProjects([]);
        setProjectsError(null);
      }
    });
    return () => unsub();
  }, [loadAccountData]);

  const navigate = (next: AppView) => {
    setSaveMessage(null);
    setView(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openStudioWithPreset = (preset?: { style?: DesignStyleId; roomType?: RoomType }) => {
    setStudioState(
      defaultStudioState({
        style: preset?.style ?? 'Japandi',
        roomType: preset?.roomType ?? 'Living Room',
        unit: profile?.preferredUnit ?? 'ft',
        targetBudgetInr: profile?.defaultBudgetInr ?? 300000,
      }),
    );
    setStudioSeedKey((k) => k + 1);
    navigate('studio');
  };

  const openFeaturedStudy = (id: string) => {
    const match = FEATURED_TRANSFORMATIONS.find((t) => t.id === id) ?? FEATURED_TRANSFORMATIONS[0];
    const sample = createSampleDemoProject({
      name: match.title,
      roomType: match.roomType,
      style: match.style,
      targetBudgetInr: match.budgetInr,
      originalImage: match.beforeImage,
      redesignedImage: match.afterImage,
    });
    setActiveProject(sample);
    navigate('results');
  };

  const handleSaveProject = async (project: SavedProject) => {
    setSaving(true);
    setSaveMessage(null);
    try {
      const safeName = project.name.trim() || `${project.style} ${project.roomType}`;
      const payload = {
        name: safeName,
        roomType: project.roomType,
        style: project.style,
        unit: project.unit,
        length: project.length,
        width: project.width,
        height: project.height,
        targetBudgetInr: Math.max(10000, Number(project.targetBudgetInr) || 250000),
        furniturePreferences: project.furniturePreferences,
        preferredColors: project.preferredColors,
        materialPreferences: project.materialPreferences,
        keepExistingFurniture: project.keepExistingFurniture,
        additionalInstructions: project.additionalInstructions,
        originalImage: project.originalImage,
        redesignedImage: project.redesignedImage,
        sourceType: project.sourceType,
        conceptJson: project.conceptJson,
        budgetItems: project.budgetItems.map((i) => ({
          category: i.category,
          name: i.name,
          estimatedCost: i.estimatedCost,
          quantity: i.quantity,
          notes: i.notes,
          isManualOverride: i.isManualOverride,
        })),
      };

      let res: Response;
      let latestBudgetItems: BudgetItem[] | null = null;
      if (project.id) {
        res = await authFetch(`/api/projects/${project.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          setSaveMessage(errData.error || 'Could not update project.');
          return;
        }
        const budgetRes = await authFetch(`/api/projects/${project.id}/budget`, {
          method: 'PUT',
          body: JSON.stringify({ items: payload.budgetItems }),
        });
        if (!budgetRes.ok) {
          const bErr = await budgetRes.json().catch(() => ({}));
          setSaveMessage(bErr.error || 'Project details saved, but budget items failed to update.');
          return;
        }
        const budgetJson = await budgetRes.json().catch(() => null);
        if (budgetJson && Array.isArray(budgetJson.budgetItems)) {
          latestBudgetItems = budgetJson.budgetItems.map((item: Record<string, unknown>, idx: number) => ({
            id: typeof item.id === 'number' ? item.id : undefined,
            clientId: `db-${String(item.id ?? idx)}`,
            category: (item.category as BudgetItem['category']) || 'Miscellaneous',
            name: String(item.name || ''),
            estimatedCost: Number(item.estimatedCost) || 0,
            quantity: Number(item.quantity) || 1,
            notes: String(item.notes || ''),
            isManualOverride: Boolean(item.isManualOverride),
          }));
        }
      } else {
        res = await authFetch('/api/projects', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }

      const data = await res.json();
      if (!res.ok) {
        setSaveMessage(data.error || 'Could not save project.');
        return;
      }

      const saved = hydrateProject(data.project);
      if (latestBudgetItems) {
        saved.budgetItems = latestBudgetItems;
      }
      setActiveProject(saved);
      setSaveMessage(
        project.id
          ? 'Project updated in your workspace.'
          : 'Project saved to My Projects.',
      );
      await loadAccountData();
    } catch (err) {
      setSaveMessage(err instanceof Error ? err.message : 'Unable to save project.');
    } finally {
      setSaving(false);
    }
  };

  const handlePersistBudget = async (project: SavedProject) => {
    if (!project.id) return;
    setSaving(true);
    setSaveMessage(null);
    try {
      const safeTarget = Math.max(10000, Number(project.targetBudgetInr) || 250000);
      const patchRes = await authFetch(`/api/projects/${project.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ targetBudgetInr: safeTarget }),
      });
      if (!patchRes.ok) {
        const pErr = await patchRes.json().catch(() => ({}));
        setSaveMessage(pErr.error || 'Unable to update target budget.');
        return;
      }
      const res = await authFetch(`/api/projects/${project.id}/budget`, {
        method: 'PUT',
        body: JSON.stringify({
          items: project.budgetItems.map((i) => ({
            category: i.category,
            name: i.name,
            estimatedCost: i.estimatedCost,
            quantity: i.quantity,
            notes: i.notes,
            isManualOverride: i.isManualOverride,
          })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSaveMessage(data.error || 'Unable to save budget changes.');
        return;
      }
      if (Array.isArray(data.budgetItems)) {
        const hydratedItems: BudgetItem[] = data.budgetItems.map(
          (item: Record<string, unknown>, idx: number) => ({
            id: typeof item.id === 'number' ? item.id : undefined,
            clientId: `db-${String(item.id ?? idx)}`,
            category: (item.category as BudgetItem['category']) || 'Miscellaneous',
            name: String(item.name || ''),
            estimatedCost: Number(item.estimatedCost) || 0,
            quantity: Number(item.quantity) || 1,
            notes: String(item.notes || ''),
            isManualOverride: Boolean(item.isManualOverride),
          }),
        );
        setActiveProject({ ...project, targetBudgetInr: safeTarget, budgetItems: hydratedItems });
      }
      setSaveMessage('Budget breakdown saved.');
      await loadAccountData();
    } catch (err) {
      setSaveMessage(err instanceof Error ? err.message : 'Unable to save budget changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleRenameProject = async (id: number, name: string) => {
    const res = await authFetch(`/api/projects/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ name }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const msg = err.error || 'Could not rename project.';
      setProjectsError(msg);
      throw new Error(msg);
    }
    if (activeProject?.id === id) {
      setActiveProject({ ...activeProject, name });
    }
    await loadAccountData();
  };

  const handleDuplicateProject = async (id: number) => {
    const res = await authFetch(`/api/projects/${id}/duplicate`, { method: 'POST' });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const msg = err.error || 'Could not duplicate project.';
      setProjectsError(msg);
      throw new Error(msg);
    }
    await loadAccountData();
  };

  const handleDeleteProject = async (id: number) => {
    const res = await authFetch(`/api/projects/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const msg = err.error || 'Could not delete project.';
      setProjectsError(msg);
      throw new Error(msg);
    }
    if (activeProject?.id === id) setActiveProject(null);
    await loadAccountData();
  };

  const handleSaveProfile = async (patch: {
    displayName: string;
    preferredUnit: 'ft' | 'm';
    defaultBudgetInr: number;
  }) => {
    const res = await authFetch('/api/me', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Unable to update profile.');
    setProfile(data.user);
  };

  const openStudioFromProject = (proj: SavedProject) => {
    setStudioState(
      defaultStudioState({
        projectName: proj.name,
        originalImage: proj.originalImage,
        roomType: (proj.roomType as RoomType) || 'Living Room',
        style: (proj.style as DesignStyleId) || 'Japandi',
        unit: proj.unit,
        length: proj.length,
        width: proj.width,
        height: proj.height,
        targetBudgetInr: proj.targetBudgetInr,
        furniturePreferences: proj.furniturePreferences,
        preferredColors: proj.preferredColors,
        materialPreferences: proj.materialPreferences,
        keepExistingFurniture: proj.keepExistingFurniture,
        additionalInstructions: proj.additionalInstructions,
      }),
    );
    setStudioSeedKey((k) => k + 1);
    navigate('studio');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5F0] text-[#20221F]">
      <Navbar
        activeView={view}
        onNavigate={navigate}
        userEmail={firebaseUser?.email ?? null}
        profile={profile}
        onOpenAuth={() => setAuthModalOpen(true)}
      />

      <main className="flex-1">
        {view === 'landing' && (
          <LandingPage
            onStartDesigning={openStudioWithPreset}
            onExploreStyles={() => navigate('styles')}
            onOpenFeatured={openFeaturedStudy}
          />
        )}

        {view === 'studio' && (
          <DesignStudio
            key={studioSeedKey}
            initialState={studioState}
            aiConfigured={aiConfigured}
            onBackHome={() => navigate('landing')}
            onResultReady={(proj) => {
              setActiveProject(proj);
              navigate('results');
            }}
          />
        )}

        {view === 'results' && activeProject && (
          <ResultsDashboard
            project={activeProject}
            isAuthenticated={Boolean(firebaseUser)}
            saving={saving}
            saveStatusMessage={saveMessage}
            onUpdateProject={setActiveProject}
            onSaveProject={handleSaveProject}
            onPersistBudget={handlePersistBudget}
            onRegenerate={openStudioFromProject}
            onRequireAuth={() => setAuthModalOpen(true)}
          />
        )}

        {view === 'results' && !activeProject && (
          <div className="max-w-[720px] mx-auto px-6 py-24 text-center">
            <h1 className="font-editorial font-normal text-3xl text-[#20221F] mb-3">
              No design selected
            </h1>
            <p className="text-sm text-[#4B4F48] mb-7">
              Generate a room redesign in the studio or open one of your saved projects.
            </p>
            <button
              type="button"
              onClick={() => openStudioWithPreset()}
              className="px-7 py-3 bg-[#20221F] text-[#F7F5F0] text-sm font-medium hover:bg-[#5B634E] cursor-pointer"
            >
              Open Design Studio
            </button>
          </div>
        )}

        {view === 'styles' && (
          <ExploreStyles onUseStyle={(style) => openStudioWithPreset({ style })} />
        )}

        {view === 'projects' && (
          <ProjectsDashboard
            isAuthenticated={Boolean(firebaseUser)}
            loading={projectsLoading}
            error={projectsError}
            projects={projects}
            onSignIn={() => setAuthModalOpen(true)}
            onStartNew={() => openStudioWithPreset()}
            onOpenProject={(proj) => {
              setActiveProject(proj);
              navigate('results');
            }}
            onEditPreferences={openStudioFromProject}
            onRenameProject={handleRenameProject}
            onDuplicateProject={handleDuplicateProject}
            onDeleteProject={handleDeleteProject}
            onRetry={loadAccountData}
          />
        )}
      </main>

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        userEmail={firebaseUser?.email ?? null}
        profile={profile}
        onSaveProfile={handleSaveProfile}
      />
    </div>
  );
}
