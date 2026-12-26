import {
  isBranchStage,
  type BranchStage,
  type EvolutionStage,
  type Species,
} from "./evolution.ts"
import { SPRITES } from "./sprites.ts"

export type PetSpriteKey = keyof typeof SPRITES

export interface EvolutionDisplay {
  species: Species
  stage: BranchStage
  /** Variante de arte a usar sobre el cuerpo evolutivo (default: idle). */
  action?: "sleep" | "angry"
}

/**
 * Acciones/estados "cosméticos": el pet muestra el cuerpo de su especie+etapa.
 * Incluye idle, jugar, comer, beber, estudiar, disciplina y el gesto de "no".
 */
export const COSMETIC_STATES = [
  "baby_1",
  "baby_2",
  "playing",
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
 * Estados "indicador": conservan un sprite genérico aunque el pet haya
 * evolucionado, para no perder el feedback de estado. Trade-off asumido hasta
 * tener arte de estado por especie/etapa (ver matriz en `backlog.md`, P1-2).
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
 * Sprite idle lógico para una etapa. En las etapas de rama (`stage_1..4`) el
 * cuerpo evolutivo lo resuelve `PixelScreen` vía `resolvePetSprite`, por lo que
 * se mantiene `baby_1` como idle lógico (nunca se renderiza el bebé).
 */
export const getIdleSprite = (stage: EvolutionStage): PetSpriteKey =>
  stage === "baby_2" ? "baby_2" : "baby_1"

/**
 * Sprite sucio para una etapa. `baby_2` usa su variante propia; el resto de
 * etapas (incluidas las de rama) usan el indicador genérico hasta tener arte
 * sucio por especie (trade-off documentado en P1-4).
 */
export const getDirtySprite = (stage: EvolutionStage): PetSpriteKey =>
  stage === "baby_2" ? "baby_2_dirty" : "baby_dirty"

export interface SpriteResolution {
  /** Clave de sprite top-level a renderizar (base o indicador genérico). */
  sprite: PetSpriteKey
  /** Cuerpo evolutivo a superponer cuando aplica; `null` usa `sprite`. */
  evolution: EvolutionDisplay | null
}

/**
 * Resuelve qué se dibuja para un `petState` dado. Si el pet ya está en una rama
 * evolutiva y la acción es cosmética, renderiza el cuerpo de especie+etapa; si
 * es un indicador de estado, un estado terminal (`egg`/`dead`/`angel`/`demon`)
 * o aún es bebé/huevo, conserva el sprite genérico.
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
    if (isCosmeticState(petState)) {
      return { sprite: petState, evolution: { species, stage } }
    }
  }

  return { sprite: petState, evolution: null }
}

/**
 * Devuelve los frames de píxeles que corresponden a una resolución de sprite
 * (estado base/indicador o cuerpo evolutivo con su acción).
 */
export const getSpriteFrames = (resolution: SpriteResolution): number[][][] => {
  const { sprite, evolution } = resolution
  if (evolution) {
    if (evolution.action === "sleep") {
      return SPRITES.evolutionSleep[evolution.species][evolution.stage]
    }
    if (evolution.action === "angry") {
      return SPRITES.evolutionAngry[evolution.species][evolution.stage]
    }
    return SPRITES.evolution[evolution.species][evolution.stage]
  }
  return SPRITES[sprite] as number[][][]
}
