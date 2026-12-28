import assert from "node:assert/strict"
import test from "node:test"

import {
  composeHungerScreen,
  composeMoodScreen,
  composeStudyScreen,
  composeTemperatureScreen,
  composeThirstScreen,
  composeWeightAgeScreen,
  STATS_SCREEN_HEIGHT,
  STATS_SCREEN_WIDTH,
  STATS_SPRITES,
  STUDY_GRADE_SPRITES,
  STUDY_GRADES,
  studyFaceFor,
} from "./stats-sprites.ts"

const pixelCount = (frame: number[][]): number =>
  frame.flat().filter((pixel) => pixel === 1).length

const assertBitmap = (frame: number[][], cols: number, rows: number) => {
  assert.equal(frame.length, rows)
  for (const row of frame) {
    assert.equal(row.length, cols)
    for (const pixel of row) {
      assert.ok(pixel === 0 || pixel === 1)
    }
  }
}

test("stat sprites: reference-matched single sprite sizes and 1-bit pixels", () => {
  assertBitmap(STATS_SPRITES.hunger.empty, 8, 3)
  assertBitmap(STATS_SPRITES.hunger.full, 8, 6)
  assertBitmap(STATS_SPRITES.thirst.empty, 7, 7)
  assertBitmap(STATS_SPRITES.thirst.full, 7, 7)
  for (const frame of Object.values(STATS_SPRITES.mood)) assertBitmap(frame, 15, 15)
  assertBitmap(STATS_SPRITES.study.card, 12, 9)
  assertBitmap(STATS_SPRITES.weightAge.face, 10, 8)
})

test("rice plates and glasses are horizontally centered in their frames", () => {
  const sprites = [
    STATS_SPRITES.hunger.empty,
    STATS_SPRITES.hunger.full,
    STATS_SPRITES.thirst.empty,
    STATS_SPRITES.thirst.full,
  ]
  for (const frame of sprites) {
    for (const row of frame) {
      assert.deepEqual(row, [...row].reverse())
    }
  }
})

test("hunger plates: full plate adds the dome above the shared bowl", () => {
  const { empty, full } = STATS_SPRITES.hunger
  // Rows 3..5 of the full plate are the 3-row empty bowl.
  assert.deepEqual(full.slice(3), empty)
  // The dome outline above the bowl adds pixels.
  assert.ok(pixelCount(full) > pixelCount(empty))
  assert.notDeepEqual(full, empty)
})

test("thirst glasses: full glass fills the body of the empty outline", () => {
  const { empty, full } = STATS_SPRITES.thirst
  assert.ok(pixelCount(full) > pixelCount(empty))
  assert.notDeepEqual(full, empty)
  // Top rim row and bottom row are shared by both states.
  assert.deepEqual(full[0], empty[0])
  assert.deepEqual(full[6], empty[6])
})

test("mood faces: 4 distinct expressions on the same 15x15 head", () => {
  const moods = Object.values(STATS_SPRITES.mood)
  assert.equal(moods.length, 4)
  assert.equal(new Set(moods.map((frame) => JSON.stringify(frame))).size, 4)

  // The outline rows (top 2 and bottom 3) are identical across expressions.
  const outline = moods.map((frame) =>
    JSON.stringify([...frame.slice(0, 2), ...frame.slice(12)]),
  )
  assert.equal(new Set(outline).size, 1)
  // Symmetric 9-cell top edge.
  assert.deepEqual(
    STATS_SPRITES.mood.content[0],
    [0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0],
  )

  // Grumpy keeps the dot eyes at (5,5) and (9,5).
  assert.equal(STATS_SPRITES.mood.grumpy[5][5], 1)
  assert.equal(STATS_SPRITES.mood.grumpy[5][9], 1)

  // Sad uses two-wide bar eyes at row 5 and a deep three-row frown.
  for (const x of [4, 5, 9, 10]) assert.equal(STATS_SPRITES.mood.sad[5][x], 1)
  for (const x of [3, 4, 5, 6, 7, 8, 9, 10, 11]) {
    assert.equal(STATS_SPRITES.mood.sad[7][x], 1)
  }
  for (const x of [2, 12]) {
    assert.equal(STATS_SPRITES.mood.sad[8][x], 1)
    assert.equal(STATS_SPRITES.mood.sad[9][x], 1)
  }

  // Content uses single dot eyes one row lower plus a straight mouth.
  assert.equal(STATS_SPRITES.mood.content[6][5], 1)
  assert.equal(STATS_SPRITES.mood.content[6][9], 1)
  assert.equal(STATS_SPRITES.mood.content[5][5], 0)
  for (let x = 2; x <= 12; x++) {
    assert.equal(STATS_SPRITES.mood.content[8][x], 1)
  }

  // Happy (last frame) has closed "^ ^" eyes and a big filled open grin.
  const happy = STATS_SPRITES.mood.happy
  for (const [x, y] of [
    [5, 3],
    [4, 4],
    [6, 4],
    [9, 3],
    [8, 4],
    [10, 4],
  ]) {
    assert.equal(happy[y][x], 1)
  }
  for (let x = 2; x <= 12; x++) {
    for (let y = 6; y <= 8; y++) assert.equal(happy[y][x], 1)
  }
  assert.equal(happy[5][2], 1)
  assert.equal(happy[5][12], 1)
  assert.deepEqual(happy[11].slice(5, 10), [1, 1, 1, 1, 1])
})

