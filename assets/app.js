/* 词汇总览 · CL vocab catalogue. Static, no build step, no storage of student data. */
(function () {
  "use strict";
  var COURSES = [
    { id: "G1", file: "data/g1.json", c: "var(--g1)" },
    { id: "G2", file: "data/g2.json", c: "var(--g2)" },
    { id: "G3", file: "data/g3.json", c: "var(--g3)" },
    { id: "HCL", file: "data/hcl.json", c: "var(--hcl)" }
  ];
  var TYPES = [
    { id: "词语", label: "词语 · words" },
    { id: "成语", label: "成语 · idioms" },
    { id: "俗谚", label: "谚语 · 俗语 · sayings" }
  ];
  function typeOf(w) {
    var p = w.pos || "";
    if (p === "成语") return "成语";
    if (/谚语|俗语|惯用语|歇后语/.test(p)) return "俗谚";
    return "词语";
  }
  var LV = { 1: "中一 Sec 1", 2: "中二 Sec 2", 3: "中三 Sec 3", 4: "中四 Sec 4" };
  var TERM = { 1: "Term 1 · 4 Jan–12 Mar", 2: "Term 2 · 22 Mar–28 May", 3: "Term 3 · 28 Jun–3 Sep", 4: "Term 4 · 13 Sep–19 Nov" };
  var state = { course: "all", level: "all", type: "all", q: "", view: "when" };
  var data = {}, items = [];

  var $ = function (s, r) { return (r || document).querySelector(s); };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function norm(s) { return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s/g, "").toLowerCase(); }
  function hl(text) {
    var t = esc(text), q = state.q.trim();
    if (!q) return t;
    var i = String(text).toLowerCase().indexOf(q.toLowerCase());
    if (i < 0) return t;
    return esc(text.slice(0, i)) + "<mark>" + esc(text.slice(i, i + q.length)) + "</mark>" + esc(text.slice(i + q.length));
  }

  function load() {
    return Promise.all(COURSES.map(function (c) {
      return fetch(c.file).then(function (r) { if (!r.ok) throw new Error(c.file); return r.json(); }).then(function (j) { data[c.id] = j; });
    }));
  }
  function flatten() {
    COURSES.forEach(function (c) {
      data[c.id].levels.forEach(function (L) {
        L.units.forEach(function (U) {
          U.components.forEach(function (C) {
            C.words.forEach(function (w) {
              w.t = typeOf(w);
              items.push({ course: c.id, color: c.c, level: L.n, unit: U, comp: C, w: w });
            });
          });
        });
      });
    });
  }
  function matches(it) {
    if (state.course !== "all" && it.course !== state.course) return false;
    if (state.level !== "all" && String(it.level) !== state.level) return false;
    if (state.type !== "all" && it.w.t !== state.type) return false;
    if (state.q) {
      var q = norm(state.q);
      if (norm([it.w.w, it.w.py, it.w.en, it.w.zh].join(" ")).indexOf(q) < 0) return false;
    }
    return true;
  }
  function filtering() { return state.q || state.type !== "all"; }

  function chips(el, opts, key) {
    el.innerHTML = opts.map(function (o) {
      return '<button type="button" class="chip" data-k="' + key + '" data-v="' + esc(o[0]) + '" aria-pressed="' + (state[key] === o[0]) + '">' + esc(o[1]) + "</button>";
    }).join("");
  }
  function drawChips() {
    chips($("#fCourse"), [["all", "All courses"]].concat(COURSES.map(function (c) { return [c.id, c.id]; })), "course");
    chips($("#fLevel"), [["all", "All levels"], ["1", "Sec 1"], ["2", "Sec 2"], ["3", "Sec 3"], ["4", "Sec 4"]], "level");
    chips($("#fType"), [["all", "All types"]].concat(TYPES.map(function (t) { return [t.id, t.label]; })), "type");
  }

  function row(w) {
    return '<li><span class="w" lang="zh">' + hl(w.w) + (w.py ? ' <span class="small muted">' + hl(w.py) + "</span>" : "") +
      '</span><span class="def"><span class="en" style="color:var(--ink);font-size:14px">' + hl(w.en || "") + "</span>" +
      (w.zh ? '<span class="ta" lang="zh">' + hl(w.zh) + "</span>" : "") +
      '<span class="src">' + esc(w.id) + (w.pos ? " · " + esc(w.pos) : "") + "</span></span></li>";
  }

  /* ---------- by unit ---------- */
  function unitCard(course, L, U) {
    var n = 0;
    var comps = U.components.map(function (C) {
      var ws = C.words.filter(function (w) { return matches({ course: course.id, level: L.n, w: w }); });
      n += ws.length;
      if (!ws.length) return "";
      return '<div class="comp"><h4 lang="zh">' + esc(C.component) + (C.text ? " " + esc(C.text) : "") + ' <span class="pill">' + ws.length + '</span></h4><ul class="items">' + ws.map(row).join("") + "</ul></div>";
    }).join("");
    if (!n && filtering()) return "";
    return '<details class="unit" style="--c:' + course.c + '"' + (filtering() ? " open" : "") + "><summary>" +
      '<span class="ucode">' + esc(U.code) + '</span><span class="utitle" lang="zh">' + esc(U.unit + " " + U.title) + '</span><span class="uen">' + esc(U.title_en) +
      '</span><span class="counts"><span class="pill">' + n + " words</span></span></summary><div class=\"ubody\">" + comps + "</div></details>";
  }
  function viewUnit() {
    var out = [];
    COURSES.forEach(function (course) {
      if (state.course !== "all" && state.course !== course.id) return;
      var d = data[course.id];
      var html = d.levels.filter(function (L) { return state.level === "all" || String(L.n) === state.level; }).map(function (L) {
        var terms = {};
        L.units.forEach(function (U) { (terms[U.term] = terms[U.term] || []).push(U); });
        var body = Object.keys(terms).sort().map(function (t) {
          var cards = terms[t].map(function (U) { return unitCard(course, L, U); }).join("");
          return cards ? '<div class="term">2027 ' + esc(TERM[t]) + "</div>" + cards : "";
        }).join("");
        return body ? '<div class="level"><h3>' + esc(LV[L.n]) + "</h3>" + body + "</div>" : "";
      }).join("");
      if (html) out.push('<div class="course" style="--c:' + course.c + '"><h2><span class="dot"></span><span lang="zh">' + esc(d.meta.courseName) + "</span></h2>" + html + "</div>");
    });
    $("#view-unit").innerHTML = out.join("") || '<p class="empty">Nothing matches. Clear the search or filters.</p>';
  }

  /* ---------- when ---------- */
  function viewWhen() {
    var rows = [];
    COURSES.forEach(function (course) {
      if (state.course !== "all" && state.course !== course.id) return;
      data[course.id].levels.forEach(function (L) {
        if (state.level !== "all" && String(L.n) !== state.level) return;
        var its = items.filter(function (it) { return it.course === course.id && it.level === L.n && matches(it); });
        var byT = function (t) { return its.filter(function (it) { return it.unit.term === t; }).length; };
        var byK = function (k) { return its.filter(function (it) { return it.w.t === k; }).length; };
        rows.push('<tr><th style="--c:' + course.c + '"><span class="ucode">' + course.id + "</span> Sec " + L.n + "</th>" +
          '<td class="n">' + L.units.length + "</td>" + [1, 2, 3, 4].map(function (t) { var v = byT(t); return '<td class="n">' + (v || "–") + "</td>"; }).join("") +
          '<td class="n"><b>' + its.length + "</b></td>" + '<td class="n">' + (byK("成语") || "–") + "</td>" + '<td class="n">' + (byK("俗谚") || "–") + "</td></tr>");
      });
    });
    $("#view-when").innerHTML =
      '<p class="lede">How many words a student in each course meets in each 2027 term. Every word is tied to a textbook unit, and every unit to a term in the 2027 scheme of work, so nothing here is unknown. Sec 4 finishes new content by Term 2.</p>' +
      '<div class="tablewrap"><table><thead><tr><th>Course · year</th><th>Units</th><th>Term 1</th><th>Term 2</th><th>Term 3</th><th>Term 4</th><th>Total words</th><th>of which 成语</th><th>谚语 · 俗语</th></tr></thead><tbody>' +
      (rows.join("") || '<tr><td colspan="9" class="empty">Nothing matches.</td></tr>') + "</tbody></table></div>" +
      '<p class="small muted">Open <a href="#unit">By unit</a> for the words, or <a href="#table">Chinese–English</a> for a plain two-language list.</p>';
  }

  /* ---------- Chinese–English table ---------- */
  function viewTable() {
    var its = items.filter(matches), groups = [], last = "";
    var body = its.map(function (it) {
      var g = it.course + " · " + LV[it.level] + " · " + it.unit.code + " " + it.unit.title + (it.unit.term ? " · Term " + it.unit.term : "");
      var head = "";
      if (g !== last) { last = g; head = '<tr class="grp" style="--c:' + it.color + '"><th colspan="3" lang="zh">' + esc(g) + "</th></tr>"; }
      return head + '<tr><td class="o" lang="zh">' + hl(it.w.w) + '</td><td class="py">' + hl(it.w.py || "") + '</td><td class="e">' + (it.w.en ? hl(it.w.en) : '<span class="none">no English yet</span>') + "</td></tr>";
    }).join("");
    $("#view-table").innerHTML = its.length
      ? '<p class="small muted">Each word once per unit, in textbook order. English glosses come from Vocab Summit.</p><div class="tablewrap"><table class="vt"><thead><tr><th>华文 Chinese</th><th>拼音 Pinyin</th><th>English</th></tr></thead><tbody>' + body + "</tbody></table></div>"
      : '<p class="empty">Nothing matches.</p>';
  }

  function csv() {
    var cols = ["id", "course", "level", "term_2027", "unit", "unit_title", "unit_title_en", "section", "text", "type", "word", "pinyin", "pos", "english", "chinese_explanation"];
    var q = function (v) { v = v == null ? "" : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var lines = [cols.join(",")];
    items.filter(matches).forEach(function (it) {
      var U = it.unit, w = it.w;
      lines.push([w.id, it.course, it.level, U.term, U.code, U.title, U.title_en, it.comp.component, it.comp.text, w.t, w.w, w.py, w.pos, w.en, w.zh].map(q).join(","));
    });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + lines.join("\n")], { type: "text/csv;charset=utf-8" }));
    a.download = "cl-vocab-catalogue.csv";
    document.body.appendChild(a); a.click(); a.remove();
  }

  var VIEWS = ["when", "unit", "table", "about"];
  function render() {
    var v = state.view;
    VIEWS.forEach(function (k) { $("#view-" + k).hidden = k !== v; });
    document.querySelectorAll(".tabs a").forEach(function (a) { a.setAttribute("aria-current", a.dataset.view === v ? "page" : "false"); });
    $("#controls").hidden = v === "about";
    if (v === "about") return;
    var n = items.filter(matches).length;
    $("#count").textContent = n + " word" + (n === 1 ? "" : "s") + (filtering() || state.course !== "all" || state.level !== "all" ? " match" : " in the catalogue");
    ({ when: viewWhen, unit: viewUnit, table: viewTable })[v]();
  }
  function route() {
    var h = (location.hash || "#when").slice(1);
    state.view = VIEWS.indexOf(h) >= 0 ? h : "when";
    render();
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest(".chip");
    if (!b) return;
    state[b.dataset.k] = b.dataset.v;
    drawChips(); render();
  });
  var timer;
  $("#q").addEventListener("input", function (e) { clearTimeout(timer); timer = setTimeout(function () { state.q = e.target.value.trim(); render(); }, 150); });
  $("#csvBtn").addEventListener("click", csv);
  $("#printBtn").addEventListener("click", function () { document.querySelectorAll("details.unit").forEach(function (d) { d.open = true; }); window.print(); });
  window.addEventListener("hashchange", route);

  load().then(function () { flatten(); $("#loading").hidden = true; drawChips(); route(); })
    .catch(function (err) {
      $("#loading").textContent = location.protocol === "file:"
        ? "Open this page through a web server (for example GitHub Pages): browsers block loading the data files from a local file."
        : "Could not load the catalogue data (" + err.message + ").";
    });
})();
