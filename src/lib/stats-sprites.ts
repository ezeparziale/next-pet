/**
 * Stat sprites for the stats screens (1-bit LCD, 20x16 screen).
 * Shapes are pixel-matched to the reference device screens:
 * - Hunger: 8x6 full rice plate (dome + bowl) and 8x3 empty bowl.
 * - Thirst: 7x7 glass, empty outline and full fill.
 * - Mood: 15x15 round face; the last frame ("happy") adds sparkles on the full screen.
 * - Study: 12x9 card with graduation cap; the face changes with the grade
 *   tier (happy for A, neutral for B/C, sad for D, anguished for E/F) and the
 *   grade letter changes.
 * - Weight/age: 26kg readout + 10x8 face icon + age digit.
 * - Temperature: thermometer with mercury level plus "25°C" readout.
 */

export const STATS_SCREEN_WIDTH = 20
export const STATS_SCREEN_HEIGHT = 16
export const STATS_UNITS = 4

export type StatFill = "empty" | "full"
export type MoodTier = "grumpy" | "sad" | "content" | "happy"
export type StudyLetter = "A" | "B" | "C" | "D" | "E" | "F"
export type StudySign = "+" | "-" | ""

export const STUDY_GRADES = [
  "A+",
  "A",
  "B+",
  "B",
  "C+",
  "C",
  "D+",
  "D",
  "E+",
  "E",
  "F",
] as const
export type StudyGrade = (typeof STUDY_GRADES)[number]
export type StudyFace = "happy" | "neutral" | "sad" | "anguished"

const toPixels = (rows: readonly string[]): number[][] => {
  const width = rows[0]?.length ?? 0
  if (rows.some((row) => row.length !== width)) {
    throw new Error("Stat sprite rows must all have the same width")
  }
  return rows.map((row) => Array.from(row, (pixel) => (pixel === "#" ? 1 : 0)))
}

const blankScreen = (): number[][] =>
  Array.from({ length: STATS_SCREEN_HEIGHT }, () =>
    Array<number>(STATS_SCREEN_WIDTH).fill(0),
  )

const placeSprite = (board: number[][], sprite: number[][], x: number, y: number) => {
  for (let row = 0; row < sprite.length; row++) {
    for (let col = 0; col < sprite[row].length; col++) {
      if (sprite[row][col] !== 1) continue
      const tx = x + col
      const ty = y + row
      if (tx < 0 || tx >= STATS_SCREEN_WIDTH || ty < 0 || ty >= STATS_SCREEN_HEIGHT) {
        throw new Error("Stat sprite does not fit inside the screen")
      }
      board[ty][tx] = 1
    }
  }
}

// Hunger: 8x6 full plate (dome outline + solid bowl) and 8x3 empty bowl.
const RICE_EMPTY = toPixels(["########", ".######.", "..####.."])

const RICE_FULL = toPixels([
  "...##...",
  "..#..#..",
  ".#....#.",
  "########",
  ".######.",
  "..####..",
])

// Thirst: 7x7 glass, empty outline and full fill.
const GLASS_EMPTY = toPixels([
  "#.....#",
  "#.....#",
  "#.....#",
  "#.....#",
  "#.....#",
  "##...##",
  ".#####.",
])

const GLASS_FULL = toPixels([
  "#.....#",
  "#######",
  "#######",
  "#######",
  "#######",
  "#######",
  ".#####.",
])

// Mood: 15x15 face. The outline and eyes are shared; only the expression changes.
const FACE_BASE = [
  "...#########...",
  "..##.......##..",
  ".##.........##.",
  ".#...........#.",
  "#.............#",
  "#.............#",
  "#.............#",
  "#.............#",
  "#.............#",
  "#.............#",
  "#.............#",
  ".#...........#.",
  "..#.........#..",
  "...##.....##...",
  "....#######....",
] as const

type Pixel = readonly [number, number]

const EYES: readonly Pixel[] = [
  [5, 5],
  [9, 5],
]