test("study: every grade has its own glyph bitmap", () => {
  const card = STATS_SPRITES.study.card
  assert.ok(pixelCount(card) > 0)
  // Cap board (top row) spans cols 0..10 and the tassel hangs at col 11.
  for (let x = 0; x <= 10; x++) assert.equal(card[0][x], 1)
  assert.equal(card[0][11], 0)
  for (let y = 1; y <= 3; y++) assert.equal(card[y][11], 1)

  const serialized = STUDY_GRADES.map((grade) =>
    JSON.stringify(STUDY_GRADE_SPRITES[grade]),
  )
  assert.equal(new Set(serialized).size, STUDY_GRADES.length)
  assertBitmap(STUDY_GRADE_SPRITES["C"], 3, 5)
  assertBitmap(STUDY_GRADE_SPRITES["C+"], 7, 5)
  // Reference C glyph.
  assert.deepEqual(STUDY_GRADE_SPRITES["C"], [
    [1, 1, 1],
    [1, 0, 1],
    [1, 0, 0],
    [1, 0, 1],
    [1, 1, 1],
  ])
})

test("study: face expression follows the grade tier", () => {
  const { happy, neutral, sad, anguished } = STATS_SPRITES.study.faces
  const faces = [happy, neutral, sad, anguished]
  assert.equal(new Set(faces.map((frame) => JSON.stringify(frame))).size, 4)
  for (const frame of faces) {
    assertBitmap(frame, 12, 9)
    for (let x = 0; x <= 10; x++) assert.equal(frame[0][x], 1)
    for (let y = 1; y <= 3; y++) assert.equal(frame[y][11], 1)
    // Shared outline: row 2 corners, row 7 sides and bottom row 8.
    assert.deepEqual(frame[2], neutral[2])
    assert.deepEqual(frame[7], neutral[7])
    assert.deepEqual(frame[8], neutral[8])
  }

  // A+ (happy): eyes one row higher and a wide two-row open grin.
  for (const x of [3, 6]) assert.equal(happy[3][x], 1)
  for (const x of [3, 6]) assert.equal(happy[4][x], 0)
  for (let x = 2; x <= 7; x++) assert.equal(happy[5][x], 1)
  for (let x = 3; x <= 6; x++) assert.equal(happy[6][x], 1)

  // C+ (neutral): single-pixel eyes on row 4 and a straight mouth.
  for (const x of [3, 6]) assert.equal(neutral[4][x], 1)
  for (const x of [3, 6]) assert.equal(neutral[3][x], 0)
  for (let x = 2; x <= 7; x++) assert.equal(neutral[5][x], 0)
  for (let x = 3; x <= 6; x++) assert.equal(neutral[6][x], 1)

  // D+ (sad): two-wide bar eyes on row 4 and the same straight mouth.
  for (const x of [2, 3, 6, 7]) assert.equal(sad[4][x], 1)
  assert.deepEqual(sad[5], neutral[5])
  for (let x = 3; x <= 6; x++) assert.equal(sad[6][x], 1)

  // E+ (anguished): two-wide bar eyes one row higher plus an upside-down U mouth.
  for (const x of [2, 3, 6, 7]) assert.equal(anguished[3][x], 1)
  for (let x = 1; x <= 8; x++) assert.equal(anguished[4][x], 0)
  for (let x = 3; x <= 6; x++) assert.equal(anguished[5][x], 1)
  for (const x of [3, 6]) assert.equal(anguished[6][x], 1)
  for (const x of [4, 5]) assert.equal(anguished[6][x], 0)

  for (const grade of ["A+", "A"] as const) {
    assert.equal(studyFaceFor(grade), "happy")
  }
  for (const grade of ["B+", "B", "C+", "C"] as const) {
    assert.equal(studyFaceFor(grade), "neutral")
  }
  for (const grade of ["D+", "D"] as const) {
    assert.equal(studyFaceFor(grade), "sad")
  }
  for (const grade of ["E+", "E", "F"] as const) {
    assert.equal(studyFaceFor(grade), "anguished")
  }

  // Composed screens place the matching face left and the grade bottom-right.
  const cases = [
    ["A+", happy],
    ["C+", neutral],
    ["D+", sad],
    ["E+", anguished],
  ] as const
  for (const [grade, face] of cases) {
    const screen = composeStudyScreen(grade)
    assertBitmap(screen, STATS_SCREEN_WIDTH, STATS_SCREEN_HEIGHT)
    for (let y = 0; y < 9; y++) {
      assert.deepEqual(screen[y].slice(0, 12), face[y])
    }
    assert.deepEqual(screen[9].slice(12, 19), STUDY_GRADE_SPRITES[grade][0])
  }
})

