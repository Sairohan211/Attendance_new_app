import test from "node:test";
import assert from "node:assert/strict";
import { getStudentCategory, isValidNiatId, isValidHallNumber } from "../lib/student-profile.ts";
test("NIAT cohort detected when prefix is entered",()=>{
  assert.equal(getStudentCategory("N25"),"Senior");
  assert.equal(getStudentCategory("n26H01A1234"),"Junior");
  assert.equal(getStudentCategory("N24"),null);
});
test("NIAT ID must use the exact supported format",()=>{
  assert.equal(isValidNiatId("N25"),false);
  assert.equal(isValidNiatId("N25H01A1234"),true);
  assert.equal(isValidNiatId("N26H01A5678"),true);
  assert.equal(isValidNiatId("N25H01A0000"),true);
  assert.equal(isValidNiatId(" n26h01a0042 "),true);
  for (const invalid of ["N24H01A1234","N27H01A1234","N25H02A1234","N26H01B1234","N25H01A123","N25H01A12345","N25H01AX123","N25H01A12 4","N25A1234","N25H01A１２３４","N2501A1234"]) assert.equal(isValidNiatId(invalid),false,invalid);
});
test("Hall number is independent and required",()=>{
  assert.equal(isValidHallNumber(""),false);
  assert.equal(isValidHallNumber("  "),false);
  assert.equal(isValidHallNumber("B-12"),true);
});
