import assert from "node:assert/strict"
import test from "node:test"

import {
  AFTERLIFE_DAYS,
  CARE_SCORE_THRESHOLD,
  dietHistoryOf,
  emptyDietHistory,
  FOOD_CATEGORY,
  getCareOutcome,
  getDaysAlive,
  getSpeciesFromDiet,
  getStageForAge,
  isBranchStage,
  isMaxAge,
  MAX_LIFESPAN_DAYS,
} from "./evolution.ts"

const daysAgo = (days: number) => {
  const date = new Date()
  date.setHours(12, 0, 0, 0)
  date.setDate(date.getDate() - days)
  return date
}

test("emptyDietHistory arranca en cero", () => {
  assert.deepEqual(emptyDietHistory(), {
    meat: 0,
    veggie: 0,
    fruit: 0,
    pasta: 0,
    neutral: 0,
  })
})

test("getDaysAlive cuenta días de calendario", () => {
  assert.equal(getDaysAlive(null), 0)
  assert.equal(getDaysAlive(new Date()), 0)
  assert.equal(getDaysAlive(daysAgo(5)), 5)
})

test("getStageForAge respeta los límites del cronograma", () => {
  const cases: [number, string][] = [
    [0, "egg"],
    [1, "baby_1"],
    [7, "baby_1"],
    [8, "baby_2"],
    [14, "baby_2"],
    [15, "stage_1"],
    [18, "stage_1"],
    [19, "stage_2"],
    [22, "stage_2"],
    [23, "stage_3"],
    [26, "stage_3"],
    [27, "stage_4"],
    [30, "stage_4"],
    [31, "stage_4"],
  ]
  for (const [day, stage] of cases) {
    assert.equal(getStageForAge(day), stage, `día ${day}`)
  }
})

test("isMaxAge dispara recién en el día 31", () => {
  assert.equal(isMaxAge(MAX_LIFESPAN_DAYS), false)
  assert.equal(isMaxAge(MAX_LIFESPAN_DAYS + 1), true)
})

test("isBranchStage solo en stage_1..4", () => {
  assert.equal(isBranchStage("stage_1"), true)
  assert.equal(isBranchStage("stage_4"), true)
  assert.equal(isBranchStage("baby_2"), false)
  assert.equal(isBranchStage("egg"), false)
})

test("getSpeciesFromDiet resuelve cada ruta", () => {
  assert.equal(getSpeciesFromDiet(dietHistoryOf({ meat: 3 }), "meat"), "trex")
  assert.equal(
    getSpeciesFromDiet(dietHistoryOf({ veggie: 3 }), "veggie"),
    "brontosaurus",
  )
  assert.equal(getSpeciesFromDiet(dietHistoryOf({ fruit: 2 }), "fruit"), "brontosaurus")
  assert.equal(getSpeciesFromDiet(dietHistoryOf({ pasta: 3 }), "pasta"), "triceratops")
})

test("getSpeciesFromDiet combina veggie+fruit para Brontosaurus", () => {
  const history = dietHistoryOf({ meat: 2, veggie: 2, fruit: 2 })
  assert.equal(getSpeciesFromDiet(history, "meat"), "brontosaurus")
})

test("getSpeciesFromDiet sin comida relevante cae en Triceratops", () => {
  assert.equal(getSpeciesFromDiet(emptyDietHistory(), null), "triceratops")
})

test("getSpeciesFromDiet empate lo gana el primer feed", () => {
  const history = dietHistoryOf({ meat: 2, pasta: 2 })
  assert.equal(getSpeciesFromDiet(history, "meat"), "trex")
  assert.equal(getSpeciesFromDiet(history, "pasta"), "triceratops")
})

test("getSpeciesFromDiet empate sin primer feed en el empate -> Triceratops", () => {
  const history = dietHistoryOf({ meat: 2, pasta: 2 })
  assert.equal(getSpeciesFromDiet(history, "veggie"), "triceratops")
})

test("getSpeciesFromDiet ignora neutrales para la ruta", () => {
  const history = dietHistoryOf({ pasta: 1, neutral: 9 })
  assert.equal(getSpeciesFromDiet(history, "pasta"), "triceratops")
})

test("FOOD_CATEGORY mapea las comidas confirmadas", () => {
  assert.equal(FOOD_CATEGORY.hamburger, "meat")
  assert.equal(FOOD_CATEGORY.chickenLeg, "meat")
  assert.equal(FOOD_CATEGORY.carrot, "veggie")
  assert.equal(FOOD_CATEGORY.apple, "fruit")
  assert.equal(FOOD_CATEGORY.noodle, "pasta")
  assert.equal(FOOD_CATEGORY.iceCream, "neutral")
  assert.equal(FOOD_CATEGORY.water, "neutral")
})

test("getCareOutcome usa stats combinadas y umbral", () => {
  assert.equal(
    getCareOutcome({ discipline: "A+", happiness: 100, health: 100 }),
    "angel",
  )
  assert.equal(getCareOutcome({ discipline: "E", happiness: 0, health: 0 }), "demon")
  assert.equal(CARE_SCORE_THRESHOLD, 150)
})

test("AFTERLIFE_DAYS es 2", () => {
  assert.equal(AFTERLIFE_DAYS, 2)
})
