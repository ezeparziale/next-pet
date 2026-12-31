import {
  isBranchStage,
  type BranchStage,
  type EvolutionStage,
  type Species,
} from "./evolution"
import { SPRITES } from "./sprites"

export type PetSpriteKey = keyof typeof SPRITES

export interface EvolutionDisplay {
  species: Species
  stage: BranchStage
  /** Art variant to overlay on the evolved body (default: idle). */
  action?: "sleep" | "angry" | "no" | "discipline" | "water" | "study" | "dirty"
}

/**
 * "Cosmetic" actions/states: the pet shows its species+stage body.
 * Includes idle, eating, drinking, studying, discipline and the "no" gesture.
 */
export const COSMETIC_STATES = [
  "baby_1",
  "baby_2",
  "eating_1",
  "eating_hamburger",
  "eating_ice_cream",
  "eating_apple",
  "eating_carrot",
  "eating_chicken_leg",
  "eating_noodle",
  "drinking_water",
  "studying",
  "discipline",
  "no",
] as const satisfies readonly PetSpriteKey[]

export type CosmeticState = (typeof COSMETIC_STATES)[number]

/**
 * "Indicator" states: keep a generic sprite even after evolution so status
 * feedback is not lost. Accepted trade-off until per-species/stage status art
 * exists (see matrix in `backlog.md`, P1-2).
 */
export const STATUS_INDICATOR_STATES = [
  "baby_dirty",
  "baby_2_dirty",
  "sick_1",
  "sleeping",
  "shiver",
  "angry",
  "give_medicine",
  "baby_shower",
] as const satisfies readonly PetSpriteKey[]

export type StatusIndicatorState = (typeof STATUS_INDICATOR_STATES)[number]

const COSMETIC_SET = new Set<PetSpriteKey>(COSMETIC_STATES)

export const isCosmeticState = (state: PetSpriteKey): state is CosmeticState =>
  COSMETIC_SET.has(state)

const STATUS_INDICATOR_SET = new Set<PetSpriteKey>(STATUS_INDICATOR_STATES)

export const isStatusIndicatorState = (
  state: PetSpriteKey,
): state is StatusIndicatorState => STATUS_INDICATOR_SET.has(state)

/**
 * Logical idle sprite for a stage. In branch stages (`stage_1..4`) the evolved
 * body is resolved by `PixelScreen` via `resolvePetSprite`, so `baby_1` is kept
 * as the logical idle (the baby is never rendered).
 */
export const getIdleSprite = (stage: EvolutionStage): PetSpriteKey =>
  stage === "baby_2" ? "baby_2" : "baby_1"

/**
 * Dirty sprite for a stage. `baby_2` uses its own variant; all other stages
 * (including branch stages) use the generic indicator until per-species dirty
 * art exists (trade-off documented in P1-4).
 */
export const getDirtySprite = (stage: EvolutionStage): PetSpriteKey =>
  stage === "baby_2" ? "baby_2_dirty" : "baby_dirty"

type EvolutionNoFrames = Partial<
  Record<Species, Partial<Record<BranchStage, number[][][]>>>
>

/**
 * Dedicated "no" gesture frames for a species/stage pair, when available.
 * Species/stages without reference art fall back to their idle animation.
 */
export const getEvolutionNoFrames = (
  species: Species,
  stage: BranchStage,
): number[][][] | null =>
  (SPRITES.evolutionNo as EvolutionNoFrames)[species]?.[stage] ?? null

type EvolutionDisciplineFrames = Partial<
  Record<Species, Partial<Record<BranchStage, number[][][]>>>
>

/**
 * Dedicated "discipline" reaction frames for a species/stage pair, when
 * available. Species/stages without reference art fall back to idle.
 */
export const getEvolutionDisciplineFrames = (
  species: Species,
  stage: BranchStage,
): number[][][] | null =>
  (SPRITES.evolutionDiscipline as EvolutionDisciplineFrames)[species]?.[stage] ?? null

type EvolutionWaterFrames = Partial<
  Record<Species, Partial<Record<BranchStage, number[][][]>>>
>

/**
 * Dedicated "drinking water" frames for a species/stage pair, when available.
 * Species/stages without reference art fall back to their idle animation.
 */
export const getEvolutionWaterFrames = (
  species: Species,
  stage: BranchStage,
): number[][][] | null =>
  (SPRITES.evolutionWater as EvolutionWaterFrames)[species]?.[stage] ?? null

type EvolutionStudyFrames = Partial<
  Record<Species, Partial<Record<BranchStage, number[][][]>>>
>

/**
 * Dedicated "studying" frames for a species/stage pair, when available.
 * Species/stages without reference art fall back to their idle animation.
 */
export const getEvolutionStudyFrames = (
  species: Species,
  stage: BranchStage,
): number[][][] | null =>
  (SPRITES.evolutionStudy as EvolutionStudyFrames)[species]?.[stage] ?? null

type EvolutionSleepLightOffFrames = Partial<
  Record<Species, Partial<Record<BranchStage, number[][][]>>>
>

