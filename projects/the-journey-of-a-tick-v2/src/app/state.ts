import type { ComponentId, RegionId } from '../content/components';
import type { ChapterId, ScenePreset } from '../scene/presets';
import { regionPreset, scenePreset } from '../scene/presets';
import type { LayerId } from '../scene/movement';
import type { Quality } from '../scene/stage';

/**
 * Presentation state: what is shown and how. Nothing in here is mechanical, and nothing
 * in the mechanism reads it.
 */
export type Region = Exclude<RegionId, 'structure'>;
export type Tab = 'overview' | 'components' | 'data';

export interface Presentation {
  chapter: ChapterId;
  separated: boolean;
  seeThrough: boolean;
  region: Region | null;
  selected: ComponentId | null;
  trainStep: number;
  tab: Tab;
  hidden: ReadonlySet<LayerGroupId>;
  labels: boolean;
  prediction: string | null;
  /** Live diagrams are standing in for the 3D view. */
  flat: boolean;
}

export const initialPresentation = (): Presentation => ({
  chapter: 1,
  separated: false,
  seeThrough: false,
  region: null,
  selected: null,
  trainStep: -1,
  tab: 'overview',
  hidden: new Set(),
  labels: true,
  prediction: null,
  flat: false,
});

export type LayerGroupId = 'cover' | 'case' | 'motion' | 'plate' | 'bridges' | 'winding';

export const LAYER_GROUPS: readonly { id: LayerGroupId; name: string; layers: readonly LayerId[] }[] = [
  { id: 'cover', name: 'Crystal, hands and dial', layers: ['crystal', 'hands', 'dial'] },
  { id: 'motion', name: 'Hour gearing', layers: ['motion'] },
  { id: 'plate', name: 'Main plate', layers: ['plate'] },
  { id: 'bridges', name: 'Bridges', layers: ['bridges'] },
  { id: 'winding', name: 'Winding wheels and crown', layers: ['winding', 'crown'] },
  { id: 'case', name: 'Case and strap', layers: ['case', 'strap'] },
];

export const canSeparate = (c: ChapterId): boolean => c === 1 || c === 2;

export const basePreset = (p: Presentation): ScenePreset =>
  p.chapter === 2 && p.region && !p.separated ? regionPreset(p.region) : scenePreset(p.chapter, p.separated, p.seeThrough);

/** Preset after the visitor's own layer choices. */
export function effectivePreset(p: Presentation): ScenePreset {
  const base = basePreset(p);
  if (p.hidden.size === 0) return base;
  const off = new Set(LAYER_GROUPS.filter((g) => p.hidden.has(g.id)).flatMap((g) => g.layers));
  return { ...base, layers: base.layers.filter((l) => !off.has(l)) };
}

export interface Prefs {
  reducedMotion: boolean;
  quality: Quality;
  sound: boolean;
  diagram: boolean;
  shortcuts: boolean;
}

const KEY = 'journey-of-a-tick.prefs';

export function loadPrefs(): Prefs {
  const base: Prefs = {
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    quality: 'balanced',
    sound: false,
    diagram: false,
    shortcuts: true,
  };
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Prefs>;
    for (const k of Object.keys(base) as (keyof Prefs)[]) {
      if (typeof raw[k] === typeof base[k]) (base[k] as unknown) = raw[k];
    }
    if (!['high', 'balanced', 'low'].includes(base.quality)) base.quality = 'balanced';
  } catch {
    // Storage can be blocked; defaults are fine.
  }
  return base;
}

export function savePrefs(p: Prefs, touched: ReadonlySet<keyof Prefs>): void {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, unknown>;
    for (const k of touched) raw[k] = p[k];
    localStorage.setItem(KEY, JSON.stringify(raw));
  } catch {
    // Preferences simply last for this visit.
  }
}
