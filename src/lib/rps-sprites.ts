import type { RpsHand, RpsMove } from "./rps.ts"

const HAND_SIZE = 16

export const RPS_SCREEN_WIDTH = 20
export const RPS_SCREEN_HEIGHT = 16

const toPixels = (rows: readonly string[]): number[][] => {
  if (rows.length !== HAND_SIZE || rows.some((row) => row.length !== HAND_SIZE)) {
    throw new Error(`RPS hand sprite must be ${HAND_SIZE}x${HAND_SIZE}`)
  }
  return rows.map((row) => Array.from(row, (pixel) => (pixel === "#" ? 1 : 0)))
}

const HUMAN_ROCK = toPixels([
  "................",
  "................",
  "................",
  "..##............",
  ".#..##..........",
  "##....#.........",
  ".....##.........",
  "......#.........",
  ".....##.........",
  "......#.........",
  ".....##.........",
  "##....#.........",
  "..####..........",
  "................",
  "................",
  "................",
])

const HUMAN_PAPER = toPixels([
  "................",
  "................",
  "................",
  "..##............",
  ".#..####........",
  "##......#.......",
  ".....####.......",
  "........#.......",
  ".....####.......",
  "........#.......",
  ".....####.......",
  "##......#.......",
  "..######........",
  "................",
  "................",
  "................",
])

// Human scissors: reference V-finger gesture, 10x10 with the ink at top-left
// of the 16x16 frame (rows 3..12, cols 0..9).
const HUMAN_SCISSORS = toPixels([
  "................",
  "................",
  "................",
  "..##............",
  ".#..#...........",
  ".....#####......",
  ".........#......",
  ".....####.......",
  ".........#......",
  ".....#####......",
  ".....#..........",
  "##...#..........",
  ".####...........",
  "................",
  "................",
  "................",
])

const DINO_ROCK = toPixels([
  "................",
  "................",
  "................",
  ".........###....",
  "........#####...",
  "........#####...",
  "........#####...",
  "........#####...",
  "........#####...",
  "........#####...",
  "........#####...",
  "........#####...",
  ".........###....",
  "................",
  "................",
  "................",
])

const DINO_PAPER = toPixels([
  "................",
  "......##........",
  "......##........",
  ".........###....",
  "........#####...",
  ".....##.#####...",
  ".....##.#####...",
  "........#####...",
  "........#####...",
  ".....##.#####...",
  ".....##.#####...",
  "........#####...",
  ".........###....",
  "......##........",
  "......##........",
  "................",
])

const DINO_SCISSORS = toPixels([
  "................",
  "................",
  "................",
  ".........###....",
  "........#####...",
  ".....##.#####...",
  ".....##.#####...",
  "........#####...",
  "........#####...",
  ".....##.#####...",
  ".....##.#####...",
  "........#####...",
  ".........###....",
  "................",
  "................",
  "................",
])

export const RPS_HAND_SPRITES: Record<RpsHand, Record<RpsMove, number[][]>> = {
  human: {
    rock: HUMAN_ROCK,
    paper: HUMAN_PAPER,
    scissors: HUMAN_SCISSORS,
  },
  dino: {
    rock: DINO_ROCK,
    paper: DINO_PAPER,
    scissors: DINO_SCISSORS,
  },
}

const placeSprite = (
  target: number[][],
  sprite: number[][],
  offsetX: number,
  offsetY: number,
) => {
  if (
    offsetX < 0 ||
    offsetY < 0 ||
    offsetY + sprite.length > target.length ||
    offsetX + sprite[0].length > target[0].length
  ) {
    throw new Error("RPS sprite does not fit inside the screen")
  }
  for (let y = 0; y < sprite.length; y += 1) {
    for (let x = 0; x < sprite[y].length; x += 1) {
      if (sprite[y][x] === 1) {
        target[offsetY + y][offsetX + x] = 1
      }
    }
  }
}

const createScreen = (): number[][] =>
  Array.from({ length: RPS_SCREEN_HEIGHT }, () =>
    Array<number>(RPS_SCREEN_WIDTH).fill(0),
  )

const cropToInk = (sprite: number[][]): number[][] => {
  let minX = sprite[0].length
  let minY = sprite.length
  let maxX = -1
  let maxY = -1

  for (let y = 0; y < sprite.length; y += 1) {
    for (let x = 0; x < sprite[y].length; x += 1) {
      if (sprite[y][x] === 1) {
        minX = Math.min(minX, x)
        minY = Math.min(minY, y)
        maxX = Math.max(maxX, x)
        maxY = Math.max(maxY, y)
      }
    }
  }

  if (maxX < minX || maxY < minY) return sprite

  return sprite.slice(minY, maxY + 1).map((row) => row.slice(minX, maxX + 1))
}

const composeBoard = (humanMove: RpsMove, dinoMove: RpsMove): number[][] => {
  const board = createScreen()
  const human = cropToInk(RPS_HAND_SPRITES.human[humanMove])
  const dino = cropToInk(RPS_HAND_SPRITES.dino[dinoMove])

  if (human[0].length + dino[0].length > RPS_SCREEN_WIDTH) {
    throw new Error("RPS hands do not fit side by side inside the screen")
  }

  const humanY = Math.floor((RPS_SCREEN_HEIGHT - human.length) / 2)
  const dinoY = Math.floor((RPS_SCREEN_HEIGHT - dino.length) / 2)
  placeSprite(board, human, 0, humanY)
  placeSprite(board, dino, RPS_SCREEN_WIDTH - dino[0].length, dinoY)
  return board
}

const buildBoardSprites = (): Record<RpsMove, Record<RpsMove, number[][]>> => {
  const result = {} as Record<RpsMove, Record<RpsMove, number[][]>>
  for (const humanMove of Object.keys(RPS_HAND_SPRITES.human) as RpsMove[]) {
    result[humanMove] = {} as Record<RpsMove, number[][]>
    for (const dinoMove of Object.keys(RPS_HAND_SPRITES.dino) as RpsMove[]) {
      result[humanMove][dinoMove] = composeBoard(humanMove, dinoMove)
    }
  }
  return result
}

export const RPS_BOARD_SPRITES = buildBoardSprites()

export const centerRpsSprite = (sprite: number[][]): number[][] => {
  const frame = createScreen()
  const offsetX = Math.floor((RPS_SCREEN_WIDTH - sprite[0].length) / 2)
  const offsetY = Math.floor((RPS_SCREEN_HEIGHT - sprite.length) / 2)
  placeSprite(frame, sprite, offsetX, offsetY)
  return frame
}
