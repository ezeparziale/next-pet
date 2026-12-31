import assert from "node:assert/strict"
import test from "node:test"

import { SPRITES } from "./sprites"

const SPECIES = ["trex", "brontosaurus", "triceratops"] as const
const STAGES = ["stage_1", "stage_2", "stage_3", "stage_4"] as const
// Shared idle animation is a lateral sway (B=A+1, D=A-1), no vertical bob.
// Brontosaurus stage 3 and stage 4 are the exceptions: they alternate two
// reference poses (A, B, A, B).
const SWAY_SPECIES = ["trex", "brontosaurus", "triceratops"] as const
const isBrontosaurusReferenceIdle = (
  species: (typeof SPECIES)[number],
  stage: (typeof STAGES)[number],
) => species === "brontosaurus" && (stage === "stage_3" || stage === "stage_4")
const expectedUnique = (
  species: (typeof SPECIES)[number],
  stage: (typeof STAGES)[number],
) => (isBrontosaurusReferenceIdle(species, stage) ? 2 : 3)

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
        expectedUnique(species, stage),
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

test("brontosaurus stage_3 alternates its two reference frames (A, B, A, B)", () => {
  const frames = SPRITES.evolution.brontosaurus.stage_3
  assert.ok(sameFrame(frames[2], frames[0]), "frame3=frame1")
  assert.ok(sameFrame(frames[3], frames[1]), "frame4=frame2")
  assert.ok(!sameFrame(frames[0], frames[1]), "frame1 and frame2 differ")

  const ascii = (frame: number[][]): string =>
    frame
      .map((row) => row.map((pixel) => (pixel === 1 ? "#" : ".")).join(""))
      .join("\n")

  assert.equal(
    ascii(frames[0]),
    [
      "....................",
      "....................",
      "....................",
      ".....#####..........",
      "....#.....#.........",
      "...#.......#........",
      "...#.#..#..#........",
      "...#.......#........",
      "...#.......#........",
      "....##.....##.......",
      ".....#......##......",
      "....#........##.....",
      "....#.........###...",
      "....#...........#...",
      "....#..#..#..####...",
      ".....##.##.###......",
    ].join("\n"),
    "frame1 (reference frame 1)",
  )
  assert.equal(
    ascii(frames[1]),
    [
      "....................",
      "....................",
      "....................",
      ".....#####..........",
      "....#.....#.........",
      "...#.......#........",
      "...#.......#........",
      "...#.#..#..#........",
      "...#.......#........",
      "....##.....##.......",
      ".....#......##......",
      "....#........####...",
      "....#...........#...",
      "....#.........##....",
      "...#..#..#..##......",
      "....##.##.###.......",
    ].join("\n"),
    "frame2 (reference frame 2)",
  )
})

test("brontosaurus stage_4 alternates its two reference frames (A, B, A, B)", () => {
  const frames = SPRITES.evolution.brontosaurus.stage_4
  assert.ok(sameFrame(frames[2], frames[0]), "frame3=frame1")
  assert.ok(sameFrame(frames[3], frames[1]), "frame4=frame2")
  assert.ok(!sameFrame(frames[0], frames[1]), "frame1 and frame2 differ")

  const ascii = (frame: number[][]): string =>
    frame
      .map((row) => row.map((pixel) => (pixel === 1 ? "#" : ".")).join(""))
      .join("\n")

  assert.equal(
    ascii(frames[0]),
    [
      "..####..............",
      ".#....#.............",
      "#......#............",
      "#.#.#..#............",
      "#......#............",
      "#......#............",
      ".###...#............",
      "...#...#............",
      "...#....##..........",
      "..#......###........",
      ".##........##.......",
      ".#..........##......",
      ".#...........###....",
      ".#..#..........##...",
      ".#..#..##..######...",
      "..##.###.###........",
    ].join("\n"),
    "frame1 (reference frame 1)",
  )
  assert.equal(
    ascii(frames[1]),
    [
      "..####..............",
      ".#....#.............",
      "#......#............",
      "#.#..#.#............",
      "#......#............",
      "#......#............",
      ".###...#............",
      "...#...#............",
      "...#....##..........",
      "..#......###...##...",
      ".##........####.#...",
      ".#..............#...",
      ".#............##....",
      ".#.#.........##.....",
      ".#.#..##..####......",
      "..#.###.###.........",
    ].join("\n"),
    "frame2 (reference frame 2)",
  )
})

