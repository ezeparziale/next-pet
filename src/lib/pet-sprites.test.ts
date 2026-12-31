import assert from "node:assert/strict"
import test from "node:test"

import type { EvolutionStage, Species } from "./evolution"
import {
  COSMETIC_STATES,
  getDirtySprite,
  getEvolutionDirtyFrames,
  getEvolutionDisciplineFrames,
  getEvolutionNoFrames,
  getEvolutionSleepLightOffFrames,
  getEvolutionStudyFrames,
  getEvolutionWaterFrames,
  getIdleSprite,
  getSpriteFrames,
  isCosmeticState,
  isStatusIndicatorState,
  resolvePetSprite,
  STATUS_INDICATOR_STATES,
} from "./pet-sprites"
import { SPRITES } from "./sprites"

const SPECIES: Species[] = ["trex", "brontosaurus", "triceratops"]
const BRANCH_STAGES = ["stage_1", "stage_2", "stage_3", "stage_4"] as const
const NON_BRANCH_STAGES: EvolutionStage[] = ["egg", "baby_1", "baby_2"]
const TERMINAL_STATES = ["egg", "dead", "angel", "demon"] as const

test("getIdleSprite uses the right baby variant per stage", () => {
  assert.equal(getIdleSprite("baby_1"), "baby_1")
  assert.equal(getIdleSprite("baby_2"), "baby_2")
})

test("getIdleSprite keeps the logical idle in branch stages", () => {
  for (const stage of BRANCH_STAGES) {
    assert.equal(getIdleSprite(stage), "baby_1")
  }
})

test("getDirtySprite distinguishes baby_2_dirty from baby_dirty", () => {
  assert.equal(getDirtySprite("baby_1"), "baby_dirty")
  assert.equal(getDirtySprite("baby_2"), "baby_2_dirty")
})

test("getDirtySprite falls back to the generic indicator in branch stages", () => {
  for (const stage of BRANCH_STAGES) {
    assert.equal(getDirtySprite(stage), "baby_dirty")
  }
})

test("cosmetic and status indicator sets are disjoint", () => {
  for (const state of COSMETIC_STATES) {
    assert.equal(isCosmeticState(state), true)
    assert.equal(isStatusIndicatorState(state), false, `${state}`)
  }
  for (const state of STATUS_INDICATOR_STATES) {
    assert.equal(isStatusIndicatorState(state), true)
    assert.equal(isCosmeticState(state), false, `${state}`)
  }
})

