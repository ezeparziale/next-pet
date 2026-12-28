import assert from "node:assert/strict"
import test from "node:test"

import { SPRITES } from "./sprites.ts"

const SPECIES = ["trex", "brontosaurus", "triceratops"] as const
const STAGES = ["stage_1", "stage_2", "stage_3", "stage_4"] as const
// All 3 species share the same idle animation: lateral sway (B=A+1, D=A-1), no vertical bob.
const SWAY_SPECIES = ["trex", "brontosaurus", "triceratops"] as const
const EXPECTED_UNIQUE: Record<(typeof SPECIES)[number], number> = {
  trex: 3,
  brontosaurus: 3,
  triceratops: 3,
}

test("evolution sprites: 4 frames of 16x20 with expected unique poses", () => {
  for (const species of SPECIES) {
    for (const stage of STAGES) {
      const frames = SPRITES.evolution[species][stage]
      assert.equal(frames.length, 4, `${species}.${stage} frames`)
      for (const frame of frames) {
        assert.equal(frame.length, 16, `${species}.${stage} height`)
        assert.equal(frame[0].length, 20, `${species}.${stage} width`)
      }
      const unique = new Set(frames.map((frame) => JSON.stringify(frame))).size
      assert.equal(
        unique,
        EXPECTED_UNIQUE[species],
        `${species}.${stage} unique=${unique}`,
      )
    }
  }
})

test("evolution sleeping sprites: 2 different frames of 16x20", () => {
  for (const species of SPECIES) {
    for (const stage of STAGES) {
      const frames = SPRITES.evolutionSleep[species][stage]
      assert.equal(frames.length, 2, `${species}.${stage} frames`)
      for (const frame of frames) {
        assert.equal(frame.length, 16, `${species}.${stage} height`)
        assert.equal(frame[0].length, 20, `${species}.${stage} width`)
      }
      const unique = new Set(frames.map((f) => JSON.stringify(f))).size
      assert.equal(unique, 2, `${species}.${stage} unique=${unique}`)
    }
  }
})

test("baby_2 sleeping sprite: 2 different frames of 20x16", () => {
  const frames = SPRITES.baby_2_sleeping
  assert.equal(frames.length, 2)
  for (const frame of frames) {
    assert.equal(frame.length, 16)
    assert.equal(frame[0].length, 20)
  }
  const unique = new Set(frames.map((f) => JSON.stringify(f))).size
  assert.equal(unique, 2)
})

test("evolution angry sprites: 2 different frames of 16x20", () => {
  for (const species of SPECIES) {
    for (const stage of STAGES) {
      const frames = SPRITES.evolutionAngry[species][stage]
      assert.equal(frames.length, 2, `${species}.${stage} frames`)
      for (const frame of frames) {
        assert.equal(frame.length, 16, `${species}.${stage} height`)
        assert.equal(frame[0].length, 20, `${species}.${stage} width`)
      }
      const unique = new Set(frames.map((f) => JSON.stringify(f))).size
      assert.equal(unique, 2, `${species}.${stage} unique=${unique}`)
    }
  }
})

test("baby_2 angry sprite: 2 different frames of 20x16", () => {
  const frames = SPRITES.baby_2_angry
  assert.equal(frames.length, 2)
  for (const frame of frames) {
    assert.equal(frame.length, 16)
    assert.equal(frame[0].length, 20)
  }
  const unique = new Set(frames.map((f) => JSON.stringify(f))).size
  assert.equal(unique, 2)
})

test("celebration sprite: 2 distinct frames of 20x16", () => {
  const frames = SPRITES.celebration
  assert.equal(frames.length, 2)
  for (const frame of frames) {
    assert.equal(frame.length, 16)
    assert.equal(frame[0].length, 20)
  }
  assert.equal(new Set(frames.map((frame) => JSON.stringify(frame))).size, 2)
})

test("angel and demon sprites: 16x20 with expected poses", () => {
  const expected = {
    angel: { frames: 4, unique: 3 },
    demon: { frames: 4, unique: 3 },
  } as const
  for (const key of ["angel", "demon"] as const) {
    const frames = SPRITES[key]
    assert.equal(frames.length, expected[key].frames, `${key} frames`)
    for (const frame of frames) {
      assert.equal(frame.length, 16, `${key} height`)
      assert.equal(frame[0].length, 20, `${key} width`)
    }
    const unique = new Set(frames.map((frame) => JSON.stringify(frame))).size
    assert.equal(unique, expected[key].unique, `${key} unique`)
  }
})

const sameFrame = (a: number[][], b: number[][]): boolean =>
  JSON.stringify(a) === JSON.stringify(b)

const pixelCount = (frame: number[][]): number =>
  frame.flat().filter((p) => p === 1).length

const topRow = (frame: number[][]): number => frame.findIndex((row) => row.includes(1))

const shiftX = (frame: number[][], dx: number): number[][] =>
  frame.map((row) => {
    const out = new Array<number>(row.length).fill(0)
    row.forEach((p, x) => {
      const nx = x + dx
      if (p === 1 && nx >= 0 && nx < row.length) out[nx] = 1
    })
    return out
  })

test("evolution idle: intentional duplicate (frame3=frame0)", () => {
  for (const species of SPECIES) {
    for (const stage of STAGES) {
      const frames = SPRITES.evolution[species][stage]
      assert.ok(sameFrame(frames[2], frames[0]), `${species}.${stage} f3=f0`)
    }
  }
})

test("evolution idle: symmetric sway (B=A+1, D=A-1) with no vertical movement", () => {
  for (const species of SWAY_SPECIES) {
    for (const stage of STAGES) {
      const frames = SPRITES.evolution[species][stage]
      const [a, b, , d] = frames
      const tag = `${species}.${stage}`
      assert.ok(sameFrame(b, shiftX(a, 1)), `${tag} B=A(+1)`)
      assert.ok(sameFrame(d, shiftX(a, -1)), `${tag} D=A(-1)`)
      for (const frame of frames) {
        assert.equal(topRow(frame), topRow(a), `${tag} no vertical shift`)
        assert.equal(pixelCount(frame), pixelCount(a), `${tag} no clipping`)
      }
    }
  }
})

test("evolution: all 3 species rest on the same bottom row (y=15)", () => {
  for (const group of ["evolution", "evolutionSleep", "evolutionAngry"] as const) {
    for (const species of SPECIES) {
      for (const stage of STAGES) {
        const frames = SPRITES[group][species][stage]
        for (const [index, frame] of frames.entries()) {
          const bottom = frame.findLastIndex((row) => row.includes(1))
          assert.equal(
            bottom,
            15,
            `${group}.${species}.${stage} f${index + 1} rests on y=${bottom}`,
          )
        }
      }
    }
  }
})