const face = (pixels: readonly Pixel[], withBaseEyes = true): number[][] => {
  const rows = FACE_BASE.map((row) => row.split(""))
  if (withBaseEyes) {
    for (const [x, y] of EYES) rows[y][x] = "#"
  }
  for (const [x, y] of pixels) rows[y][x] = "#"
  return rows.map((row) => row.map((pixel) => (pixel === "#" ? 1 : 0)))
}

const horizontal = (from: number, to: number, y: number): Pixel[] =>
  Array.from({ length: to - from + 1 }, (_, index) => [from + index, y] as const)

const FACE_GRUMPY = face([
  // Angled brows plus a wide, deep frown.
  [4, 2],
  [5, 3],
  [10, 2],
  [9, 3],
  ...horizontal(6, 8, 7),
  [4, 8],
  [5, 8],
  [9, 8],
  [10, 8],
  [2, 9],
  [3, 9],
  [11, 9],
  [12, 9],
])

const FACE_SAD = face(
  [
    // Two-wide bar eyes and a deep, three-row frown.
    [4, 5],
    [5, 5],
    [9, 5],
    [10, 5],
    ...horizontal(3, 11, 7),
    ...horizontal(2, 12, 8),
    ...horizontal(2, 12, 9),
  ],
  false,
)

const FACE_CONTENT = face(
  [
    // Single dot eyes one row lower plus a straight mouth across the face.
    [5, 6],
    [9, 6],
    ...horizontal(2, 12, 8),
  ],
  false,
)

// Happy (last mood frame): closed smiling eyes (^ ^) and a big open grin.
const FACE_HAPPY = face(
  [
    // Left and right "^" eyes.
    [5, 3],
    [4, 4],
    [6, 4],
    [9, 3],
    [8, 4],
    [10, 4],
    // Open grin: raised corners, wide body and rounded bottom.
    [2, 5],
    [12, 5],
    ...horizontal(2, 12, 6),
    ...horizontal(2, 12, 7),
    ...horizontal(2, 12, 8),
    ...horizontal(3, 11, 9),
    ...horizontal(3, 11, 10),
    ...horizontal(5, 9, 11),
  ],
  false,
)

// Sparkles around the happy face on the full 20x16 screen (face at x=3, y=1).
const HAPPY_SPARKLES: readonly Pixel[] = [
  // Top-left plus and tail dot.
  [2, 0],
  [1, 1],
  [2, 1],
  [3, 1],
  [2, 2],
  [1, 3],
  // Top-right plus and tail dot.
  [18, 0],
  [17, 1],
  [18, 1],
  [19, 1],
  [18, 2],
  [19, 4],
  // Bottom-left small sparkles.
  [1, 12],
  [1, 14],
  [3, 15],
  // Bottom-right small sparkles.
  [19, 13],
  [17, 14],
  [18, 15],
]

// Study: 12x9 card (10-wide face + graduation cap board and tassel).
// The outline is shared; the reference photos show three expressions:
// - A+ (super happy): eyes one row higher and a wide two-row open grin.
// - C+ (neutral): single-pixel eyes and a straight four-pixel mouth.
// - D+ (sad): two-pixel bar eyes and the same straight four-pixel mouth.
// - E+ (anguished): two-pixel bar eyes one row higher plus an upside-down U mouth.
const STUDY_CARD_HAPPY = toPixels([
  "###########.",
  "..######...#",
  ".#......#..#",
  "#..#..#..#.#",
  "#........#..",
  "#.######.#..",
  "#..####..#..",
  ".#......#...",
  "..######....",
])

const STUDY_CARD_NEUTRAL = toPixels([
  "###########.",
  "..######...#",
  ".#......#..#",
  "#........#.#",
  "#..#..#..#..",
  "#........#..",
  "#..####..#..",
  ".#......#...",
  "..######....",
])

