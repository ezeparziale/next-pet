import assert from "node:assert/strict"
import test from "node:test"

import type { EvolutionStage, Species } from "./evolution.ts"
import {
  COSMETIC_STATES,
  getDirtySprite,
  getIdleSprite,
  isCosmeticState,
  isStatusIndicatorState,
  resolvePetSprite,
  STATUS_INDICATOR_STATES,
} from "./pet-sprites.ts"
import { SPRITES } from "./sprites.ts"

const SPECIES: Species[] = ["trex", "brontosaurus", "triceratops"]
const BRANCH_STAGES = ["stage_1", "stage_2", "stage_3", "stage_4"] as const
const NON_BRANCH_STAGES: EvolutionStage[] = ["egg", "baby_1", "baby_2"]
const TERMINAL_STATES = ["egg", "dead", "angel", "demon"] as const

test("getIdleSprite usa la variante de bebé correcta por etapa", () => {
  assert.equal(getIdleSprite("baby_1"), "baby_1")
  assert.equal(getIdleSprite("baby_2"), "baby_2")
})

test("getIdleSprite mantiene idle lógico en etapas de rama", () => {
  for (const stage of BRANCH_STAGES) {
    assert.equal(getIdleSprite(stage), "baby_1")
  }
})

test("getDirtySprite distingue baby_2_dirty de baby_dirty", () => {
  assert.equal(getDirtySprite("baby_1"), "baby_dirty")
  assert.equal(getDirtySprite("baby_2"), "baby_2_dirty")
})

test("getDirtySprite cae al indicador genérico en etapas de rama", () => {
  for (const stage of BRANCH_STAGES) {
    assert.equal(getDirtySprite(stage), "baby_dirty")
  }
})

test("cosmético e indicador de estado son conjuntos disjuntos", () => {
  for (const state of COSMETIC_STATES) {
    assert.equal(isCosmeticState(state), true)
    assert.equal(isStatusIndicatorState(state), false, `${state}`)
  }
  for (const state of STATUS_INDICATOR_STATES) {
    assert.equal(isStatusIndicatorState(state), true)
    assert.equal(isCosmeticState(state), false, `${state}`)
  }
})

test("acciones cosméticas en etapas de rama usan el cuerpo evolutivo", () => {
  for (const species of SPECIES) {
    for (const stage of BRANCH_STAGES) {
      for (const state of COSMETIC_STATES) {
        const { sprite, evolution } = resolvePetSprite(stage, species, state)
        assert.equal(sprite, state)
        assert.deepEqual(
          evolution,
          { species, stage },
          `${species}.${stage} · ${state}`,
        )
      }
    }
  }
})

test("angry en etapas de rama usa variante de enojo por especie×etapa", () => {
  for (const species of SPECIES) {
    for (const stage of BRANCH_STAGES) {
      const { sprite, evolution } = resolvePetSprite(stage, species, "angry")
      assert.equal(sprite, "angry")
      assert.deepEqual(evolution, { species, stage, action: "angry" })
      const frames = SPRITES.evolutionAngry[species][stage]
      assert.ok(frames && frames.length === 2, `${species}.${stage}`)
    }
  }
})

test("sleeping en baby_2 usa su variante propia", () => {
  const { sprite, evolution } = resolvePetSprite("baby_2", null, "sleeping")
  assert.equal(sprite, "baby_2_sleeping")
  assert.equal(evolution, null)
  assert.equal(SPRITES.baby_2_sleeping.length, 2)
})

test("angry en baby_2 usa su variante propia", () => {
  const { sprite, evolution } = resolvePetSprite("baby_2", null, "angry")
  assert.equal(sprite, "baby_2_angry")
  assert.equal(evolution, null)
  assert.equal(SPRITES.baby_2_angry.length, 2)
})

test("estados indicador en etapas de rama conservan sprite genérico", () => {
  for (const species of SPECIES) {
    for (const stage of BRANCH_STAGES) {
      for (const state of STATUS_INDICATOR_STATES) {
        if (state === "sleeping" || state === "angry") continue
        const { sprite, evolution } = resolvePetSprite(stage, species, state)
        assert.equal(sprite, state)
        assert.equal(evolution, null, `${species}.${stage} · ${state}`)
      }
    }
  }
})

test("sleeping en etapas de rama usa variante de sueño por especie×etapa", () => {
  for (const species of SPECIES) {
    for (const stage of BRANCH_STAGES) {
      const { sprite, evolution } = resolvePetSprite(stage, species, "sleeping")
      assert.equal(sprite, "sleeping")
      assert.deepEqual(evolution, { species, stage, action: "sleep" })
      const frames = SPRITES.evolutionSleep[species][stage]
      assert.ok(frames && frames.length === 2, `${species}.${stage}`)
    }
  }
})

test("estados terminales nunca usan cuerpo evolutivo", () => {
  for (const species of SPECIES) {
    for (const stage of BRANCH_STAGES) {
      for (const state of TERMINAL_STATES) {
        assert.equal(resolvePetSprite(stage, species, state).evolution, null)
      }
    }
  }
})

test("pre-evolución (egg/baby) no usa cuerpo evolutivo", () => {
  for (const species of SPECIES) {
    for (const stage of NON_BRANCH_STAGES) {
      for (const state of COSMETIC_STATES) {
        assert.equal(
          resolvePetSprite(stage, species, state).evolution,
          null,
          `${stage} · ${state}`,
        )
      }
    }
  }
})

test("sin especie fijada nunca usa cuerpo evolutivo", () => {
  for (const state of COSMETIC_STATES) {
    assert.equal(resolvePetSprite("stage_2", null, state).evolution, null)
  }
})

test("matriz de cobertura: toda celda resuelve a un sprite renderizable", () => {
  const allStates = [...COSMETIC_STATES, ...STATUS_INDICATOR_STATES, ...TERMINAL_STATES]
  for (const species of SPECIES) {
    for (const stage of BRANCH_STAGES) {
      for (const state of allStates) {
        const { sprite, evolution } = resolvePetSprite(stage, species, state)
        if (evolution) {
          const frames =
            evolution.action === "sleep"
              ? SPRITES.evolutionSleep[evolution.species][evolution.stage]
              : evolution.action === "angry"
                ? SPRITES.evolutionAngry[evolution.species][evolution.stage]
                : SPRITES.evolution[evolution.species][evolution.stage]
          assert.ok(frames && frames.length > 0, `${species}.${stage}`)
        } else {
          const frames = SPRITES[sprite] as number[][][]
          assert.ok(frames && frames.length > 0, `${stage} · ${sprite}`)
        }
      }
    }
  }
})
