import type { ComponentId, RegionId } from '../content/components';
import { SHAFT, Z } from '../geometry/layout';
import type { View } from './director';
import type { LayerId } from './movement';

/**
 * Chapter presets: which layers are shown, how far they are separated and where the
 * viewer stands. They are presentation data only. No preset carries mechanical values.
 */
export type ChapterId = 1 | 2 | 3 | 4 | 5 | 6;

export interface ScenePreset {
  view: View;
  layers: readonly LayerId[];
  /** Offset of each layer along the watch axis, mm. */
  offsets?: Partial<Record<LayerId, number>>;
  /** Components faded out although their layer is visible. */
  hidden?: readonly ComponentId[];
  /** When set, everything else is dimmed. */
  focus?: readonly ComponentId[];
  labels: readonly ComponentId[];
  /** Where a label touches its part in this view, when the usual place is covered (movement coordinates). */
  anchors?: Partial<Record<ComponentId, readonly [number, number, number]>>;
  /** Where callouts go: beside the object, or in rows above and below a stacked view. */
  labelLayout?: 'sides' | 'rows';
  /** Width of the band callouts are placed around, mm. Defaults to the framed width. */
  callouts?: number;
  outline?: boolean;
  inset?: boolean;
  disclosure: string;
}

const ALL: readonly LayerId[] = ['crystal', 'hands', 'dial', 'motion', 'plate', 'train', 'regulator', 'barrelCover', 'bridges', 'winding', 'crown', 'case'];

/** Separation along the axis. Train and regulator move together so no mesh is broken. */
export const SEPARATED: Partial<Record<LayerId, number>> = {
  crystal: 46,
  hands: 34,
  dial: 24,
  motion: 12,
  plate: 4,
  train: -13,
  regulator: -13,
  barrelCover: -13,
  bridges: -27,
  winding: -35,
  crown: -35,
  case: -47,
};

const ASSEMBLED_WATCH: readonly LayerId[] = ['crystal', 'hands', 'dial', 'crown', 'case', 'strap'];
const MOVEMENT: readonly LayerId[] = ['plate', 'train', 'regulator', 'barrelCover', 'bridges', 'winding', 'crown'];

const hero: View = { target: [0.9, 0, 0], yaw: 19, pitch: -7, roll: -3, height: 52.5, width: 50, fov: 21 };

const line = { x: (SHAFT.escape[0] + SHAFT.balance[0]) / 2, y: (SHAFT.escape[1] + SHAFT.balance[1]) / 2 };

export const DISCLOSURE = {
  watch: 'Case, dial and hands are an original design.',
  separated: 'Separated view: layers are moved apart along the watch axis. A dismantled watch would not run.',
  movement: 'Reconstructed layout. Shaft positions, bridge shapes and finishes are illustrative.',
  energy: 'Cutaway, not to a real spring. Coil shape and the reserve counter are illustrative.',
  train: 'Schematic wheels. Tooth counts are model parameters, not verified ETA values. Plate and bridges hidden.',
  escapement: 'Schematic contact geometry. Angles and phase durations are enlarged for readability, not measured.',
} as const;