const STUDY_CARD_SAD = toPixels([
  "###########.",
  "..######...#",
  ".#......#..#",
  "#........#.#",
  "#.##..##.#..",
  "#........#..",
  "#..####..#..",
  ".#......#...",
  "..######....",
])

const STUDY_CARD_ANGUISHED = toPixels([
  "###########.",
  "..######...#",
  ".#......#..#",
  "#.##..##.#.#",
  "#........#..",
  "#..####..#..",
  "#..#..#..#..",
  ".#......#...",
  "..######....",
])

export const STUDY_FACES: Record<StudyFace, number[][]> = {
  happy: STUDY_CARD_HAPPY,
  neutral: STUDY_CARD_NEUTRAL,
  sad: STUDY_CARD_SAD,
  anguished: STUDY_CARD_ANGUISHED,
}

export const STUDY_FACE_BY_GRADE: Record<StudyGrade, StudyFace> = {
  "A+": "happy",
  A: "happy",
  "B+": "neutral",
  B: "neutral",
  "C+": "neutral",
  C: "neutral",
  "D+": "sad",
  D: "sad",
  "E+": "anguished",
  E: "anguished",
  F: "anguished",
}

export const studyFaceFor = (grade: StudyGrade): StudyFace => STUDY_FACE_BY_GRADE[grade]

// Study grade glyphs: 3x5 letters, 3x3 signs, grades 7x5 when a sign is present.
const LETTER_A = toPixels(["###", "#.#", "###", "#.#", "#.#"])

const LETTER_B = toPixels(["##.", "#.#", "##.", "#.#", "##."])

// The reference C has inner right corners on rows 1 and 3.
const LETTER_C = toPixels(["###", "#.#", "#..", "#.#", "###"])

const LETTER_D = toPixels(["##.", "#.#", "#.#", "#.#", "##."])

const LETTER_E = toPixels(["###", "#..", "##.", "#..", "###"])

const LETTER_F = toPixels(["###", "#..", "##.", "#..", "#.."])

const PLUS_SIGN = toPixels([".#.", "###", ".#."])

const MINUS_SIGN = toPixels(["...", "###", "..."])

const letterSprites: Record<StudyLetter, number[][]> = {
  A: LETTER_A,
  B: LETTER_B,
  C: LETTER_C,
  D: LETTER_D,
  E: LETTER_E,
  F: LETTER_F,
}

const signSprites: Record<Exclude<StudySign, "">, number[][]> = {
  "+": PLUS_SIGN,
  "-": MINUS_SIGN,
}

const composeGrade = (grade: StudyGrade): number[][] => {
  const letter = grade[0] as StudyLetter
  const sign = (grade[1] ?? "") as StudySign
  const glyph = letterSprites[letter]
  if (!sign) return glyph.map((row) => [...row])
  const signSprite = signSprites[sign]
  const rows = glyph.map((row) => [...row, 0, 0, 0, 0])
  for (let row = 0; row < signSprite.length; row++) {
    for (let col = 0; col < signSprite[row].length; col++) {
      if (signSprite[row][col] === 1) rows[row + 1][col + 4] = 1
    }
  }
  return rows
}

export const STUDY_GRADE_SPRITES = Object.fromEntries(
  STUDY_GRADES.map((grade) => [grade, composeGrade(grade)]),
) as Record<StudyGrade, number[][]>

// Shared 3x5 LCD digits.
const DIGIT_SPRITES: Record<number, number[][]> = {
  0: toPixels(["###", "#.#", "#.#", "#.#", "###"]),
  1: toPixels([".#.", "##.", ".#.", ".#.", "###"]),
  2: toPixels(["###", "..#", "###", "#..", "###"]),
  3: toPixels(["###", "..#", "###", "..#", "###"]),
  4: toPixels(["#.#", "#.#", "###", "..#", "..#"]),
  5: toPixels(["###", "#..", "###", "..#", "###"]),
  6: toPixels(["###", "#..", "###", "#.#", "###"]),
  7: toPixels(["###", "..#", "..#", "..#", "..#"]),
  8: toPixels(["###", "#.#", "###", "#.#", "###"]),
  9: toPixels(["###", "#.#", "###", "..#", "###"]),
}