test("brontosaurus stage_3 no gesture alternates its two reference frames", () => {
  const frames = SPRITES.evolutionNo.brontosaurus.stage_3
  assert.equal(frames.length, 2)
  for (const frame of frames) {
    assert.equal(frame.length, 16)
    for (const row of frame) assert.equal(row.length, 20)
  }
  assert.equal(new Set(frames.map((frame) => JSON.stringify(frame))).size, 2)

  const ascii = (frame: number[][]): string =>
    frame
      .map((row) => row.map((pixel) => (pixel === 1 ? "#" : ".")).join(""))
      .join("\n")

  assert.equal(
    ascii(frames[0]),
    [
      "....................",
      "....................",
      "....................",
      ".....######.........",
      "....#......#........",
      "...#........#.......",
      "...#...#....#.......",
      "...#........#.......",
      "...#####....#.......",
      "...#........#.......",
      "....##.....#........",
      ".....#......###.....",
      "....#.........###...",
      "....#...........#...",
      "....#..#..#..####...",
      ".....##.##.###......",
    ].join("\n"),
    "no frame 1 (reference frame 1)",
  )
  assert.equal(
    ascii(frames[1]),
    [
      "....................",
      "....................",
      "....................",
      ".....######.........",
      "....#......#........",
      "...#........#.......",
      "...#....#...#.......",
      "...#........#.......",
      "...#....#####.......",
      "...#........#.......",
      "....##.....#........",
      ".....#......###.....",
      "....#.........###...",
      "....#...........#...",
      "....#..#..#..####...",
      ".....##.##.###......",
    ].join("\n"),
    "no frame 2 (reference frame 2)",
  )
})

test("brontosaurus stage_4 no gesture alternates its two reference frames", () => {
  const frames = SPRITES.evolutionNo.brontosaurus.stage_4
  assert.equal(frames.length, 2)
  for (const frame of frames) {
    assert.equal(frame.length, 16)
    for (const row of frame) assert.equal(row.length, 20)
  }
  assert.equal(new Set(frames.map((frame) => JSON.stringify(frame))).size, 2)

  const ascii = (frame: number[][]): string =>
    frame
      .map((row) => row.map((pixel) => (pixel === 1 ? "#" : ".")).join(""))
      .join("\n")

  assert.equal(
    ascii(frames[0]),
    [
      "..######............",
      ".#......#...........",
      "#........#..........",
      "#..##....#..........",
      "#........#..........",
      "#####....#..........",
      "#........#..........",
      ".#......#...........",
      "..##.....##.........",
      "...#......###.......",
      "..##........##......",
      "..#..........##.....",
      "..#...........###...",
      "..#..#..........##..",
      "..#..#..##..######..",
      "...##.###.###.......",
    ].join("\n"),
    "no frame 1 (reference frame 1)",
  )
  assert.equal(
    ascii(frames[1]),
    [
      "..######............",
      ".#......#...........",
      "#........#..........",
      "#....##..#..........",
      "#........#..........",
      "#....#####..........",
      "#........#..........",
      ".#......#...........",
      "..##.....##.........",
      "...#......###.......",
      "..##........##......",
      "..#..........##.....",
      "..#...........###...",
      "..#..#..........##..",
      "..#..#..##..######..",
      "...##.###.###.......",
    ].join("\n"),
    "no frame 2 (reference frame 2)",
  )
})

test("brontosaurus stage_3 discipline alternates its two reference frames", () => {
  const frames = SPRITES.evolutionDiscipline.brontosaurus.stage_3
  assert.equal(frames.length, 2)
  for (const frame of frames) {
    assert.equal(frame.length, 16)
    for (const row of frame) assert.equal(row.length, 20)
    assert.equal(
      frame.findLastIndex((row) => row.includes(1)),
      15,
    )
  }
  assert.equal(new Set(frames.map((frame) => JSON.stringify(frame))).size, 2)

  const ascii = (frame: number[][]): string =>
    frame
      .map((row) => row.map((pixel) => (pixel === 1 ? "#" : ".")).join(""))
      .join("\n")

  assert.equal(
    ascii(frames[0]),
    [
      "..#######....##.....",
      ".#.......####..#....",
      "#.......#......####.",
      "#.##..##.###........",
      "#.......#...........",
      "#...##...###........",
      "#.......#...........",
      ".#.......###........",
      "..##....#.......###.",
      "...#.....#######....",
      "..##.........#......",
      "..#..........##.....",
      "..#...........###...",
      "..#..#..........##..",
      "..#..#..##..######..",
      "...##.###.###.......",
    ].join("\n"),
    "discipline frame 1 (reference frame 1)",
  )
  assert.equal(
    ascii(frames[1]),
    [
      "..#######...........",
      ".#.......#..........",
      "#.........#...##....",
      "#.##..##..####..#...",
      "#........#......###.",
      "#..####...###.......",
      "#........#..........",
      ".#........###.......",
      "..##.....#..........",
      "...#......###.......",
      "..##.....#.......##.",
      "..#.......#######...",
      "..#.............##..",
      "..#..#........###...",
      "..#..#..##..###.....",
      "...##.###.###.......",
    ].join("\n"),
    "discipline frame 2 (reference frame 2)",
  )
})

