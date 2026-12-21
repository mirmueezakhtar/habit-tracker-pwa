// Habit Tracker: all data stays in this browser (localStorage).
(function () {
  "use strict";

  var KEY = "habit-tracker:v1";
  var DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  function isoDay(d) {
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function addDays(d, n) {
    var c = new Date(d);
    c.setDate(c.getDate() + n);
    return c;
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      var data = raw ? JSON.parse(raw) : null;
      if (data && Array.isArray(data.habits)) return data;
    } catch (e) { /* storage blocked or corrupt */ }
    return { habits: [] };
  }

  var state = load();

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }

  function newId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  // Current streak: consecutive done days ending today (or yesterday if today not done yet).
  function currentStreak(h, today) {
    var d = h.days[isoDay(today)] ? today : addDays(today, -1);
    var n = 0;
    while (h.days[isoDay(d)]) { n++; d = addDays(d, -1); }
    return n;
  }

  function bestStreak(h) {
    var keys = Object.keys(h.days).filter(function (k) { return h.days[k]; }).sort();
    var best = 0, run = 0, prev = null;
    keys.forEach(function (k) {
      var d = new Date(k + "T00:00:00");
      run = prev && isoDay(addDays(prev, 1)) === k ? run + 1 : 1;
      best = Math.max(best, run);
      prev = d;
    });
    return best;
  }

  function doneThisWeek(h, today) {
    var n = 0;
    for (var i = 0; i < 7; i++) if (h.days[isoDay(addDays(today, -i))]) n++;
    return n;
  }

  var $ = function (id) { return document.getElementById(id); };

  function render() {
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    $("today").textContent = today.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "short" });

    var head = $("week-head");
    head.innerHTML = "";
    for (var i = 6; i >= 0; i--) {
      var s = document.createElement("span");
      s.textContent = DAY_NAMES[addDays(today, -i).getDay()];
      head.appendChild(s);
    }

    var list = $("habit-list");
    list.innerHTML = "";
    state.habits.forEach(function (h) {
      var li = document.createElement("li");
      li.className = "habit";

      var info = document.createElement("div");
      info.className = "info";
      var name = document.createElement("div");
      name.className = "name";
      name.textContent = h.name;
      var meta = document.createElement("div");
      meta.className = "meta";
      var week = doneThisWeek(h, today);
      meta.textContent = "Streak " + currentStreak(h, today) + " · " + week + "/" + h.goal + " this week" +
        (week >= h.goal ? " ✓" : "");
      info.appendChild(name);
      info.appendChild(meta);

      var days = document.createElement("div");
      days.className = "days";
      for (var j = 6; j >= 0; j--) {
        var key = isoDay(addDays(today, -j));
        var b = document.createElement("button");
        b.className = "day" + (h.days[key] ? " on" : "") + (j === 0 ? " today" : "");
        b.title = key;
        b.setAttribute("aria-pressed", h.days[key] ? "true" : "false");
        b.setAttribute("aria-label", h.name + " on " + key);
        b.dataset.id = h.id;
        b.dataset.day = key;
        days.appendChild(b);
      }

      var del = document.createElement("button");
      del.className = "delete";
      del.textContent = "×";
      del.title = "Delete habit";
      del.dataset.del = h.id;

      li.appendChild(info);
      li.appendChild(days);
      li.appendChild(del);
      list.appendChild(li);
    });

    $("empty").hidden = state.habits.length > 0;
    $("week-head").hidden = state.habits.length === 0;

    var key0 = isoDay(today);
    var doneToday = state.habits.filter(function (h) { return h.days[key0]; }).length;
    var best = state.habits.reduce(function (m, h) { return Math.max(m, bestStreak(h)); }, 0);
    $("stats").innerHTML = "";
    [[doneToday + "/" + state.habits.length, "done today"],
     [state.habits.reduce(function (m, h) { return Math.max(m, currentStreak(h, today)); }, 0), "current streak"],
     [best, "best streak"]].forEach(function (s) {
      var d = document.createElement("div");
      d.className = "stat";
      var b = document.createElement("b");
      b.textContent = s[0];
      var sp = document.createElement("span");
      sp.textContent = s[1];
      d.appendChild(b);
      d.appendChild(sp);
      $("stats").appendChild(d);
    });
  }

  $("add-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var name = $("habit-name").value.trim();
    if (!name) return;
    state.habits.push({ id: newId(), name: name, goal: Number($("habit-goal").value), created: isoDay(new Date()), days: {} });
    $("habit-name").value = "";
    save();
    render();
  });

  $("habit-list").addEventListener("click", function (e) {
    var t = e.target;
    if (t.dataset.del) {
      var h = state.habits.find(function (x) { return x.id === t.dataset.del; });
      if (h && confirm("Delete \"" + h.name + "\" and its history?")) {
        state.habits = state.habits.filter(function (x) { return x.id !== h.id; });
        save();
        render();
      }
      return;
    }
    if (t.dataset.day) {
      var habit = state.habits.find(function (x) { return x.id === t.dataset.id; });
      if (!habit) return;
      if (habit.days[t.dataset.day]) delete habit.days[t.dataset.day];
      else habit.days[t.dataset.day] = true;
      save();
      render();
    }
  });

  $("export-btn").addEventListener("click", function () {
    var blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "habits-backup-" + isoDay(new Date()) + ".json";
    a.click();
    URL.revokeObjectURL(a.href);
  });

  $("import-file").addEventListener("change", function (e) {
    var file = e.target.files[0];
    if (!file) return;
    file.text().then(function (text) {
      var data = JSON.parse(text);
      if (!data || !Array.isArray(data.habits)) throw new Error("bad file");
      state = data;
      save();
      render();
      alert("Backup imported.");
    }).catch(function () { alert("That file is not a valid habit backup."); });
    e.target.value = "";
  });

  // Install prompt (Chrome / Android)
  var deferred = null;
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    deferred = e;
    $("install-btn").hidden = false;
  });
  $("install-btn").addEventListener("click", function () {
    if (!deferred) return;
    deferred.prompt();
    deferred = null;
    $("install-btn").hidden = true;
  });

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () { /* offline support unavailable */ });
    });
  }

  // Re-render after midnight or when the tab comes back.
  document.addEventListener("visibilitychange", function () { if (!document.hidden) render(); });

  render();
})();