const assertFinite = (value: number, label: string) => {
  if (!Number.isFinite(value)) throw new Error(`${label} must be a finite number`)
}

const clampRounded = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, Math.round(value)))

const numberDigits = (value: number): number[] =>
  String(value)
    .split("")
    .map((digit) => Number(digit))

// Temperature: 20x16 screen with thermometer on the left and numeric "25°C" on the right.
const TEMP_C = toPixels(["###", "#..", "#..", "#..", "###"])
const TEMP_MIN = 18
const TEMP_MAX = 35
const TEMP_FILL_ROWS = 8

const THERMO_OUTLINE: readonly Pixel[] = [
  // Tick marks to the left of the tube.
  [1, 0],
  [1, 2],
  [1, 4],
  [1, 6],
  [1, 8],
  // Tube: 3 cols wide, rows 0..9, hollow interior at col 4.
  [3, 0],
  [4, 0],
  [5, 0],
  ...[1, 2, 3, 4, 5, 6, 7, 8].flatMap(
    (y) =>
      [
        [3, y],
        [5, y],
      ] as Pixel[],
  ),
  [3, 9],
  [4, 9],
  [5, 9],
  // 7x7 bulb (rows 9..15, cols 1..7).
  [2, 10],
  [6, 10],
  [1, 11],
  [7, 11],
  [1, 12],
  [7, 12],
  [1, 13],
  [7, 13],
  [2, 14],
  [6, 14],
  [3, 15],
  [4, 15],
  [5, 15],
  // Plus marker inside the bulb (3x3 centered at col 4, row 12).
  [4, 11],
  [3, 12],
  [4, 12],
  [5, 12],
  [4, 13],
]

/** Thermometer fill level + numeric readout (reference: 25°C). */
export const composeTemperatureScreen = (temperatureC: number): number[][] => {
  assertFinite(temperatureC, "Temperature")
  const board = blankScreen()
  for (const [x, y] of THERMO_OUTLINE) board[y][x] = 1

  const clampedTemp = Math.max(TEMP_MIN, Math.min(TEMP_MAX, temperatureC))
  const fillRows =
    1 +
    Math.round(
      ((clampedTemp - TEMP_MIN) / (TEMP_MAX - TEMP_MIN)) * (TEMP_FILL_ROWS - 1),
    )
  for (let index = 0; index < fillRows; index++) {
    board[8 - index][4] = 1
  }

  const display = clampRounded(temperatureC, 0, 99)
  const digits = numberDigits(display)
  if (digits.length === 2) placeSprite(board, DIGIT_SPRITES[digits[0]], 9, 2)
  placeSprite(board, DIGIT_SPRITES[digits[digits.length - 1]], 13, 2)
  board[0][16] = 1
  placeSprite(board, TEMP_C, 17, 2)
  return board
}

// Weight & age: "26kg" readout, 10x8 face icon and age digits.
const WEIGHT_K = toPixels(["#..", "#.#", "##.", "#.#", "#.#"])
const WEIGHT_G = toPixels(["###", "#.#", "###", "..#", "###"])

const WEIGHT_AGE_FACE = toPixels([
  "..######..",
  ".#......#.",
  "#........#",
  "#..#..#..#",
  "#........#",
  "#..####..#",
  ".#......#.",
  "..######..",
])