test("cosmetic actions in branch stages use the evolved body", () => {
  for (const species of SPECIES) {
    for (const stage of BRANCH_STAGES) {
      for (const state of COSMETIC_STATES) {
        if (
          state === "no" ||
          state === "discipline" ||
          state === "drinking_water" ||
          state === "studying"
        )
          continue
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

test("no gesture in branch stages uses dedicated art when available, else idle", () => {
  for (const species of SPECIES) {
    for (const stage of BRANCH_STAGES) {
      const resolution = resolvePetSprite(stage, species, "no")
      assert.equal(resolution.sprite, "no")
      assert.deepEqual(resolution.evolution, { species, stage, action: "no" })

      const frames = getSpriteFrames(resolution)
      const dedicated = getEvolutionNoFrames(species, stage)
      if (species === "brontosaurus" && (stage === "stage_3" || stage === "stage_4")) {
        assert.ok(dedicated, `brontosaurus.${stage} dedicated no frames`)
        assert.deepEqual(frames, dedicated)
        assert.equal(frames.length, 2)
        assert.equal(new Set(frames.map((frame) => JSON.stringify(frame))).size, 2)
      } else {
        assert.equal(dedicated, null, `${species}.${stage} has no dedicated art yet`)
        assert.deepEqual(frames, SPRITES.evolution[species][stage])
      }
    }
  }
})

test("discipline in branch stages uses dedicated art when available, else idle", () => {
  for (const species of SPECIES) {
    for (const stage of BRANCH_STAGES) {
      const resolution = resolvePetSprite(stage, species, "discipline")
      assert.equal(resolution.sprite, "discipline")
      assert.deepEqual(resolution.evolution, {
        species,
        stage,
        action: "discipline",
      })

      const frames = getSpriteFrames(resolution)
      const dedicated = getEvolutionDisciplineFrames(species, stage)
      if (species === "brontosaurus" && (stage === "stage_3" || stage === "stage_4")) {
        assert.ok(dedicated, `brontosaurus.${stage} dedicated discipline frames`)
        assert.deepEqual(frames, dedicated)
        assert.equal(frames.length, 2)
        assert.equal(new Set(frames.map((frame) => JSON.stringify(frame))).size, 2)
      } else {
        assert.equal(dedicated, null, `${species}.${stage} has no dedicated art yet`)
        assert.deepEqual(frames, SPRITES.evolution[species][stage])
      }
    }
  }
})

test("drinking water in branch stages uses dedicated art when available, else idle", () => {
  for (const species of SPECIES) {
    for (const stage of BRANCH_STAGES) {
      const resolution = resolvePetSprite(stage, species, "drinking_water")
      assert.equal(resolution.sprite, "drinking_water")
      assert.deepEqual(resolution.evolution, {
        species,
        stage,
        action: "water",
      })

      const frames = getSpriteFrames(resolution)
      const dedicated = getEvolutionWaterFrames(species, stage)
      if (species === "brontosaurus" && (stage === "stage_3" || stage === "stage_4")) {
        assert.ok(dedicated, `brontosaurus.${stage} dedicated water frames`)
        assert.deepEqual(frames, dedicated)
        assert.equal(frames.length, 11)
        assert.equal(new Set(frames.map((frame) => JSON.stringify(frame))).size, 9)
      } else {
        assert.equal(dedicated, null, `${species}.${stage} has no dedicated art yet`)
        assert.deepEqual(frames, SPRITES.evolution[species][stage])
      }
    }
  }
})

test("studying in branch stages uses dedicated art when available, else idle", () => {
  for (const species of SPECIES) {
    for (const stage of BRANCH_STAGES) {
      const resolution = resolvePetSprite(stage, species, "studying")
      assert.equal(resolution.sprite, "studying")
      assert.deepEqual(resolution.evolution, {
        species,
        stage,
        action: "study",
      })

      const frames = getSpriteFrames(resolution)
      const dedicated = getEvolutionStudyFrames(species, stage)
      if (species === "brontosaurus" && stage === "stage_3") {
        assert.ok(dedicated, `brontosaurus.${stage} dedicated study frames`)
        assert.deepEqual(frames, dedicated)
        assert.equal(frames.length, 2)
        assert.equal(new Set(frames.map((frame) => JSON.stringify(frame))).size, 2)
      } else {
        assert.equal(dedicated, null, `${species}.${stage} has no dedicated art yet`)
        assert.deepEqual(frames, SPRITES.evolution[species][stage])
      }
    }
  }
})

test("dirty in branch stages uses dedicated art when available, else idle", () => {
  for (const species of SPECIES) {
    for (const stage of BRANCH_STAGES) {
      const resolution = resolvePetSprite(stage, species, "baby_dirty")
      assert.equal(resolution.sprite, "baby_dirty")
      assert.deepEqual(resolution.evolution, {
        species,
        stage,
        action: "dirty",
      })

      const frames = getSpriteFrames(resolution)
      const dedicated = getEvolutionDirtyFrames(species, stage)
      if (species === "brontosaurus" && (stage === "stage_3" || stage === "stage_4")) {
        assert.ok(dedicated, `brontosaurus.${stage} dedicated dirty frames`)
        assert.deepEqual(frames, dedicated)
        assert.equal(frames.length, 2)
        assert.equal(new Set(frames.map((frame) => JSON.stringify(frame))).size, 2)
      } else {
        assert.equal(dedicated, null, `${species}.${stage} has no dedicated art yet`)
        assert.deepEqual(frames, SPRITES.evolution[species][stage])
      }
    }
  }
})

test("angry in branch stages uses a species×stage angry variant", () => {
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

test("sleeping in baby_2 uses its own variant", () => {
  const { sprite, evolution } = resolvePetSprite("baby_2", null, "sleeping")
  assert.equal(sprite, "baby_2_sleeping")
  assert.equal(evolution, null)
  assert.equal(SPRITES.baby_2_sleeping.length, 2)
})

test("angry in baby_2 uses its own variant", () => {
  const { sprite, evolution } = resolvePetSprite("baby_2", null, "angry")
  assert.equal(sprite, "baby_2_angry")
  assert.equal(evolution, null)
  assert.equal(SPRITES.baby_2_angry.length, 2)
})

test("status indicator states in branch stages keep the generic sprite", () => {
  for (const species of SPECIES) {
    for (const stage of BRANCH_STAGES) {
      for (const state of STATUS_INDICATOR_STATES) {
        if (
          state === "sleeping" ||
          state === "angry" ||
          state === "baby_dirty" ||
          state === "baby_2_dirty"
        )
          continue
        const { sprite, evolution } = resolvePetSprite(stage, species, state)
        assert.equal(sprite, state)
        assert.equal(evolution, null, `${species}.${stage} · ${state}`)
      }
    }
  }
})

test("sleeping in branch stages uses a species×stage sleeping variant", () => {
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

test("brontosaurus stage_3 and stage_4 sleeping light off uses dedicated light-off frames only when light is off", () => {
  for (const stage of ["stage_3", "stage_4"] as const) {
    const evolution = {
      species: "brontosaurus" as const,
      stage,
      action: "sleep" as const,
    }
    const resolution = { sprite: "sleeping" as const, evolution }
    const lightOff = getEvolutionSleepLightOffFrames("brontosaurus", stage)
    assert.ok(lightOff, stage)
    assert.equal(lightOff.length, 2, stage)
    assert.deepEqual(getSpriteFrames(resolution, { isLightOn: false }), lightOff)
    assert.deepEqual(
      getSpriteFrames(resolution, { isLightOn: true }),
      SPRITES.evolutionSleep.brontosaurus[stage],
    )
    assert.deepEqual(
      getSpriteFrames(resolution),
      SPRITES.evolutionSleep.brontosaurus[stage],
    )
  }

  for (const species of SPECIES) {
    for (const stage of BRANCH_STAGES) {
      if (species === "brontosaurus" && (stage === "stage_3" || stage === "stage_4"))
        continue
      assert.equal(getEvolutionSleepLightOffFrames(species, stage), null)
      const resolution = {
        sprite: "sleeping" as const,
        evolution: { species, stage, action: "sleep" as const },
      }
      assert.deepEqual(
        getSpriteFrames(resolution, { isLightOn: false }),
        SPRITES.evolutionSleep[species][stage],
      )
    }
  }
})

test("terminal states never use the evolved body", () => {
  for (const species of SPECIES) {
    for (const stage of BRANCH_STAGES) {
      for (const state of TERMINAL_STATES) {
        assert.equal(resolvePetSprite(stage, species, state).evolution, null)
      }
    }
  }
})

test("pre-evolution (egg/baby) never uses the evolved body", () => {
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

test("no species set never uses the evolved body", () => {
  for (const state of COSMETIC_STATES) {
    assert.equal(resolvePetSprite("stage_2", null, state).evolution, null)
  }
})

test("coverage matrix: every cell resolves to a renderable sprite", () => {
  const allStates = [...COSMETIC_STATES, ...STATUS_INDICATOR_STATES, ...TERMINAL_STATES]
  for (const species of SPECIES) {
    for (const stage of BRANCH_STAGES) {
      for (const state of allStates) {
        const { sprite, evolution } = resolvePetSprite(stage, species, state)
        if (evolution) {
          const frames = getSpriteFrames({ sprite, evolution })
          assert.ok(frames && frames.length > 0, `${species}.${stage}`)
        } else {
          const frames = SPRITES[sprite] as number[][][]
          assert.ok(frames && frames.length > 0, `${stage} · ${sprite}`)
        }
      }
    }
  }
})