test("temperature screen: thermometer on the left and °C readout on the right", () => {
  const screen = composeTemperatureScreen(25)
  assertBitmap(screen, STATS_SCREEN_WIDTH, STATS_SCREEN_HEIGHT)

  // Tick marks at col 1, rows 0/2/4/6/8.
  for (const y of [0, 2, 4, 6, 8]) assert.equal(screen[y][1], 1)
  // Bulb with the plus marker inside.
  assert.equal(screen[12][4], 1)
  assert.equal(screen[12][3], 1)
  assert.equal(screen[12][5], 1)
  // Right readout: degree dot at (16,0), C at cols 17..19 rows 2..6.
  assert.equal(screen[0][16], 1)
  assert.deepEqual(screen[2].slice(17, 20), [1, 1, 1])
  assert.deepEqual(screen[6].slice(17, 20), [1, 1, 1])
  // "2" at cols 9..11, "5" at cols 13..15, rows 2..6.
  assert.deepEqual(screen[2].slice(9, 12), [1, 1, 1])
  assert.deepEqual(screen[2].slice(13, 16), [1, 1, 1])
  assert.deepEqual(screen[4].slice(9, 12), [1, 1, 1])
  assert.deepEqual(screen[4].slice(13, 16), [1, 1, 1])
  assert.deepEqual(screen[5].slice(9, 12), [1, 0, 0])
  assert.deepEqual(screen[5].slice(13, 16), [0, 0, 1])

  const fillCount = (temp: number) => {
    const frame = composeTemperatureScreen(temp)
    let count = 0
    for (let y = 1; y <= 8; y++) count += frame[y][4]
    return count
  }
  assert.equal(fillCount(18), 1)
  assert.equal(fillCount(25), 4)
  assert.equal(fillCount(35), 8)
  for (let temp = 19; temp <= 35; temp++) {
    assert.ok(fillCount(temp) >= fillCount(temp - 1))
  }
  assert.equal(
    new Set(
      [18, 22, 25, 30, 35].map((temp) =>
        JSON.stringify(composeTemperatureScreen(temp)),
      ),
    ).size,
    5,
  )
  assert.throws(() => composeTemperatureScreen(Number.NaN))
})

