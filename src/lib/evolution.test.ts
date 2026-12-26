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

test("emptyDietHistory starts at zero", () => {
  assert.deepEqual(emptyDietHistory(), {
    meat: 0,
    veggie: 0,
    fruit: 0,
    pasta: 0,
    neutral: 0,
  })
})

test("getDaysAlive counts calendar days", () => {
  assert.equal(getDaysAlive(null), 0)
  assert.equal(getDaysAlive(new Date()), 0)
  assert.equal(getDaysAlive(daysAgo(5)), 5)
})

test("getStageForAge respects the schedule boundaries", () => {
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
    assert.equal(getStageForAge(day), stage, `day ${day}`)
  }
})

test("isMaxAge only triggers on day 31", () => {
  assert.equal(isMaxAge(MAX_LIFESPAN_DAYS), false)
  assert.equal(isMaxAge(MAX_LIFESPAN_DAYS + 1), true)
})

test("isBranchStage only for stage_1..4", () => {
  assert.equal(isBranchStage("stage_1"), true)
  assert.equal(isBranchStage("stage_4"), true)
  assert.equal(isBranchStage("baby_2"), false)
  assert.equal(isBranchStage("egg"), false)
})

test("getSpeciesFromDiet resolves each branch", () => {
  assert.equal(getSpeciesFromDiet(dietHistoryOf({ meat: 3 }), "meat"), "trex")
  assert.equal(
    getSpeciesFromDiet(dietHistoryOf({ veggie: 3 }), "veggie"),
    "brontosaurus",
  )
  assert.equal(getSpeciesFromDiet(dietHistoryOf({ fruit: 2 }), "fruit"), "brontosaurus")
  assert.equal(getSpeciesFromDiet(dietHistoryOf({ pasta: 3 }), "pasta"), "triceratops")
})

test("getSpeciesFromDiet combines veggie+fruit for Brontosaurus", () => {
  const history = dietHistoryOf({ meat: 2, veggie: 2, fruit: 2 })
  assert.equal(getSpeciesFromDiet(history, "meat"), "brontosaurus")
})

test("getSpeciesFromDiet falls back to Triceratops with no relevant food", () => {
  assert.equal(getSpeciesFromDiet(emptyDietHistory(), null), "triceratops")
})

test("getSpeciesFromDiet tie is won by the first feed", () => {
  const history = dietHistoryOf({ meat: 2, pasta: 2 })
  assert.equal(getSpeciesFromDiet(history, "meat"), "trex")
  assert.equal(getSpeciesFromDiet(history, "pasta"), "triceratops")
})

test("getSpeciesFromDiet tie without a first feed in the tie -> Triceratops", () => {
  const history = dietHistoryOf({ meat: 2, pasta: 2 })
  assert.equal(getSpeciesFromDiet(history, "veggie"), "triceratops")
})

test("getSpeciesFromDiet ignores neutral food for the branch", () => {
  const history = dietHistoryOf({ pasta: 1, neutral: 9 })
  assert.equal(getSpeciesFromDiet(history, "pasta"), "triceratops")
})

test("FOOD_CATEGORY maps the confirmed foods", () => {
  assert.equal(FOOD_CATEGORY.hamburger, "meat")
  assert.equal(FOOD_CATEGORY.chickenLeg, "meat")
  assert.equal(FOOD_CATEGORY.carrot, "veggie")
  assert.equal(FOOD_CATEGORY.apple, "fruit")
  assert.equal(FOOD_CATEGORY.noodle, "pasta")
  assert.equal(FOOD_CATEGORY.iceCream, "neutral")
  assert.equal(FOOD_CATEGORY.water, "neutral")
})

test("getCareOutcome uses combined stats and threshold", () => {
  assert.equal(
    getCareOutcome({ discipline: "A+", happiness: 100, health: 100 }),
    "angel",
  )
  assert.equal(getCareOutcome({ discipline: "E", happiness: 0, health: 0 }), "demon")
  assert.equal(CARE_SCORE_THRESHOLD, 150)
})

test("AFTERLIFE_DAYS is 2", () => {
  assert.equal(AFTERLIFE_DAYS, 2)
})