export function scenePreset(chapter: ChapterId, separated: boolean, seeThrough: boolean): ScenePreset {
  switch (chapter) {
    case 1:
      return separated
        ? {
            view: { target: [0, 0, 0.5], yaw: 55, pitch: 14, roll: 0, height: 60, width: 112, fov: 19 },
            layers: ALL,
            offsets: SEPARATED,
            labels: ['crystal', 'minuteHand', 'dial', 'hourWheel', 'mainPlate', 'barrel', 'balance', 'trainBridge', 'crown', 'case'],
            labelLayout: 'rows',
            anchors: { trainBridge: [-10.02, 12.33, -3.52] },
            disclosure: DISCLOSURE.separated,
          }
        : { view: hero, layers: ASSEMBLED_WATCH, labels: [], disclosure: DISCLOSURE.watch };
    case 2:
      return separated
        ? {
            view: { target: [0, 0, -9], yaw: 128, pitch: 16, roll: 0, height: 43, width: 64, fov: 20 },
            layers: [...MOVEMENT, 'motion'],
            offsets: { motion: 14, plate: 4, train: -8, regulator: -8, barrelCover: -13, bridges: -22, winding: -31, crown: -31 },
            labels: ['mainPlate', 'barrel', 'centreWheel', 'balance', 'barrelBridge', 'trainBridge', 'ratchet'],
            labelLayout: 'rows',
            anchors: { trainBridge: [-13.55, -5.35, -4.12], barrelBridge: [2.23, 17.0, -4.12], centreWheel: [1.83, -5.03, -1.09] },
            disclosure: DISCLOSURE.separated,
          }
        : {
            view: { target: [1.4, 0, -2.5], yaw: 197, pitch: -5, roll: 0, height: 39.5, width: 47, fov: 20 },
            callouts: 56,
            layers: MOVEMENT,
            labels: ['crown', 'ratchet', 'barrelBridge', 'trainBridge', 'balance'],
            disclosure: DISCLOSURE.movement,
          };
    case 3:
      return {
        view: { target: [SHAFT.barrel[0] + 3.6, SHAFT.barrel[1] - 2.4, -8.4], yaw: 214, pitch: 34, roll: 0, height: 29, width: 37, fov: 19 },
        callouts: 54,
        layers: ['plate', 'train', 'winding', 'crown'],
        offsets: { winding: -13, crown: -13 },
        hidden: ['centreWheel', 'thirdWheel', 'fourthWheel', 'escapeWheel'],
        focus: ['mainspring', 'arbor', 'ratchet', 'click', 'crownWheel', 'windingPinion', 'crown', 'barrel'],
        labels: ['mainspring', 'arbor', 'ratchet', 'click', 'crownWheel', 'crown'],
        disclosure: DISCLOSURE.energy,
      };
    case 4:
      return {
        view: { target: [-1.7, 1.2, -2], yaw: -9, pitch: -22, roll: 0, height: 33, width: 34, fov: 18 },
        layers: ['train', 'regulator', 'barrelCover'],
        // The spring is behind the closed drum here, so it must not be offered as visible.
        hidden: ['hairspring', 'mainspring'],
        focus: ['barrel', 'arbor', 'centreWheel', 'thirdWheel', 'fourthWheel', 'escapeWheel'],
        labels: ['barrel', 'centreWheel', 'thirdWheel', 'fourthWheel', 'escapeWheel'],
        outline: true,
        disclosure: DISCLOSURE.train,
      };
    case 5:
      return {
        // Line of centres laid level: escape wheel left, balance right. Seen from the dial,
        // so the crown stays on the same side and nothing is mirrored.
        view: { target: [line.x + 0.5, line.y - 0.9, Z.escapeWheel], yaw: 0, pitch: 0, roll: -62, height: 12.6, width: 15.6, fov: 1.6, ortho: true },
        labelLayout: 'rows',
        anchors: { roller: [SHAFT.balance[0] + 0.3, SHAFT.balance[1] - 1.05, -1.88] },
        layers: ['train', 'regulator'],
        hidden: ['barrel', 'mainspring', 'arbor', 'centreWheel', 'thirdWheel', 'fourthWheel'],
        labels: ['escapeWheel', 'palletFork', 'balance', 'hairspring', 'roller'],
        inset: true,
        disclosure: DISCLOSURE.escapement,
      };
    case 6:
      return seeThrough
        ? {
            view: { ...hero, height: 53 },
            callouts: 66,
            hidden: ['mainspring'],
            layers: ['crystal', 'hands', 'motion', 'train', 'regulator', 'barrelCover', 'crown', 'case', 'strap'],
            labels: ['secondHand', 'fourthWheel', 'minuteWheel', 'hourWheel', 'balance'],
            anchors: { minuteWheel: [2.47, -2.13, 1.14] },
            disclosure: 'Dial and plate hidden to show what carries each hand.',
          }
        : { view: hero, callouts: 60, layers: ASSEMBLED_WATCH, labels: ['hourHand', 'minuteHand', 'secondHand'], disclosure: DISCLOSURE.watch };
  }
}

/** Chapter 2: one framing per system. Bridges are lifted away so the parts can be seen. */
export function regionPreset(region: Exclude<RegionId, 'structure'>): ScenePreset {
  const disclosure = `${DISCLOSURE.movement} Bridges hidden in this view.`;
  switch (region) {
    case 'energy':
      return {
        view: { target: [SHAFT.barrel[0] + 3.5, SHAFT.barrel[1] - 3.4, -3], yaw: 200, pitch: -2, roll: 0, height: 27, width: 33, fov: 20 },
        layers: ['plate', 'train', 'regulator', 'barrelCover', 'winding', 'crown'],
        focus: ['crown', 'windingPinion', 'crownWheel', 'ratchet', 'click', 'barrel', 'barrelCover', 'arbor', 'mainspring'],
        labels: ['ratchet', 'click', 'crownWheel', 'windingPinion', 'barrel'],
        anchors: { windingPinion: [10.26, -0.41, -3.4], barrel: [-4.53, 7.86, -1.72] },
        disclosure,
      };
    case 'transmission':
      return {
        view: { target: [-2.6, 2, -2.5], yaw: 195, pitch: -4, roll: 0, height: 31, width: 34, fov: 20 },
        layers: ['plate', 'train', 'regulator', 'barrelCover'],
        focus: ['barrel', 'barrelCover', 'centreWheel', 'thirdWheel', 'fourthWheel', 'escapeWheel'],
        labels: ['barrel', 'centreWheel', 'thirdWheel', 'fourthWheel', 'escapeWheel'],
        anchors: { barrel: [-3.93, 11.6, -1.72] },
        disclosure,
      };
    case 'regulation':
      return {
        view: { target: [SHAFT.balance[0] - 1.3, SHAFT.balance[1] + 2.2, -2.2], yaw: 196, pitch: -5, roll: 0, height: 16.5, width: 22, fov: 20 },
        layers: ['plate', 'train', 'regulator', 'barrelCover'],
        focus: ['escapeWheel', 'palletFork', 'palletJewels', 'bankingPins', 'roller', 'balance', 'hairspring'],
        labels: ['escapeWheel', 'palletFork', 'balance', 'hairspring', 'roller'],
        anchors: { roller: [-2.61, -12.06, -2.08] },
        disclosure,
      };
    case 'display':
      return {
        view: { target: [0, 0, 1], yaw: 14, pitch: -8, roll: 0, height: 39, width: 44, fov: 20 },
        layers: ['plate', 'motion', 'hands', 'train'],
        focus: ['cannonPinion', 'minuteWheel', 'hourWheel', 'hourHand', 'minuteHand', 'secondHand'],
        labels: ['hourHand', 'minuteHand', 'secondHand', 'minuteWheel', 'hourWheel'],
        disclosure: 'Dial removed to show the gears behind the hands. Positions are reconstructed.',
      };
  }
}