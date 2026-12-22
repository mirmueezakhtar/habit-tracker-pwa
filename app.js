// Habit Tracker: all data stays in this browser (localStorage).
(function () {
  "use strict";

  var KEY = "habit-tracker:v1";
  var H = Habits;
  var openId = null;      // habit with the open details

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) return H.clean(JSON.parse(raw));
    } catch (e) { /* storage blocked or damaged */ }
    return { habits: [] };
  }

  var state = load();

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      $("message").textContent = "";
    } catch (e) {
      $("message").textContent = "Your browser does not let this page save. Changes are lost when you close it.";
    }
  }

  function newId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function find(id) { return state.habits.find(function (h) { return h.id === id; }); }
  function plural(n, unit) { return n + " " + unit + (n === 1 ? "" : "s"); }
  function dayName(day, style) { return H.parseDay(day).toLocaleDateString(undefined, { weekday: style }); }
  function longDay(day) { return H.parseDay(day).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" }); }

  function details(h, today) {
    var box = el("div", "details");
    var s = H.streaks(h, today), rate = H.rate(h, today, 30);
    box.appendChild(el("p", "meta", "Best streak " + plural(s.best, s.unit) + ", " + plural(Object.keys(h.days).length, "day") + " in total" +
      (rate === null ? "" : ", " + rate + "% of the goal in the last 30 days")));
    var map = el("div", "map");
    H.heatmap(h, today, 26).forEach(function (week) {
      var col = el("div");
      week.forEach(function (c) {
        var b = el("button", "cell" + (c.on ? " on" : ""));
        b.dataset.id = h.id;
        b.dataset.day = c.day;
        b.title = longDay(c.day);
        b.setAttribute("aria-label", longDay(c.day));
        b.setAttribute("aria-pressed", c.on);
        b.tabIndex = -1;    // 180 stops with the Tab key would be too many, the week above can be reached
        if (c.future) b.disabled = true;
        col.appendChild(b);
      });
      map.appendChild(col);
    });
    box.appendChild(map);
    box.appendChild(el("p", "meta", "The last 26 weeks. Tap a day to correct it."));

    var form = el("form", "edit");
    var name = el("input");
    name.value = h.name;
    name.maxLength = 40;
    name.required = true;
    name.setAttribute("aria-label", "Name");
    var goal = $("habit-goal").cloneNode(true);
    goal.removeAttribute("id");
    goal.value = h.goal;
    form.appendChild(name);
    form.appendChild(goal);
    form.appendChild(el("button", "", "Save"));
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!name.value.trim()) return;
      h.name = name.value.trim();
      h.goal = Number(goal.value);
      openId = null;
      change();
    });
    box.appendChild(form);

    var row = el("div", "row");
    [["Move up", -1], ["Move down", 1]].forEach(function (m) {
      var i = state.habits.indexOf(h), to = i + m[1];
      var b = el("button", "link", m[0]);
      b.disabled = to < 0 || to >= state.habits.length;
      b.addEventListener("click", function () {
        state.habits.splice(i, 1);
        state.habits.splice(to, 0, h);
        change();
      });
      row.appendChild(b);
    });
    var del = el("button", "link delete", "Delete");
    del.addEventListener("click", function () {
      if (!confirm("Delete \"" + h.name + "\" and its history?")) return;
      state.habits = state.habits.filter(function (x) { return x !== h; });
      change();
    });
    row.appendChild(del);
    box.appendChild(row);
    return box;
  }

  function render() {
    var today = H.isoDay(new Date());
    $("today").textContent = new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "short" });

    var head = $("week-head");
    head.replaceChildren();
    for (var i = 6; i >= 0; i--) head.appendChild(el("span", "", dayName(H.addDays(today, -i), "short").slice(0, 3)));

    var list = $("habit-list");
    list.replaceChildren();
    var top = 0;
    state.habits.forEach(function (h) {
      var li = el("li", "habit");
      var info = el("button", "info");
      info.dataset.open = h.id;
      info.setAttribute("aria-expanded", openId === h.id);
      var week = H.countWeek(h, H.monday(today)), s = H.streaks(h, today);
      if (s.unit === "day") top = Math.max(top, s.now);
      info.appendChild(el("span", "name", h.name));
      info.appendChild(el("span", "meta", "Streak " + plural(s.now, s.unit) + " · " + week + "/" + h.goal + " this week" + (week >= h.goal ? " ✓" : "")));

      var days = el("div", "days");
      for (var j = 6; j >= 0; j--) {
        var key = H.addDays(today, -j);
        var b = el("button", "day" + (h.days[key] ? " on" : "") + (j === 0 ? " today" : ""));
        b.title = longDay(key);
        b.setAttribute("aria-pressed", h.days[key] ? "true" : "false");
        b.setAttribute("aria-label", h.name + ", " + longDay(key));
        b.dataset.id = h.id;
        b.dataset.day = key;
        days.appendChild(b);
      }
      li.appendChild(info);
      li.appendChild(days);
      if (openId === h.id) li.appendChild(details(h, today));
      list.appendChild(li);
    });
    document.querySelectorAll(".map").forEach(function (m) { m.scrollLeft = m.scrollWidth; });

    $("empty").hidden = state.habits.length > 0;
    $("week-head").hidden = state.habits.length === 0;

    var doneToday = state.habits.filter(function (h) { return h.days[today]; }).length;
    var reached = state.habits.filter(function (h) { return H.countWeek(h, H.monday(today)) >= h.goal; }).length;
    $("stats").replaceChildren.apply($("stats"), [[doneToday + "/" + state.habits.length, "done today"],
     [reached + "/" + state.habits.length, "goals this week"], [top, "days in a row"]].map(function (s) {
      var d = el("div", "stat");
      d.appendChild(el("b", "", s[0]));
      d.appendChild(el("span", "", s[1]));
      return d;
    }));
  }

  function change() {
    save();
    render();
  }

  $("add-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var name = $("habit-name").value.trim();
    if (!name) return;
    state.habits.push({ id: newId(), name: name, goal: Number($("habit-goal").value), created: H.isoDay(new Date()), days: {} });
    $("habit-name").value = "";
    save();
    render();
  });

  $("habit-list").addEventListener("click", function (e) {
    var open = e.target.closest("[data-open]");
    if (open) {
      openId = openId === open.dataset.open ? null : open.dataset.open;
      return render();
    }
    var t = e.target, habit = t.dataset.day && find(t.dataset.id);
    if (!habit) return;
    if (habit.days[t.dataset.day]) delete habit.days[t.dataset.day];
    else habit.days[t.dataset.day] = true;
    var place = t.className.indexOf("cell") >= 0 ? ".cell" : ".day", scroll = document.querySelector(".map") && document.querySelector(".map").scrollLeft;
    change();
    // the list was drawn again, so keep the focus and the place
    var same = document.querySelector(place + '[data-id="' + CSS.escape(habit.id) + '"][data-day="' + t.dataset.day + '"]');
    if (same) same.focus({ preventScroll: true });
    if (document.querySelector(".map")) document.querySelector(".map").scrollLeft = scroll;
  });

  function download(name, text, type) {
    var a = el("a");
    a.href = URL.createObjectURL(new Blob([text], { type: type }));
    a.download = name;
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
  }
  $("export-btn").addEventListener("click", function () {
    download("habits-backup-" + H.isoDay(new Date()) + ".json", JSON.stringify(state, null, 2), "application/json");
  });
  $("csv-btn").addEventListener("click", function () {
    download("habits-" + H.isoDay(new Date()) + ".csv", "\uFEFF" + H.toCsv(state), "text/csv");
  });

  $("import-file").addEventListener("change", function (e) {
    var file = e.target.files[0];
    if (!file) return;
    file.text().then(function (text) {
      var data = H.clean(JSON.parse(text));
      if (state.habits.length && !confirm("Replace your " + plural(state.habits.length, "habit") + " with the " + data.habits.length + " from the file?")) return;
      state = data;
      openId = null;
      change();
      $("message").textContent = "The backup was imported.";
    }).catch(function (err) {
      $("message").textContent = err instanceof SyntaxError ? "This is not a habit backup" : err.message;
    });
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

  // a second tab must not save old data over new data
  window.addEventListener("storage", function (e) { if (e.key === KEY) { state = load(); render(); } });

  // Re-render after midnight or when the tab comes back.
  document.addEventListener("visibilitychange", function () { if (!document.hidden) render(); });

  if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  render();
})();
