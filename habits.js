// Dates, streaks and checks. No page code here, so it can be tested with `node --test`.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.Habits = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  function isoDay(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function parseDay(s) {
    var p = s.split("-").map(Number);
    return new Date(p[0], p[1] - 1, p[2]);
  }
  // days are "2026-12-22" everywhere, so summer time and time zones can not shift them
  function addDays(s, n) {
    var d = parseDay(s);
    d.setDate(d.getDate() + n);
    return isoDay(d);
  }
  function monday(s) {
    return addDays(s, -((parseDay(s).getDay() + 6) % 7));
  }

  function countWeek(h, start) {
    var n = 0;
    for (var i = 0; i < 7; i++) if (h.days[addDays(start, i)]) n++;
    return n;
  }

  function firstDay(h) {
    return Object.keys(h.days).sort()[0] || null;
  }

  /*
   * Streaks: {now, best, unit}
   * An "every day" habit counts days in a row. A habit with a goal like 3 days a week
   * counts weeks in a row that reached the goal, or a rest day would end the streak.
   * The current day or week only counts once it is done, but it does not break anything before.
   */
  function streaks(h, today) {
    var weekly = h.goal < 7;
    var step = weekly ? 7 : 1;
    var ok = weekly ? function (d) { return countWeek(h, d) >= h.goal; } : function (d) { return !!h.days[d]; };
    var last = weekly ? monday(today) : today;
    var first = firstDay(h);
    var now = 0, best = 0, run = 0;
    if (first) {
      if (weekly) first = monday(first);
      for (var d = first; d <= last; d = addDays(d, step)) {
        run = ok(d) ? run + 1 : d === last ? run : 0;
        best = Math.max(best, run);
      }
      now = run;
    }
    return { now: now, best: best, unit: weekly ? "week" : "day" };
  }

  // Share of days (or of the weekly goal) that was done in the last n days, from the first tick on. null without data.
  function rate(h, today, n) {
    var first = firstDay(h);
    if (!first || first > today) return null;
    var from = addDays(today, 1 - n);
    if (first > from) from = first;
    var total = 0, done = 0;
    for (var d = from; d <= today; d = addDays(d, 1)) { total++; if (h.days[d]) done++; }
    return Math.min(100, Math.round((100 * done) / Math.max(1, (total * h.goal) / 7)));
  }

  // Columns of a heatmap, one per week from Monday to Sunday: [[{day, on, future}]]
  function heatmap(h, today, weeks) {
    var start = addDays(monday(today), -7 * (weeks - 1));
    var out = [];
    for (var w = 0; w < weeks; w++) {
      var col = [];
      for (var i = 0; i < 7; i++) {
        var day = addDays(start, w * 7 + i);
        col.push({ day: day, on: !!h.days[day], future: day > today });
      }
      out.push(col);
    }
    return out;
  }

  var DAY = /^\d{4}-\d{2}-\d{2}$/;
  // Makes a clean state out of a file or old data. Throws when it is something else.
  function clean(data) {
    if (!data || !Array.isArray(data.habits)) throw new Error("This is not a habit backup");
    var ids = {};
    return {
      habits: data.habits.map(function (h, i) {
        if (!h || typeof h.name !== "string" || !h.name.trim()) throw new Error("Habit " + (i + 1) + " has no name");
        var id = String(h.id || "h" + i);
        if (ids[id]) id += "-" + i;
        ids[id] = true;
        var days = {};
        Object.keys(h.days || {}).forEach(function (k) {
          if (DAY.test(k) && isoDay(parseDay(k)) === k && h.days[k]) days[k] = true;
        });
        var goal = Math.round(Number(h.goal));
        return { id: id, name: h.name.trim().slice(0, 40), goal: goal >= 1 && goal <= 7 ? goal : 7, created: String(h.created || ""), days: days };
      }),
    };
  }

  function toCsv(state) {
    var all = {};
    state.habits.forEach(function (h) { Object.keys(h.days).forEach(function (d) { all[d] = true; }); });
    var cell = function (s) {
      if (/^[=+@-]/.test(s)) s = "'" + s;   // must not run as a formula in Excel
      return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    var rows = [["date"].concat(state.habits.map(function (h) { return cell(h.name); }))];
    Object.keys(all).sort().forEach(function (d) {
      rows.push([d].concat(state.habits.map(function (h) { return h.days[d] ? "1" : "0"; })));
    });
    return rows.map(function (r) { return r.join(","); }).join("\n") + "\n";
  }

  return { isoDay: isoDay, parseDay: parseDay, addDays: addDays, monday: monday, countWeek: countWeek, streaks: streaks, rate: rate, heatmap: heatmap, clean: clean, toCsv: toCsv };
});