/** Weight (kg, 0..99) on top + face icon and age (days, 0..99) below. */
export const composeWeightAgeScreen = (
  weightKg: number,
  ageDays: number,
): number[][] => {
  assertFinite(weightKg, "Weight")
  assertFinite(ageDays, "Age")
  const board = blankScreen()

  const weight = clampRounded(weightKg, 0, 99)
  const weightDigits = numberDigits(weight)
  if (weightDigits.length === 2)
    placeSprite(board, DIGIT_SPRITES[weightDigits[0]], 5, 1)
  placeSprite(board, DIGIT_SPRITES[weightDigits[weightDigits.length - 1]], 9, 1)
  placeSprite(board, WEIGHT_K, 13, 1)
  placeSprite(board, WEIGHT_G, 17, 3)

  placeSprite(board, WEIGHT_AGE_FACE, 1, 7)

  const age = clampRounded(ageDays, 0, 99)
  const ageDigits = numberDigits(age)
  if (ageDigits.length === 2) placeSprite(board, DIGIT_SPRITES[ageDigits[0]], 13, 10)
  placeSprite(board, DIGIT_SPRITES[ageDigits[ageDigits.length - 1]], 17, 10)

  return board
}

export const STATS_SPRITES: {
  hunger: Record<StatFill, number[][]>
  thirst: Record<StatFill, number[][]>
  mood: Record<MoodTier, number[][]>
  study: { card: number[][]; faces: Record<StudyFace, number[][]> }
  weightAge: { face: number[][] }
} = {
  hunger: {
    empty: RICE_EMPTY,
    full: RICE_FULL,
  },
  thirst: {
    empty: GLASS_EMPTY,
    full: GLASS_FULL,
  },
  mood: {
    grumpy: FACE_GRUMPY,
    sad: FACE_SAD,
    content: FACE_CONTENT,
    happy: FACE_HAPPY,
  },
  study: {
    card: STUDY_CARD_NEUTRAL,
    faces: STUDY_FACES,
  },
  weightAge: {
    face: WEIGHT_AGE_FACE,
  },
}

const assertFilled = (filled: number) => {
  if (!Number.isInteger(filled) || filled < 0 || filled > STATS_UNITS) {
    throw new Error(`Filled units must be an integer between 0 and ${STATS_UNITS}`)
  }
}

const HUNGER_BOXES = [
  { x: 1, y: 1 },
  { x: 11, y: 1 },
  { x: 1, y: 9 },
  { x: 11, y: 9 },
] as const

const THIRST_BOXES = [
  { x: 1, y: 0 },
  { x: 11, y: 0 },
  { x: 1, y: 8 },
  { x: 11, y: 8 },
] as const

/** 2x2 plates on the 20x16 screen; one filled plate per 25%. */
export const composeHungerScreen = (filled: number): number[][] => {
  assertFilled(filled)
  const board = blankScreen()
  HUNGER_BOXES.forEach(({ x, y }, index) => {
    if (index < filled) {
      placeSprite(board, RICE_FULL, x, y)
    } else {
      placeSprite(board, RICE_EMPTY, x, y + 3)
    }
  })
  return board
}

/** 2x2 glasses on the 20x16 screen; one full glass per 25%. */
export const composeThirstScreen = (filled: number): number[][] => {
  assertFilled(filled)
  const board = blankScreen()
  THIRST_BOXES.forEach(({ x, y }, index) => {
    placeSprite(board, index < filled ? GLASS_FULL : GLASS_EMPTY, x, y)
  })
  return board
}

/** 15x15 face centered on the 20x16 screen; happy adds sparkles around it. */
export const composeMoodScreen = (mood: MoodTier): number[][] => {
  const board = blankScreen()
  if (mood === "happy") {
    placeSprite(board, STATS_SPRITES.mood.happy, 3, 1)
    for (const [x, y] of HAPPY_SPARKLES) board[y][x] = 1
    return board
  }
  placeSprite(board, STATS_SPRITES.mood[mood], 2, 0)
  return board
}

/** Grade-dependent face on the left and grade glyph on the bottom right. */
export const composeStudyScreen = (grade: StudyGrade): number[][] => {
  const board = blankScreen()
  placeSprite(board, STUDY_FACES[studyFaceFor(grade)], 0, 0)
  placeSprite(board, STUDY_GRADE_SPRITES[grade], 12, 9)
  return board
}