test("brontosaurus stage_4 discipline reuses stage_3 reference frames", () => {
  assert.deepEqual(
    SPRITES.evolutionDiscipline.brontosaurus.stage_4,
    SPRITES.evolutionDiscipline.brontosaurus.stage_3,
  )
})

test("brontosaurus stage_4 drinking water keeps generic glass and adds reference dino", () => {
  const frames = SPRITES.evolutionWater.brontosaurus.stage_4
  assert.equal(frames.length, 11)
  for (const frame of frames) {
    assert.equal(frame.length, 16)
    for (const row of frame) assert.equal(row.length, 20)
  }
  assert.equal(new Set(frames.map((frame) => JSON.stringify(frame))).size, 9)

  const generic = SPRITES.drinking_water
  for (let i = 0; i < 7; i += 1) {
    for (let r = 0; r < 16; r += 1) {
      assert.deepEqual(
        frames[i][r].slice(0, 9),
        generic[i][r].slice(0, 9),
        `frame ${i} row ${r} keeps generic glass`,
      )
    }
  }

  const ascii = (frame: number[][]): string =>
    frame
      .map((row) => row.map((pixel) => (pixel === 1 ? "#" : ".")).join(""))
      .join("\n")

  assert.deepEqual(frames[7], frames[9])
  assert.deepEqual(frames[8], frames[10])
  assert.notDeepEqual(frames[7], frames[8])
  assert.equal(
    ascii(frames[7]),
    [
      "..######............",
      ".#......#...........",
      "#........#..........",
      "#..#..#..#..........",
      "#........#..........",
      "#..####..#..........",
      "#........#..#.......",
      ".#......#...........",
      "..##.....##.........",
      "...#......###.......",
      "..##........##......",
      "..#..........##.....",
      "..#...........###...",
      "..#..#..........##..",
      "..#..#..##..####.#..",
      "...##.###.###.......",
    ].join("\n"),
    "reaction frame 8 (closed mouth)",
  )
  assert.equal(
    ascii(frames[8]),
    [
      "..######............",
      ".#......#...........",
      "#..#..#..#..........",
      "#........#..........",
      "#.######.#..........",
      "#.######.#.#........",
      "#.######.#..........",
      "#........#..#.......",
      ".#......#...........",
      "..##....#####..###..",
      "...#........####.#..",
      "..#..............#..",
      "..#............###..",
      "..#..#.......###....",
      "..#..#..##..##......",
      "...##.###.###.......",
    ].join("\n"),
    "reaction frame 9 (open mouth)",
  )
})

test("brontosaurus stage_3 drinking water reuses stage_4 drink and swaps finishing frames", () => {
  const frames = SPRITES.evolutionWater.brontosaurus.stage_3
  const stage4 = SPRITES.evolutionWater.brontosaurus.stage_4
  assert.equal(frames.length, 11)
  for (const frame of frames) {
    assert.equal(frame.length, 16)
    for (const row of frame) assert.equal(row.length, 20)
  }
  assert.equal(new Set(frames.map((frame) => JSON.stringify(frame))).size, 9)
  assert.deepEqual(frames.slice(0, 7), stage4.slice(0, 7))

  const ascii = (frame: number[][]): string =>
    frame
      .map((row) => row.map((pixel) => (pixel === 1 ? "#" : ".")).join(""))
      .join("\n")

  assert.deepEqual(frames[7], frames[9])
  assert.deepEqual(frames[8], frames[10])
  assert.notDeepEqual(frames[7], frames[8])
  assert.equal(
    ascii(frames[7]),
    [
      "....................",
      "....................",
      "....................",
      ".....######.........",
      "....#......#........",
      "...#........#.......",
      "...#..#..#..#.......",
      "...#........#.......",
      "...#..####..#.#.....",
      "...#........#.......",
      "....##.....#........",
      ".....#......###.....",
      "....#.........###...",
      "....#...........#...",
      "....#..#..#..####...",
      ".....##.##.###......",
    ].join("\n"),
    "finishing frame 1 (closed mouth)",
  )
  assert.equal(
    ascii(frames[8]),
    [
      "....................",
      "....................",
      ".....######.........",
      "....#......#........",
      "...#..#..#..#.......",
      "...#........#.#.....",
      "...#.######.#...#...",
      "...#.######.#.......",
      "...#.######.#....#..",
      "...#........#.......",
      "....#......#..###...",
      ".....#......###.#...",
      "....#...........#...",
      "....#.........##....",
      "....#..#..#..##.....",
      ".....##.##.###......",
    ].join("\n"),
    "finishing frame 2 (open mouth)",
  )
})

