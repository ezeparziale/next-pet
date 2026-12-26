import assert from "node:assert/strict"
import test from "node:test"

import {
  centerRpsSprite,
  RPS_BOARD_SPRITES,
  RPS_HAND_SPRITES,
  RPS_SCREEN_HEIGHT,
  RPS_SCREEN_WIDTH,
} from "./rps-sprites.ts"
import {
  getRandomRpsMove,
  getRpsOutcome,
  RPS_HANDS_MS,
  RPS_MOVE_EMOJI,
  RPS_MOVE_LABEL,
  RPS_MOVES,
  RPS_OUTCOME_LABEL,
  RPS_OUTCOME_STATE,
  RPS_STAT_EFFECTS,
  type RpsMove,
} from "./rps.ts"

test("getRpsOutcome cubre las 9 combinaciones con lógica de piedra-papel-tijera", () => {
  const expected: Record<RpsMove, Record<RpsMove, "win" | "tie" | "lose">> = {
    rock: { rock: "tie", paper: "lose", scissors: "win" },
    paper: { rock: "win", paper: "tie", scissors: "lose" },
    scissors: { rock: "lose", paper: "win", scissors: "tie" },
  }

  for (const dinoMove of RPS_MOVES) {
    for (const humanMove of RPS_MOVES) {
      assert.equal(
        getRpsOutcome(dinoMove, humanMove),
        expected[dinoMove][humanMove],
        `dino=${dinoMove} human=${humanMove}`,
      )
    }
  }
})

test("getRandomRpsMove mapea el rango [0,1) a las tres jugadas", () => {
  assert.equal(
    getRandomRpsMove(() => 0),
    "rock",
  )
  assert.equal(
    getRandomRpsMove(() => 0.33),
    "rock",
  )
  assert.equal(
    getRandomRpsMove(() => 0.5),
    "paper",
  )
  assert.equal(
    getRandomRpsMove(() => 0.67),
    "scissors",
  )
  assert.equal(
    getRandomRpsMove(() => 0.999),
    "scissors",
  )
  assert.equal(
    getRandomRpsMove(() => 1),
    "scissors",
  )
  assert.equal(
    getRandomRpsMove(() => -1),
    "rock",
  )
})

test("efectos de stats: ganar sube felicidad; empate/pérdida la bajan", () => {
  assert.ok(RPS_STAT_EFFECTS.win.happiness > 0)
  assert.ok(RPS_STAT_EFFECTS.tie.happiness < 0)
  assert.ok(RPS_STAT_EFFECTS.lose.happiness < 0)
  assert.ok(RPS_STAT_EFFECTS.win.experience > 0)

  for (const outcome of ["win", "tie", "lose"] as const) {
    assert.ok(RPS_STAT_EFFECTS[outcome].energy <= 0)
    assert.ok(RPS_STAT_EFFECTS[outcome].experience > 0)
  }
})

test("reacción del dino: feliz si gana, enojado si empata o pierde", () => {
  assert.equal(RPS_OUTCOME_STATE.win, "playing")
  assert.equal(RPS_OUTCOME_STATE.tie, "angry")
  assert.equal(RPS_OUTCOME_STATE.lose, "angry")
})

test("jugadas y resultados tienen etiquetas y emojis", () => {
  for (const move of RPS_MOVES) {
    assert.ok(RPS_MOVE_LABEL[move].length > 0)
    assert.ok(RPS_MOVE_EMOJI[move].length > 0)
  }
  for (const outcome of ["win", "tie", "lose"] as const) {
    assert.ok(RPS_OUTCOME_LABEL[outcome].length > 0)
  }
})

test("sprites de manos: 6 variantes 16x16 no vacías y únicas", () => {
  const serialized = new Set<string>()

  for (const hand of ["human", "dino"] as const) {
    for (const move of RPS_MOVES) {
      const pixels = RPS_HAND_SPRITES[hand][move]
      assert.equal(pixels.length, 16, `${hand}.${move} alto`)
      for (const row of pixels) {
        assert.equal(row.length, 16, `${hand}.${move} ancho`)
      }
      assert.ok(pixels.flat().includes(1), `${hand}.${move} vacío`)
      serialized.add(JSON.stringify(pixels))
    }
  }

  assert.equal(serialized.size, 6)
})

test("composición humana + dino: 9 pantallas fijas 20x16 únicas", () => {
  const serialized = new Set<string>()

  for (const humanMove of RPS_MOVES) {
    for (const dinoMove of RPS_MOVES) {
      const board = RPS_BOARD_SPRITES[humanMove][dinoMove]
      assert.equal(board.length, RPS_SCREEN_HEIGHT)
      for (const row of board) {
        assert.equal(row.length, RPS_SCREEN_WIDTH)
      }
      assert.ok(
        board.some((row) =>
          row.slice(0, RPS_SCREEN_WIDTH / 2).some((pixel) => pixel === 1),
        ),
        `falta mano humana en ${humanMove}/${dinoMove}`,
      )
      assert.ok(
        board.some((row) =>
          row.slice(RPS_SCREEN_WIDTH / 2).some((pixel) => pixel === 1),
        ),
        `falta pata del dino en ${humanMove}/${dinoMove}`,
      )
      serialized.add(JSON.stringify(board))
    }
  }

  assert.equal(serialized.size, 9)
})

test("centerRpsSprite encaja las manos y la reacción en la pantalla fija 20x16", () => {
  assert.equal(RPS_HANDS_MS, 3000)

  for (const move of RPS_MOVES) {
    const centered = centerRpsSprite(RPS_HAND_SPRITES.human[move])
    assert.equal(centered.length, RPS_SCREEN_HEIGHT)
    for (const row of centered) {
      assert.equal(row.length, RPS_SCREEN_WIDTH)
    }
    assert.ok(centered.flat().includes(1))
  }
})
