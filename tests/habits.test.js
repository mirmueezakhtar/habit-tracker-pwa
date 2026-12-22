const assert = require("node:assert/strict");
const { test } = require("node:test");
const H = require("../habits.js");

const TODAY = "2026-12-22"; // a Tuesday
const habit = (goal, ...days) => ({ goal, days: Object.fromEntries(days.map((d) => [d, true])) });
const row = (from, n) => Array.from({ length: n }, (_, i) => H.addDays(from, i));

test("days", () => {
  assert.equal(H.addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(H.addDays("2026-03-29", -1), "2026-03-28");
  assert.equal(H.monday(TODAY), "2026-12-21");
  assert.equal(H.monday("2026-12-27"), "2026-12-21");
});

test("daily streak: today is allowed to be open", () => {
  assert.deepEqual(H.streaks(habit(7, ...row("2026-12-19", 3)), TODAY), { now: 3, best: 3, unit: "day" });
  assert.equal(H.streaks(habit(7, ...row("2026-12-19", 4)), TODAY).now, 4);
  assert.deepEqual(H.streaks(habit(7, ...row("2026-12-01", 10), "2026-12-20"), TODAY), { now: 0, best: 10, unit: "day" });
  assert.deepEqual(H.streaks(habit(7), TODAY), { now: 0, best: 0, unit: "day" });
});

test("weekly streak: rest days do not end it", () => {
  const h = habit(3, "2026-12-07", "2026-12-09", "2026-12-11", "2026-12-14", "2026-12-16", "2026-12-20", "2026-12-21");
  assert.deepEqual(H.streaks(h, TODAY), { now: 2, best: 2, unit: "week" });
  delete h.days["2026-12-16"];
  assert.deepEqual(H.streaks(h, TODAY), { now: 0, best: 1, unit: "week" });
});

test("rate of the last 30 days", () => {
  assert.equal(H.rate(habit(7), TODAY, 30), null);
  assert.equal(H.rate(habit(7, "2026-12-21"), TODAY, 30), 50);
  assert.equal(H.rate(habit(7, ...row("2026-11-01", 52)), TODAY, 30), 100);
  assert.equal(H.rate(habit(3, "2026-12-16", "2026-12-18", "2026-12-20"), TODAY, 30), 100);
});

test("heatmap", () => {
  const m = H.heatmap(habit(7, TODAY), TODAY, 10);
  assert.equal(m.length, 10);
  assert.deepEqual(m[9][1], { day: TODAY, on: true, future: false });
  assert.equal(m[9][2].future, true);
  assert.equal(m[0][0].day, "2026-10-19");
});

test("a backup is checked", () => {
  const ok = H.clean({ habits: [{ id: "a", name: " Read ", goal: "3", days: { "2026-12-01": true, "2026-02-31": true, x: true, "2026-12-02": false } }, { id: "a", name: "Run" }] });
  assert.deepEqual(ok.habits[0], { id: "a", name: "Read", goal: 3, created: "", days: { "2026-12-01": true } });
  assert.deepEqual([ok.habits[1].goal, ok.habits[1].id], [7, "a-1"]);
  for (const bad of [null, {}, { habits: 5 }, { habits: [null] }, { habits: [{ name: "" }] }]) assert.throws(() => H.clean(bad));
});

test("csv", () => {
  assert.equal(H.toCsv({ habits: [{ name: "=a, b", ...habit(7, "2026-12-02") }, { name: "c", ...habit(7, "2026-12-01") }] }), "date,\"'=a, b\",c\n2026-12-01,0,1\n2026-12-02,1,0\n");
});
