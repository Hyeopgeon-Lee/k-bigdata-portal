import test from "node:test";import assert from "node:assert/strict";import {kstDate,kstWeekStart,nextRating,percent,csvCell} from "../js/lunch-logic.mjs";
test("Korean midnight and year boundary",()=>{assert.equal(kstDate(new Date("2026-12-13T15:01:00Z")),"2026-12-14");assert.equal(kstWeekStart(new Date("2027-01-01T00:00:00Z")),"2026-12-28")});
test("ratings and cancellation",()=>{assert.equal(nextRating(1,1),0);assert.equal(nextRating(-1,1),1);assert.equal(percent(0,0),null);assert.equal(percent(8,2),80)});
test("CSV spreadsheet injection",()=>{assert.equal(csvCell("=1+1"),'"\'=1+1"');assert.equal(csvCell('a"b'),'"a""b"')});