test("weight & age screen: 26kg readout, 10x8 face icon and age digit", () => {
  const screen = composeWeightAgeScreen(26, 3)
  assertBitmap(screen, STATS_SCREEN_WIDTH, STATS_SCREEN_HEIGHT)

  // Face icon at (1,7): top bar cols 3..8, eyes at cols 4/7 row 10, mouth cols 4..7 row 12.
  for (let x = 3; x <= 8; x++) assert.equal(screen[7][x], 1)
  assert.equal(screen[10][4], 1)
  assert.equal(screen[10][7], 1)
  for (let x = 4; x <= 7; x++) assert.equal(screen[12][x], 1)

  // Weight glyphs: "26k" rows 1..5, lower-case "g" rows 3..7.
  assert.deepEqual(screen[1].slice(5, 8), [1, 1, 1])
  assert.deepEqual(screen[1].slice(9, 12), [1, 1, 1])
  assert.deepEqual(screen[1].slice(13, 16), [1, 0, 0])
  assert.deepEqual(screen[7].slice(17, 20), [1, 1, 1])
  // Age "3" at cols 17..19 rows 10..14.
  assert.deepEqual(screen[10].slice(17, 20), [1, 1, 1])
  assert.deepEqual(screen[14].slice(17, 20), [1, 1, 1])

  // Single-digit weight is right-aligned before "kg".
  const single = composeWeightAgeScreen(5, 12)
  assert.deepEqual(single[1].slice(5, 8), [0, 0, 0])
  assert.deepEqual(single[1].slice(9, 12), [1, 1, 1])
  // Two-digit age: tens at cols 13..15, ones at 17..19, rows 10..14.
  assert.deepEqual(single[10].slice(13, 16), [0, 1, 0])
  assert.deepEqual(single[10].slice(17, 20), [1, 1, 1])

  assert.deepEqual(composeWeightAgeScreen(150, 150), composeWeightAgeScreen(99, 99))
  assert.deepEqual(composeWeightAgeScreen(-4, -1), composeWeightAgeScreen(0, 0))
  assert.throws(() => composeWeightAgeScreen(Number.NaN, 3))
  assert.throws(() => composeWeightAgeScreen(3, Number.POSITIVE_INFINITY))
})

test("composed stat screens are 20x16 and follow the unit thresholds", () => {
  const boards = [
    composeHungerScreen(0),
    composeHungerScreen(2),
    composeHungerScreen(4),
    composeThirstScreen(0),
    composeThirstScreen(2),
    composeThirstScreen(4),
    composeMoodScreen("content"),
    composeMoodScreen("happy"),
    composeTemperatureScreen(25),
    composeWeightAgeScreen(26, 3),
    ...STUDY_GRADES.map((grade) => composeStudyScreen(grade)),
  ]
  for (const board of boards) {
    assertBitmap(board, STATS_SCREEN_WIDTH, STATS_SCREEN_HEIGHT)
  }

  const hungerCounts = [0, 1, 2, 3, 4].map((filled) =>
    pixelCount(composeHungerScreen(filled)),
  )
  for (let index = 1; index < hungerCounts.length; index++) {
    assert.ok(hungerCounts[index] > hungerCounts[index - 1])
  }
  // At 50%: top row full (two plates), bottom row empty (two bowls).
  const hungerHalf = composeHungerScreen(2)
  assert.deepEqual(hungerHalf.slice(9, 12), composeHungerScreen(0).slice(9, 12))

  const thirstCounts = [0, 1, 2, 3, 4].map((filled) =>
    pixelCount(composeThirstScreen(filled)),
  )
  for (let index = 1; index < thirstCounts.length; index++) {
    assert.ok(thirstCounts[index] > thirstCounts[index - 1])
  }

  // Every mood screen keeps the same face pixels outside the expression area.
  const moodScreens = (["grumpy", "sad", "content", "happy"] as const).map(
    composeMoodScreen,
  )
  assert.equal(new Set(moodScreens.map((board) => JSON.stringify(board))).size, 4)
  // Happy is the only mood screen with sparkles in the corners.
  const happyScreen = composeMoodScreen("happy")
  for (const [x, y] of [
    [2, 0],
    [18, 0],
    [1, 1],
    [19, 1],
    [1, 12],
    [18, 15],
  ]) {
    assert.equal(happyScreen[y][x], 1)
  }
  assert.equal(composeMoodScreen("content")[0][2], 0)

  assert.throws(() => composeHungerScreen(-1))
  assert.throws(() => composeHungerScreen(5))
  assert.throws(() => composeThirstScreen(1.5))
})
