import test from "node:test";
import assert from "node:assert/strict";
import { getStudentCategory, isValidNiatId, isValidHallNumber } from "../lib/student-profile.ts";
test("NIAT cohort detected when prefix is entered",()=>{
  assert.equal(getStudentCategory("N25"),"Senior");
  assert.equal(getStudentCategory("n26H01A1234"),"Junior");
  assert.equal(getStudentCategory("N24"),null);
});
test("NIAT ID requires more than just a prefix",()=>{
  assert.equal(isValidNiatId("N25"),false);
  assert.equal(isValidNiatId("N25H01A1234"),true);
  assert.equal(isValidNiatId("N26H01A5678"),true);
});
test("Hall number is independent and required",()=>{
  assert.equal(isValidHallNumber(""),false);
  assert.equal(isValidHallNumber("  "),false);
  assert.equal(isValidHallNumber("B-12"),true);
});
