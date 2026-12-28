import assert from "node:assert/strict"
import test from "node:test"

import {
  AC_SCREEN_HEIGHT,
  AC_SCREEN_WIDTH,
  composeAirConditionerScreen,
} from "./ac-sprites.ts"

const assertScreen = (frame: number[][]) => {
  assert.equal(frame.length, AC_SCREEN_HEIGHT)
  for (const row of frame) {
    assert.equal(row.length, AC_SCREEN_WIDTH)
    for (const pixel of row) assert.ok(pixel === 0 || pixel === 1)
  }
}

test("air conditioner screen: 20x16 on/off frames with swapped highlight", () => {
  const onSelected = composeAirConditionerScreen(true)
  const offSelected = composeAirConditionerScreen(false)
  assertScreen(onSelected)
  assertScreen(offSelected)
  assert.notDeepEqual(onSelected, offSelected)

  // Top and bottom strip borders stay dark; the 20th column is empty.
  for (const frame of [onSelected, offSelected]) {
    for (const y of [0, 7]) {
      for (let x = 0; x <= 18; x++) assert.equal(frame[y][x], 1)
      assert.equal(frame[y][19], 0)
    }
  }

  // On selected: inverted "On" block on the left, plain "OFF" on the right.
  assert.equal(onSelected[1][0], 1)
  assert.equal(onSelected[1][8], 1)
  assert.equal(onSelected[2][10], 1)
  assert.equal(onSelected[1][18], 0)
  // Off selected: the interior highlight swaps sides.
  assert.equal(offSelected[1][0], 0)
  assert.equal(offSelected[1][9], 1)
  assert.equal(offSelected[1][18], 1)
  assert.equal(offSelected[2][10], 0)
})

test("air conditioner screen: icon moves under the selected option", () => {
  const onSelected = composeAirConditionerScreen(true)
  const offSelected = composeAirConditionerScreen(false)

  // Left/On selected: icon is centered under columns 0-8 (starts at col 1).
  assert.equal(onSelected[9][4], 1)
  for (let x = 3; x <= 5; x++) assert.equal(onSelected[10][x], 1)
  for (let x = 2; x <= 6; x++) assert.equal(onSelected[11][x], 1)
  for (let x = 1; x <= 7; x++) assert.equal(onSelected[12][x], 1)
  for (const y of [13, 14]) {
    for (let x = 3; x <= 5; x++) assert.equal(onSelected[y][x], 1)
  }
  assert.equal(onSelected[9][13], 0)
  assert.equal(onSelected[12][10], 0)

  // Right/OFF selected: icon is centered under columns 9-18 (starts at col 10).
  assert.equal(offSelected[8][13], 0)
  assert.equal(offSelected[9][13], 1)
  for (let x = 12; x <= 14; x++) assert.equal(offSelected[10][x], 1)
  for (let x = 11; x <= 15; x++) assert.equal(offSelected[11][x], 1)
  for (let x = 10; x <= 16; x++) assert.equal(offSelected[12][x], 1)
  for (const y of [13, 14]) {
    for (let x = 12; x <= 14; x++) assert.equal(offSelected[y][x], 1)
    assert.equal(offSelected[y][11], 0)
    assert.equal(offSelected[y][15], 0)
  }
  assert.equal(offSelected[12][4], 0)
})