test("brontosaurus stage_3 studying alternates its two reference frames", () => {
  const frames = SPRITES.evolutionStudy.brontosaurus.stage_3
  assert.equal(frames.length, 2)
  for (const frame of frames) {
    assert.equal(frame.length, 16)
    for (const row of frame) assert.equal(row.length, 20)
    assert.equal(
      frame.findLastIndex((row) => row.includes(1)),
      15,
    )
  }
  assert.equal(new Set(frames.map((frame) => JSON.stringify(frame))).size, 2)

  const ascii = (frame: number[][]): string =>
    frame
      .map((row) => row.map((pixel) => (pixel === 1 ? "#" : ".")).join(""))
      .join("\n")

  assert.equal(
    ascii(frames[0]),
    [
      "...#############....",
      "..#...#######.......",
      "..#..#.......#......",
      "..#.#.........#.....",
      "....#.........#.....",
      "....#.........#.#...",
      "....#..#...#..#.....",
      "....#.........#.....",
      ".....#...#...#......",
      "......#.....#.......",
      "..###############...",
      "..#......#......#...",
      "..#......#......#...",
      "..#......#......#...",
      "..#......#......#...",
      "..#......#......#...",
    ].join("\n"),
    "study frame 1 (reference frame 1)",
  )
  assert.equal(
    ascii(frames[1]),
    [
      "...#############....",
      "..#...#######.......",
      "..#..#.......#......",
      "..#.#.........#...#.",
      "....#..#...#..#..#..",
      "....#.........#.....",
      "....#..#####..#.....",
      "....#..#####..#.....",
      ".....#.......#......",
      "......#.....#.......",
      "..###############...",
      "..#......#......#...",
      "..#......#......#...",
      "..#......#......#...",
      "..#......#......#...",
      "..#......#......#...",
    ].join("\n"),
    "study frame 2 (reference frame 2)",
  )
})

test("brontosaurus stage_3 and stage_4 sleeping share the two reference frames", () => {
  const stage3 = SPRITES.evolutionSleep.brontosaurus.stage_3
  const stage4 = SPRITES.evolutionSleep.brontosaurus.stage_4
  assert.deepEqual(stage4, stage3)
  assert.equal(stage3.length, 2)
  for (const frame of stage3) {
    assert.equal(frame.length, 16)
    for (const row of frame) assert.equal(row.length, 20)
    assert.equal(
      frame.findLastIndex((row) => row.includes(1)),
      15,
    )
  }
  assert.equal(new Set(stage3.map((frame) => JSON.stringify(frame))).size, 2)

  const ascii = (frame: number[][]): string =>
    frame
      .map((row) => row.map((pixel) => (pixel === 1 ? "#" : ".")).join(""))
      .join("\n")

  assert.equal(
    ascii(stage3[0]),
    [
      ".................###",
      "...................#",
      "..................#.",
      ".................#..",
      ".................###",
      "...............#....",
      "...#######...#......",
      "..#.......#.........",
      ".#.........#........",
      ".#.........###......",
      ".#.##...##.#..#.....",
      ".#.........#...#....",
      ".#....#....#....##..",
      ".#....#....#.....#..",
      "..#.......##.....##.",
      "...################.",
    ].join("\n"),
    "sleep frame 1 (reference frame 1)",
  )
  assert.equal(
    ascii(stage3[1]),
    [
      "....................",
      "....................",
      "....................",
      "....................",
      "..............###...",
      "................#...",
      "...#######.....#....",
      "..#.......#...#.....",
      ".#.........#..###...",
      ".#.........#........",
      ".#.........###......",
      ".#.##...##.#.##.....",
      ".#.........#..##....",
      ".#....#....#....##..",
      "..#.......##.....##.",
      "...################.",
    ].join("\n"),
    "sleep frame 2 (reference frame 2)",
  )
})