/**
 * Dedicated sleeping frames shown while the screen light is off. With the
 * light off, only these pixels remain visible (e.g. Brontosaurus stage 3/4
 * keeps the Z and closed eyes/mouth on a dark screen). Species/stages without
 * dedicated art keep the regular inverted sleeping frames.
 */
export const getEvolutionSleepLightOffFrames = (
  species: Species,
  stage: BranchStage,
): number[][][] | null =>
  (SPRITES.evolutionSleepLightOff as EvolutionSleepLightOffFrames)[species]?.[stage] ??
  null

type EvolutionDirtyFrames = Partial<
  Record<Species, Partial<Record<BranchStage, number[][][]>>>
>

/**
 * Dedicated dirty-state frames for a species/stage pair, when available.
 * Species/stages without reference art fall back to their idle animation.
 */
export const getEvolutionDirtyFrames = (
  species: Species,
  stage: BranchStage,
): number[][][] | null =>
  (SPRITES.evolutionDirty as EvolutionDirtyFrames)[species]?.[stage] ?? null

export interface SpriteResolution {
  /** Top-level sprite key to render (base or generic indicator). */
  sprite: PetSpriteKey
  /** Evolved body to overlay when applicable; `null` uses `sprite`. */
  evolution: EvolutionDisplay | null
}

/**
 * Resolves what to draw for a given `petState`. If the pet is already in an
 * evolutionary branch and the action is cosmetic, render the species+stage
 * body; if it is a status indicator, a terminal state (`egg`/`dead`/`angel`/`demon`)
 * or still a baby/egg, keep the generic sprite.
 */
export const resolvePetSprite = (
  stage: EvolutionStage,
  species: Species | null,
  petState: PetSpriteKey,
): SpriteResolution => {
  if (stage === "baby_2") {
    if (petState === "sleeping") {
      return { sprite: "baby_2_sleeping", evolution: null }
    }
    if (petState === "angry") {
      return { sprite: "baby_2_angry", evolution: null }
    }
  }

  if (species !== null && isBranchStage(stage)) {
    if (petState === "sleeping") {
      return {
        sprite: petState,
        evolution: { species, stage, action: "sleep" },
      }
    }
    if (petState === "angry") {
      return {
        sprite: petState,
        evolution: { species, stage, action: "angry" },
      }
    }
    if (petState === "no") {
      return {
        sprite: petState,
        evolution: { species, stage, action: "no" },
      }
    }
    if (petState === "discipline") {
      return {
        sprite: petState,
        evolution: { species, stage, action: "discipline" },
      }
    }
    if (petState === "drinking_water") {
      return {
        sprite: petState,
        evolution: { species, stage, action: "water" },
      }
    }
    if (petState === "studying") {
      return {
        sprite: petState,
        evolution: { species, stage, action: "study" },
      }
    }
    if (petState === "baby_dirty" || petState === "baby_2_dirty") {
      return {
        sprite: petState,
        evolution: { species, stage, action: "dirty" },
      }
    }
    if (isCosmeticState(petState)) {
      return { sprite: petState, evolution: { species, stage } }
    }
  }

  return { sprite: petState, evolution: null }
}

/**
 * Returns the pixel frames corresponding to a sprite resolution
 * (base/indicator state or evolved body with its action).
 */
export const getSpriteFrames = (
  resolution: SpriteResolution,
  options?: { isLightOn?: boolean },
): number[][][] => {
  const { sprite, evolution } = resolution
  if (evolution) {
    if (evolution.action === "sleep") {
      if (options?.isLightOn === false) {
        return (
          getEvolutionSleepLightOffFrames(evolution.species, evolution.stage) ??
          SPRITES.evolutionSleep[evolution.species][evolution.stage]
        )
      }
      return SPRITES.evolutionSleep[evolution.species][evolution.stage]
    }
    if (evolution.action === "angry") {
      return SPRITES.evolutionAngry[evolution.species][evolution.stage]
    }
    if (evolution.action === "no") {
      return (
        getEvolutionNoFrames(evolution.species, evolution.stage) ??
        SPRITES.evolution[evolution.species][evolution.stage]
      )
    }
    if (evolution.action === "discipline") {
      return (
        getEvolutionDisciplineFrames(evolution.species, evolution.stage) ??
        SPRITES.evolution[evolution.species][evolution.stage]
      )
    }
    if (evolution.action === "water") {
      return (
        getEvolutionWaterFrames(evolution.species, evolution.stage) ??
        SPRITES.evolution[evolution.species][evolution.stage]
      )
    }
    if (evolution.action === "study") {
      return (
        getEvolutionStudyFrames(evolution.species, evolution.stage) ??
        SPRITES.evolution[evolution.species][evolution.stage]
      )
    }
    if (evolution.action === "dirty") {
      return (
        getEvolutionDirtyFrames(evolution.species, evolution.stage) ??
        SPRITES.evolution[evolution.species][evolution.stage]
      )
    }
    return SPRITES.evolution[evolution.species][evolution.stage]
  }
  return SPRITES[sprite] as number[][][]
}
