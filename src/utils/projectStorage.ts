import { createEmptyCueSlots } from '../stage/calibration';
import {
  ACTIVE_PROJECT_ID_KEY,
  PROJECTS_STORAGE_KEY,
  STAGE_STORAGE_KEY,
  type SavedStageProject,
  type VoxelBlock,
} from '../types/stage';

export function loadSavedProjects(): SavedStageProject[] {
  try {
    const raw = localStorage.getItem(PROJECTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return (parsed as SavedStageProject[])
          .filter((p) => p && typeof p.id === 'string' && Array.isArray(p.blocks))
          .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
      }
    }

    // One-time read of legacy single-slot stage save if user previously saved one
    const legacyRaw = localStorage.getItem(STAGE_STORAGE_KEY);
    if (legacyRaw) {
      const legacyBlocks = JSON.parse(legacyRaw);
      if (Array.isArray(legacyBlocks) && legacyBlocks.length > 0) {
        const migrated: SavedStageProject = {
          version: 1,
          id: 'legacy-stage-1',
          name: 'Saved Stage',
          updatedAt: Date.now(),
          blocks: legacyBlocks as VoxelBlock[],
          stageConfig: { shape: 'cube', scaleW: 2, scaleH: 1 },
          ledConfig: { width: 4, height: 2, useMedia: false, videoPlaying: true, mappingMode: 'unified' },
          trussConfig: { subType: 'truss_vertical', spanLength: 2, whiteCanopy: true },
          modelCalibrations: {},
          laserGroups: {},
          logoLasText: 'BEYOND3D',
          savedCues: createEmptyCueSlots(),
        };
        localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify([migrated]));
        return [migrated];
      }
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

export function persistSavedProjects(projects: SavedStageProject[]): void {
  try {
    const sorted = [...projects].sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
    localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(sorted));
  } catch {
    // ignore quota errors
  }
}

export function upsertSavedProject(project: SavedStageProject): SavedStageProject[] {
  const existing = loadSavedProjects();
  const next = existing.filter((p) => p.id !== project.id);
  next.unshift(project);
  persistSavedProjects(next);
  setStoredActiveProjectId(project.id);
  return next;
}

export function deleteSavedProject(projectId: string): SavedStageProject[] {
  const next = loadSavedProjects().filter((p) => p.id !== projectId);
  persistSavedProjects(next);
  if (getStoredActiveProjectId() === projectId) {
    setStoredActiveProjectId(null);
  }
  return next;
}

export function getStoredActiveProjectId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_PROJECT_ID_KEY);
  } catch {
    return null;
  }
}

export function setStoredActiveProjectId(id: string | null): void {
  try {
    if (id) {
      localStorage.setItem(ACTIVE_PROJECT_ID_KEY, id);
    } else {
      localStorage.removeItem(ACTIVE_PROJECT_ID_KEY);
    }
  } catch {
    // ignore
  }
}

export function createProjectId(): string {
  return `proj-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function exportProjectJsonFile(project: SavedStageProject): void {
  const safeBase =
    project.name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'beyond3d-stage';
  const payload = JSON.stringify(project, null, 2);
  const blob = new Blob([payload], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeBase}.beyond3d.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function normalizeSavedProject(
  parsed: Partial<SavedStageProject>,
  fallbackName = 'Imported Stage'
): SavedStageProject {
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.blocks)) {
    throw new Error('Invalid project data: missing stage blocks array.');
  }

  const cleanBlocks = parsed.blocks
    .filter(
      (b): b is VoxelBlock =>
        Boolean(b) &&
        typeof b.id === 'string' &&
        typeof b.type === 'string' &&
        typeof b.gx === 'number' &&
        typeof b.gy === 'number' &&
        typeof b.gz === 'number'
    )
    .map((b) => ({
      ...b,
      rotY: typeof b.rotY === 'number' && Number.isFinite(b.rotY) ? b.rotY : 0,
    }));

  return {
    version: 1,
    id: typeof parsed.id === 'string' && parsed.id.trim() ? parsed.id : createProjectId(),
    name:
      (typeof parsed.name === 'string' && parsed.name.trim()) ||
      fallbackName.replace(/\.(beyond3d\.)?json$/i, '') ||
      'Imported Stage',
    updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
    blocks: cleanBlocks,
    stageConfig: parsed.stageConfig ?? { shape: 'cube', scaleW: 2, scaleH: 1 },
    ledConfig: {
      width: parsed.ledConfig?.width ?? 4,
      height: parsed.ledConfig?.height ?? 2,
      useMedia: parsed.ledConfig?.useMedia ?? false,
      videoPlaying: parsed.ledConfig?.videoPlaying ?? true,
      mappingMode: parsed.ledConfig?.mappingMode ?? 'unified',
    },
    trussConfig: parsed.trussConfig ?? {
      subType: 'truss_vertical',
      spanLength: 2,
      whiteCanopy: true,
    },
    modelCalibrations: parsed.modelCalibrations ?? {},
    laserGroups: parsed.laserGroups ?? {},
    logoLasText: typeof parsed.logoLasText === 'string' ? parsed.logoLasText : 'BEYOND3D',
    savedCues:
      Array.isArray(parsed.savedCues) &&
      parsed.savedCues.length === 8 &&
      parsed.savedCues.every((c) => Boolean(c) && typeof c.id === 'string')
        ? parsed.savedCues
        : createEmptyCueSlots(),
    activeControlMode: parsed.activeControlMode ?? null,
    floorPreset: parsed.floorPreset,
    skyMood: parsed.skyMood,
    venueSurrounding: parsed.venueSurrounding,
    syncedFromDisplay: Boolean(parsed.syncedFromDisplay),
    syncedAt: typeof parsed.syncedAt === 'number' ? parsed.syncedAt : undefined,
  };
}

export function parseImportedProjectJson(
  rawText: string,
  fallbackName = 'Imported Stage'
): SavedStageProject {
  const parsed = JSON.parse(rawText) as Partial<SavedStageProject> | VoxelBlock[];

  if (Array.isArray(parsed)) {
    return {
      version: 1,
      id: createProjectId(),
      name: fallbackName.replace(/\.(beyond3d\.)?json$/i, '') || 'Imported Stage',
      updatedAt: Date.now(),
      blocks: parsed,
      stageConfig: { shape: 'cube', scaleW: 2, scaleH: 1 },
      ledConfig: { width: 4, height: 2, useMedia: false, videoPlaying: true, mappingMode: 'unified' },
      trussConfig: { subType: 'truss_vertical', spanLength: 2, whiteCanopy: true },
      modelCalibrations: {},
      laserGroups: {},
      logoLasText: 'BEYOND3D',
      savedCues: createEmptyCueSlots(),
      activeControlMode: null,
    };
  }

  return normalizeSavedProject(parsed, fallbackName);
}