test("brontosaurus stage_3 and stage_4 sleeping light-off keeps Z, eyes and mouth in both frames", () => {
  const stage3 = SPRITES.evolutionSleepLightOff.brontosaurus.stage_3
  const stage4 = SPRITES.evolutionSleepLightOff.brontosaurus.stage_4
  assert.deepEqual(stage4, stage3)
  assert.equal(stage3.length, 2)
  assert.equal(new Set(stage3.map((frame) => JSON.stringify(frame))).size, 2)
  for (const frame of stage3) {
    assert.equal(frame.length, 16)
    for (const row of frame) assert.equal(row.length, 20)
  }

  const ascii = (f: number[][]): string =>
    f.map((row) => row.map((pixel) => (pixel === 1 ? "#" : ".")).join("")).join("\n")

  assert.equal(
    ascii(stage3[0]),
    [
      ".................###",
      "...................#",
      "..................#.",
      ".................#..",
      ".................###",
      "....................",
      "....................",
      "....................",
      "....................",
      "....................",
      "...##...##..........",
      "....................",
      "......#.............",
      "......#.............",
      "....................",
      "....................",
    ].join("\n"),
    "sleep light off frame 1",
  )
  assert.equal(
    ascii(stage3[1]),
    [
      "....................",
      "....................",
      "....................",
      "....................",
      "..............###...",
      "................#...",
      "...............#....",
      "..............#.....",
      "..............###...",
      "....................",
      "....................",
      "...##...##..........",
      "....................",
      "......#.............",
      "....................",
      "....................",
    ].join("\n"),
    "sleep light off frame 2",
  )
})

test("brontosaurus stage_3 dirty matches the two reference photos", () => {
  const frames = SPRITES.evolutionDirty.brontosaurus.stage_3
  assert.equal(frames.length, 2)
  assert.equal(new Set(frames.map((frame) => JSON.stringify(frame))).size, 2)
  for (const frame of frames) {
    assert.equal(frame.length, 16)
    for (const row of frame) assert.equal(row.length, 20)
  }

  const ascii = (frame: number[][]): string =>
    frame
      .map((row) => row.map((pixel) => (pixel === 1 ? "#" : ".")).join(""))
      .join("\n")

  assert.ok(
    sameFrame(frames[0], SPRITES.evolution.brontosaurus.stage_3[0]),
    "dirty frame 1 is the clean idle pose",
  )
  assert.equal(
    ascii(frames[1]),
    [
      "....................",
      "....................",
      "....................",
      ".....#####..........",
      "....#######.........",
      "...#########........",
      "...#########........",
      "...##.##.####.......",
      "...##########.......",
      "....##########......",
      ".....#......##......",
      "....#........####...",
      "....#...........#...",
      "....#.........##....",
      "...#..#..#..##......",
      "....##.##.###.......",
    ].join("\n"),
    "dirty frame 2 covers the face with dirt leaving eye holes",
  )
})

test("brontosaurus stage_4 dirty reuses idle poses with dirt only on frame 2", () => {
  const frames = SPRITES.evolutionDirty.brontosaurus.stage_4
  assert.equal(frames.length, 2)
  assert.equal(new Set(frames.map((frame) => JSON.stringify(frame))).size, 2)
  for (const frame of frames) {
    assert.equal(frame.length, 16)
    for (const row of frame) assert.equal(row.length, 20)
  }

  const idle = SPRITES.evolution.brontosaurus.stage_4
  assert.ok(sameFrame(frames[0], idle[0]), "dirty frame 1 is the clean idle pose")
  for (let row = 8; row < 16; row += 1) {
    assert.deepEqual(frames[1][row], idle[1][row], `body row ${row} unchanged`)
  }

  const ascii = (frame: number[][]): string =>
    frame
      .map((row) => row.map((pixel) => (pixel === 1 ? "#" : ".")).join(""))
      .join("\n")
  assert.equal(
    ascii(frames[1]),
    [
      "..####..............",
      ".######.............",
      "########............",
      "##.##.##............",
      "########............",
      "########............",
      ".#######............",
      "...#####............",
      "...#....##..........",
      "..#......###...##...",
      ".##........####.#...",
      ".#..............#...",
      ".#............##....",
      ".#.#.........##.....",
      ".#.#..##..####......",
      "..#.###.###.........",
    ].join("\n"),
    "dirty frame 2 covers the head with dirt leaving eye holes",
  )
})

test("evolution idle: symmetric sway (B=A+1, D=A-1) with no vertical movement", () => {
  for (const species of SWAY_SPECIES) {
    for (const stage of STAGES) {
      if (isBrontosaurusReferenceIdle(species, stage)) continue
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
