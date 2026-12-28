/**
 * Air conditioner selector screen (1-bit LCD, 20x16).
 *
 * Pixel-matched to the reference device screen: a 19-column top strip with an
 * inverted "On" option on the left and a plain "OFF" option on the right,
 * plus the fan/snowflake icon below. When OFF is selected the highlight swaps
 * sides by inverting the strip interior, keeping the fan icon in place.
 */

export const AC_SCREEN_WIDTH = 20
export const AC_SCREEN_HEIGHT = 16

const toPixels = (rows: readonly string[]): number[][] => {
  const width = rows[0]?.length ?? 0
  if (rows.some((row) => row.length !== width)) {
    throw new Error("Air conditioner sprite rows must all have the same width")
  }
  return rows.map((row) => Array.from(row, (pixel) => (pixel === "#" ? 1 : 0)))
}

// 19x8 selector strip with "On" highlighted (inverted) and "OFF" plain.
const SELECTOR_ROWS = [
  "###################",
  "#########..........",
  "#...#...#.###.##.##",
  "#.#.#.#.#.#.#.#..#.",
  "#.#.#.#.#.#.#.##.##",
  "#...#.#.#.###.#..#.",
  "#########..........",
  "###################",
] as const

const FAN = toPixels(["...#...", "..###..", ".#####.", "#######", "..###..", "..###.."])

// The icon sits centered under the selected option: 7 wide, so the left
// option (cols 0-8) starts at col 1 and the right option (cols 9-18) at col 10.
const FAN_ON_X = 1
const FAN_OFF_X = 10
const FAN_Y = 9

const blankScreen = (): number[][] =>
  Array.from({ length: AC_SCREEN_HEIGHT }, () => Array<number>(AC_SCREEN_WIDTH).fill(0))

const place = (board: number[][], sprite: number[][], x: number, y: number) => {
  for (let row = 0; row < sprite.length; row++) {
    for (let col = 0; col < sprite[row].length; col++) {
      if (sprite[row][col] === 1) board[y + row][x + col] = 1
    }
  }
}

/** Renders the AC menu; `onSelected` highlights the "On" option. */
export const composeAirConditionerScreen = (onSelected: boolean): number[][] => {
  const board = blankScreen()
  SELECTOR_ROWS.forEach((row, y) => {
    const pixels = Array.from(row, (pixel) => (pixel === "#" ? 1 : 0))
    // The outer frame rows stay dark; the interior highlight swaps sides.
    const invert = !onSelected && y > 0 && y < SELECTOR_ROWS.length - 1
    pixels.forEach((pixel, x) => {
      board[y][x] = invert ? 1 - pixel : pixel
    })
  })
  place(board, FAN, onSelected ? FAN_ON_X : FAN_OFF_X, FAN_Y)
  return board
}
