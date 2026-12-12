/* كتاب يوسف — reader + audio player
   Content lives in content/lessons.js (window.BOOK_DATA). Nothing about the
   lessons is hard-coded here, so a future access-code gate only has to hide
   the #bookContent area before renderBook() runs. */
(function () {
  "use strict";

  var DATA = window.BOOK_DATA || { lessons: {}, units: [] };
  var GATE = { enabled: false, key: "youssef-book-unlock" }; // placeholder, no UI yet
  var LS = { theme: "yb.theme", last: "yb.last", done: "yb.done", pos: "yb.pos" };

  var au = document.getElementById("au");
  var el = {
    cover: document.getElementById("cover"),
    home: document.getElementById("homeView"),
    reader: document.getElementById("readerView"),
    units: document.getElementById("units"),
    player: document.getElementById("player"),
    page: document.getElementById("page"),
    stage: document.getElementById("stage"),
    pCount: document.getElementById("pCount"),
    rTitle: document.getElementById("rTitle"),
    rUnit: document.getElementById("rUnit"),
    rDots: document.getElementById("rDots"),
    pName: document.getElementById("pName"),
    pTime: document.getElementById("pTime"),
    pFill: document.getElementById("pFill"),
    pBar: document.getElementById("pBar"),
    playBtn: document.getElementById("playBtn"),
    speedBtn: document.getElementById("speedBtn"),
    prevBtn: document.getElementById("prevBtn"),
    nextBtn: document.getElementById("nextBtn"),
    backBtn: document.getElementById("backBtn"),
    foot: document.getElementById("lessonFoot"),
    pbText: document.getElementById("pbText"),
    pbFill: document.getElementById("pbFill"),
    coverMeta: document.getElementById("coverMeta"),
    coverSub: document.getElementById("coverSub"),
    startBtn: document.getElementById("startBtn"),
    continueBtn: document.getElementById("continueBtn"),
    themeBtn: document.getElementById("themeBtn")
  };

  var ICON_PLAY = '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>';
  var ICON_PAUSE = '<svg viewBox="0 0 24 24"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>';
  var ICON_CHECK = '<svg viewBox="0 0 24 24"><path d="M9.6 16.6 5 12l1.4-1.4 3.2 3.2 8-8L19 7.2z"/></svg>';
  var ICON_NEXT = '<svg viewBox="0 0 24 24"><path d="M15.4 7.4 14 6l-6 6 6 6 1.4-1.4L10.8 12z"/></svg>';
  var ICON_TEST = '<svg viewBox="0 0 24 24"><path d="M6 2.5h8.2L19 7.3V21.5H6zM14 3v4.6h4.6"/><path d="M8.8 12.4h7.4v1.5H8.8zM8.8 15.8h5.4v1.5H8.8z"/></svg>';

  /* skip ±10s: buttons are created here so index.html needs no change */
  var ICON_BACK10 = '<svg viewBox="0 0 24 24" aria-hidden="true">' +
    '<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M3.7 12a8.3 8.3 0 1 0 2.5-5.9"/><path d="M3.5 3.9v4.9h4.9"/></g>' +
    '<text x="12" y="15.2" text-anchor="middle" font-size="7.4" font-weight="800" fill="currentColor">10</text></svg>';
  var ICON_FWD10 = '<svg viewBox="0 0 24 24" aria-hidden="true">' +
    '<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" transform="scale(-1,1) translate(-24,0)">' +
    '<path d="M3.7 12a8.3 8.3 0 1 0 2.5-5.9"/><path d="M3.5 3.9v4.9h4.9"/></g>' +
    '<text x="12" y="15.2" text-anchor="middle" font-size="7.4" font-weight="800" fill="currentColor">10</text></svg>';

  function makeSkip(id, icon, label) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "pskip"; b.id = id;
    b.setAttribute("aria-label", label); b.title = label; b.innerHTML = icon;
    return b;
  }
  if (el.playBtn && el.playBtn.parentNode) {
    el.back10 = makeSkip("back10Btn", ICON_BACK10, "\u062a\u0631\u062c\u064a\u0639 10 \u062b\u0648\u0627\u0646\u064a");
    el.fwd10 = makeSkip("fwd10Btn", ICON_FWD10, "\u062a\u0642\u062f\u064a\u0645 10 \u062b\u0648\u0627\u0646\u064a");
    el.playBtn.parentNode.insertBefore(el.back10, el.playBtn);
    el.playBtn.parentNode.insertBefore(el.fwd10, el.playBtn.nextSibling);
  }

  var state = { lesson: null, pages: [], page: 0, weights: [], beatStart: 0, audioOk: true, speed: 1 };

  /* numeral + correct Arabic plural, e.g. 3 -> "3 وحدات", 12 -> "12 درسًا" */
  function arCount(n, forms) {
    if (n === 1) return forms[0];
    if (n === 2) return forms[1];
    if (n >= 3 && n <= 10) return n + " " + forms[2];
    return n + " " + forms[3];
  }
  function mmss(sec) {
    var m = Math.floor(sec / 60), r = Math.round(sec % 60);
    if (r === 60) { m += 1; r = 0; }
    return m + ":" + (r < 10 ? "0" + r : r);
  }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function doneSet() { try { return JSON.parse(store(LS.done) || "[]"); } catch (e) { return []; } }
  function markDone(id) { var d = doneSet(); if (d.indexOf(id) < 0) { d.push(id); store(LS.done, JSON.stringify(d)); } }
  function isDone(id) { return doneSet().indexOf(id) > -1; }

  // Western digits everywhere, even inside Arabic text copied from the book.
  function norm(s) {
    return String(s == null ? "" : s)
      .replace(/[\u0660-\u0669]/g, function (c) { return String(c.charCodeAt(0) - 0x0660); })
      .replace(/[\u06F0-\u06F9]/g, function (c) { return String(c.charCodeAt(0) - 0x06F0); });
  }
  function esc(s) { return norm(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function fmt(s) { s = Math.max(0, Math.round(s || 0)); var m = Math.floor(s / 60), r = s % 60; return m + ":" + (r < 10 ? "0" : "") + r; }
  function ordered() { return DATA.order || []; }

  /* ---------- theme ---------- */
  function applyTheme(dark) {
    document.documentElement.classList.toggle("dark", !!dark);
    el.themeBtn.textContent = dark ? "☀" : "☾";
    store(LS.theme, dark ? "1" : "0");
  }
  (function () {
    var saved = store(LS.theme);
    var dark = saved === null ? window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches : saved === "1";
    applyTheme(dark);
  })();
  el.themeBtn.addEventListener("click", function () { applyTheme(!document.documentElement.classList.contains("dark")); });

  /* ---------- home ---------- */
  function renderHome() {
    var done = doneSet().length, total = ordered().length;
    el.pbText.textContent = done + " من " + total;
    el.pbFill.style.width = total ? (done / total * 100) + "%" : "0%";
    if (el.coverSub) el.coverSub.textContent = "التاريخ الوطني · " +
      arCount(DATA.units.length, ["وحدة واحدة", "وحدتان", "وحدات", "وحدة"]) + " · " +
      arCount(total, ["درس مسموع", "درسان مسموعان", "دروس مسموعة", "درسًا مسموعًا"]);
    el.coverMeta.textContent = arCount(total, ["درس واحد", "درسان", "دروس", "درسًا"]) + " · " +
      arCount(DATA.units.length, ["وحدة واحدة", "وحدتان", "وحدات", "وحدة"]) + " · المحتوى من كتاب الوزارة";
    el.units.innerHTML = "";
    DATA.units.forEach(function (u) {
      var box = document.createElement("section");
      box.className = "unit";
      var lessons = u.lessons.map(function (id) { return DATA.lessons[id]; }).filter(Boolean);
      var doneHere = lessons.filter(function (l) { return isDone(l.id); }).length;
      box.innerHTML = '<div class="unit-head"><span class="unit-num">' + u.n + '</span>' +
        '<h3>' + esc(u.title) + '</h3><span class="uc">' + doneHere + "/" + lessons.length + '</span></div>';
      var list = document.createElement("div");
      list.className = "lesson-list";
      lessons.forEach(function (l) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "lcard" + (isDone(l.id) ? " done" : "");
        b.setAttribute("data-id", l.id);
        var mins = l.dur ? "\u2066" + mmss(l.dur) + "\u2069 صوت" : "درس مكتوب";
        b.innerHTML = '<span class="lnum">' + l.num + '</span>' +
          '<span class="lmeta"><span class="ltitle">' + esc(l.title) + '</span>' +
          '<span class="lsub">الدرس ' + l.num + ' · ' + mins + '</span></span>' +
          '<span class="lstate">' + (isDone(l.id) ? ICON_CHECK : ICON_NEXT) + '</span>';
        b.addEventListener("click", function () { open(l.id); });
        list.appendChild(b);
      });
      box.appendChild(list);
      var ut = testForUnit(u.n);
      if (ut) {
        var tb = document.createElement("button");
        tb.type = "button";
        tb.className = "lcard tcard";
        tb.innerHTML = '<span class="tnum">' + ICON_TEST + '</span>' +
          '<span class="lmeta"><span class="ltitle">اختبار الوحدة ' + ut.num + '</span>' +
          '<span class="lsub">' + ut.mcq.length + ' اختيار · ' + ut.written.length + ' سؤال تكتبه</span></span>' +
          '<span class="lstate">' + ICON_NEXT + '</span>';
        tb.addEventListener("click", function () { openTest(ut.id); });
        box.appendChild(tb);
      }
      el.units.appendChild(box);
    });
    var last = store(LS.last);
    el.continueBtn.hidden = !last;
    if (last && DATA.lessons[last]) el.continueBtn.textContent = "كمّل: " + DATA.lessons[last].title;
  }

  /* ---------- pages ---------- */
  function buildPages(l) {
    var pages = [];
    pages.push({ kind: "obj" });
    (l.beats || []).forEach(function (b, i) { pages.push({ kind: "beat", beat: b, i: i }); });
    if ((l.figures && l.figures.length) || (l.dates && l.dates.length)) pages.push({ kind: "facts" });
    if (l.quiz && l.quiz.length) pages.push({ kind: "quiz" });
    if (l.exam && l.exam.mcq && l.exam.mcq.length) pages.push({ kind: "mcq" });
    if (l.exam && l.exam.essay && l.exam.essay.length) pages.push({ kind: "essay" });
    return pages;
  }

  function pageHTML(l, p, idx) {
    var h = "";
    if (p.kind === "obj") {
      h += '<span class="ptag">الدرس ' + l.num + " · الوحدة " + l.unit + '</span>';
      h += "<h3>" + esc(l.title) + "</h3>";
      if (l.objectives && l.objectives.length) {
        h += '<ul class="objlist">' + l.objectives.map(function (o) { return "<li>" + esc(o) + "</li>"; }).join("") + "</ul>";
      }
      if (l.mainIdea) h += '<div class="idea" style="margin-top:12px"><b>الفكرة الرئيسة:</b> ' + esc(l.mainIdea) + "</div>";
      h += '<div class="note">دوس على زرار التشغيل تحت، وهتلاقي الصفحات بتتقلّب مع الصوت. تقدر كمان تقلّب بإيدك.</div>';
      return h;
    }
    if (p.kind === "beat") {
      var b = p.beat;
      h += '<span class="ptag">الجزء ' + (idx) + " من " + (l.beats.length) + "</span>";
      h += "<h3>" + esc(b.t) + "</h3>";
      if (b.lead) h += '<p class="lead">' + esc(b.lead) + "</p>";
      if (b.points && b.points.length) {
        h += "<ul>" + b.points.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>";
      }
      if (b.chips && b.chips.length) h += '<div class="chips">' + b.chips.map(function (c) { return "<span>" + esc(c) + "</span>"; }).join("") + "</div>";
      if (b.laws && b.laws.length) h += b.laws.map(function (x) { return '<div class="law"><span>' + esc(x.m) + "</span>" + esc(x.t) + "</div>"; }).join("");
      if (b.note) h += '<div class="note">' + esc(b.note) + "</div>";
      if (b.note2) h += '<div class="note">' + esc(b.note2) + "</div>";
      if (b.crit) h += '<div class="note crit">' + esc(b.crit) + "</div>";
      return h;
    }
    if (p.kind === "facts") {
      h += '<span class="ptag">مراجعة سريعة</span><h3>شخصيات وتواريخ</h3>';
      if (l.figures && l.figures.length) {
        h += '<div class="grid2">' + l.figures.map(function (f) {
          return '<div class="dcard"><b>' + esc(f.name) + "</b><span>" + esc(f.what) + "</span></div>";
        }).join("") + "</div>";
      }
      if (l.dates && l.dates.length) {
        h += '<h3 style="margin-top:18px;font-size:16px">تواريخ مهمة</h3>';
        h += l.dates.map(function (d) {
          return '<p><span class="datepill">' + esc(d.d) + "</span>" + esc(d.what) + "</p>";
        }).join("");
      }
      return h;
    }
    if (p.kind === "mcq") {
      var LET = ["أ", "ب", "ج", "د"];
      h += '<span class="ptag">تقييم على نمط الامتحان</span><h3>السؤال الأول: اختر الإجابة الصحيحة</h3>';
      h += '<div class="note">جاوب بنفسك الأول، وبعدين افتح «الإجابة» تتأكد. متفتحهاش قبل ما تجاوب.</div>';
      h += l.exam.mcq.map(function (q, i) {
        var opts = (q.options || []).map(function (o, k) {
          return "<li><b>" + LET[k] + "</b>" + esc(o) + "</li>";
        }).join("");
        var right = LET[q.correct] + ") " + esc((q.options || [])[q.correct] || "");
        return '<div class="qcard">' +
          '<div class="qtext"><span class="qnum">' + (i + 1) + "</span><span>" + esc(q.q) + "</span></div>" +
          '<ul class="opts">' + opts + "</ul>" +
          '<details class="ansbox"><summary>الإجابة</summary><div class="ansbody">' +
            '<div class="ok">الإجابة الصحيحة: ' + right + "</div>" +
            (q.why ? '<div class="why">ليه دي الإجابة النموذجية: ' + esc(q.why) + "</div>" : "") +
          "</div></details></div>";
      }).join("");
      return h;
    }
    if (p.kind === "essay") {
      h += '<span class="ptag">تقييم على نمط الامتحان</span><h3>السؤال الثاني: أسئلة مقالية قصيرة</h3>';
      h += '<div class="note">اكتب إجابتك في ورقة قبل ما تفتح الإجابة النموذجية، وقارن بالعناصر الأساسية.</div>';
      h += l.exam.essay.map(function (q, i) {
        return '<div class="qcard">' +
          '<div class="qtext"><span class="qnum">' + (i + 1) + "</span><span>" + esc(q.q) + "</span></div>" +
          '<details class="ansbox"><summary>الإجابة النموذجية</summary><div class="ansbody">' +
            '<div class="model">' + esc(q.model) + "</div>" +
            (q.why ? '<div class="why">ليه دي الإجابة النموذجية: ' + esc(q.why) + "</div>" : "") +
          "</div></details></div>";
      }).join("");
      h += '<div class="aha"><b>نصيحة يوسف:</b> الإجابة النموذجية مش حفظ، هي عناصر. لو كتبت العناصر بكلامك تبقى إجابتك صح.</div>';
      return h;
    }
    if (p.kind === "quiz") {
      h += '<span class="ptag">اختبر نفسك</span><h3>أسئلة مراجعة على الفهم</h3>';
      h += l.quiz.map(function (q) {
        return '<details class="q"><summary>' + esc(q.q) + "</summary>" +
          '<div class="ans">' + esc(q.a) + "</div>" +
          (q.why ? '<div class="why">' + esc(q.why) + "</div>" : "") + "</details>";
      }).join("");
      h += '<div class="aha"><b>نصيحة يوسف:</b> لو عرفت تجاوب من غير ما تفتح الإجابة، يبقى الدرس رسخ. لو لأ، اسمع الصوت تاني مرة واحدة بس.</div>';
      return h;
    }
    return h;
  }

  function showPage(i, opts) {
    if (!state.lesson) return;
    var l = state.lesson;
    state.page = Math.max(0, Math.min(state.pages.length - 1, i));
    var p = state.pages[state.page];
    el.page.innerHTML = pageHTML(l, p, state.page);
    el.page.style.animation = "none";
    void el.page.offsetWidth;
    el.page.style.animation = "";
    el.pCount.textContent = (state.page + 1) + " / " + state.pages.length;
    el.pCount.setAttribute("dir","ltr");
    el.rDots.textContent = "صفحة " + (state.page + 1) + " من " + state.pages.length;
    el.prevBtn.disabled = state.page === 0;
    el.nextBtn.disabled = state.page === state.pages.length - 1;
    el.foot.innerHTML = "";
    if (state.page === state.pages.length - 1) {
      var doneBtn = document.createElement("button");
      doneBtn.type = "button";
      doneBtn.className = "btn primary";
      doneBtn.textContent = isDone(l.id) ? "الدرس خلص ✓" : "علّم الدرس كخلاص";
      doneBtn.addEventListener("click", function () { markDone(l.id); renderHome(); showPage(state.page); });
      el.foot.appendChild(doneBtn);
      var ut = isLastOfUnit(l) ? testForUnit(l.unit) : null;
      if (ut) {
        var tbtn = document.createElement("button");
        tbtn.type = "button";
        tbtn.className = "btn ghost";
        tbtn.style.color = "var(--ink)";
        tbtn.style.borderColor = "var(--line)";
        tbtn.textContent = "اختبار الوحدة " + ut.num;
        tbtn.addEventListener("click", function () { openTest(ut.id); });
        el.foot.appendChild(tbtn);
      }
      var next = nextLessonId(l.id);
      if (next) {
        var nb = document.createElement("button");
        nb.type = "button";
        nb.className = "btn ghost";
        nb.style.color = "var(--ink)";
        nb.style.borderColor = "var(--line)";
        nb.textContent = "الدرس التالي";
        nb.addEventListener("click", function () { open(next); });
        el.foot.appendChild(nb);
      }
    }
    if (!opts || !opts.silent) el.stage.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  function nextLessonId(id) {
    var o = ordered(), i = o.indexOf(id);
    return i > -1 && i < o.length - 1 ? o[i + 1] : null;
  }

  /* ---------- audio sync ---------- */
  function beatWeights(l) {
    var w = (l.beats || []).map(function (b) { return Math.max(1, (b.n ? b.n.split(/\s+/).length : 40)); });
    return w;
  }
  function beatFromTime(t, dur) {
    if (!dur) return 0;
    var sum = state.weights.reduce(function (a, b) { return a + b; }, 0);
    var target = (t / dur) * sum, acc = 0;
    for (var i = 0; i < state.weights.length; i++) {
      acc += state.weights[i];
      if (target < acc) return i;
    }
    return state.weights.length - 1;
  }

  au.addEventListener("timeupdate", function () {
    var d = au.duration || 0;
    el.pTime.textContent = fmt(au.currentTime) + " / " + fmt(d);
    el.pFill.style.width = d ? (au.currentTime / d * 100).toFixed(1) + "%" : "0%";
    if (state.lesson && d && !au.paused) {
      var bi = beatFromTime(au.currentTime, d);
      var want = 1 + bi; // page 0 is the objectives page
      if (want !== state.page) showPage(want, { silent: true });
      store(LS.pos + "." + state.lesson.id, String(Math.floor(au.currentTime)));
    }
  });
  au.addEventListener("loadedmetadata", function () {
    if (state.lesson) {
      el.pTime.textContent = "0:00 / " + fmt(au.duration);
      var saved = parseInt(store(LS.pos + "." + state.lesson.id) || "0", 10);
      if (saved > 5 && saved < au.duration - 8) au.currentTime = saved;
    }
  });
  el.playBtn.innerHTML = ICON_PLAY;
  au.addEventListener("play", function () { el.playBtn.innerHTML = ICON_PAUSE; el.playBtn.setAttribute("aria-label", "إيقاف"); });
  au.addEventListener("pause", function () { el.playBtn.innerHTML = ICON_PLAY; el.playBtn.setAttribute("aria-label", "تشغيل"); });
  au.addEventListener("ended", function () {
    el.playBtn.innerHTML = ICON_PLAY;
    if (state.lesson) { markDone(state.lesson.id); renderHome(); }
    var l = state.lesson;
    if (l) {
      showPage(state.pages.length - 1, { silent: true });
      el.foot.insertAdjacentHTML("afterbegin", '<div class="aha" style="flex:1 1 100%"><b>برافو يا يوسف.</b> خلصت درس ' + l.num + " بصوته. جرّب أسئلة المراجعة تحت، وبعدها الدرس اللي بعده.</div>");
    }
  });
  au.addEventListener("error", function () {
    state.audioOk = false;
    el.playBtn.disabled = true;
    el.pName.textContent = "الصوت مش متاح على النت دلوقتي";
  });

  function loadAudio(l) {
    state.audioOk = true;
    el.playBtn.disabled = false;
    if (!l.audio) {
      el.playBtn.disabled = true;
      el.pName.textContent = "الدرس ده مكتوب من غير صوت";
      return;
    }
    au.src = l.audio;
    el.pName.textContent = "الدرس " + l.num + " · " + l.title;
  }

  el.playBtn.addEventListener("click", function () {
    if (!state.lesson || !state.audioOk) return;
    if (au.paused) {
      if (state.page === 0) showPage(1, { silent: true });
      au.play().catch(function () {});
    } else au.pause();
  });
  /* move the playhead and make the page follow, exactly like the bar does */
  function syncToTime(t) {
    var d = au.duration || 0;
    if (!state.lesson || !d) return;
    el.pTime.textContent = fmt(t) + " / " + fmt(d);
    el.pFill.style.width = (t / d * 100).toFixed(1) + "%";
    var want = 1 + beatFromTime(t, d);
    if (want !== state.page) showPage(want, { silent: true });
    store(LS.pos + "." + state.lesson.id, String(Math.floor(t)));
  }
  function seekBy(delta) {
    if (!state.lesson || !state.audioOk || !au.duration) return;
    var max = Math.max(0, au.duration - 0.6); // a skip never trips "ended" on its own
    var t = Math.max(0, Math.min(max, au.currentTime + delta));
    au.currentTime = t;
    syncToTime(t);
  }
  if (el.back10) el.back10.addEventListener("click", function () { seekBy(-10); });
  if (el.fwd10) el.fwd10.addEventListener("click", function () { seekBy(10); });
  el.pBar.addEventListener("click", function (e) {
    if (!au.duration) return;
    var r = el.pBar.getBoundingClientRect(), x = (e.clientX - r.left) / r.width;
    if (document.documentElement.dir === "rtl") x = 1 - x;
    var t = Math.max(0, Math.min(au.duration, x * au.duration));
    au.currentTime = t;
    syncToTime(t);
  });
  el.speedBtn.addEventListener("click", function () {
    var steps = [1, 1.25, 1.5, 2];
    state.speed = steps[(steps.indexOf(state.speed) + 1) % steps.length];
    au.playbackRate = state.speed;
    el.speedBtn.textContent = (state.speed === 1 ? "1" : String(state.speed)) + "×";
  });
  el.prevBtn.addEventListener("click", function () { showPage(state.page - 1); });
  el.nextBtn.addEventListener("click", function () { showPage(state.page + 1); });


  /* ---------- unit tests ---------- */
  var TEST = { id: null, data: null, view: null, st: { mcq: {}, w: {}, shown: false } };
  var TLET = ["أ", "ب", "ج", "د"];

  function testForUnit(n) {
    var tests = DATA.tests || {};
    for (var k in tests) if (tests[k].unit === n) return tests[k];
    return null;
  }
  function isLastOfUnit(l) {
    var u = (DATA.units || []).filter(function (x) { return x.n === l.unit; })[0];
    return !!u && u.lessons[u.lessons.length - 1] === l.id;
  }
  function testLoad(id) {
    var s = {};
    try { s = JSON.parse(store("yb.test." + id) || "{}") || {}; } catch (e) { s = {}; }
    TEST.st = { mcq: s.mcq || {}, w: s.w || {}, shown: !!s.shown };
  }
  function testSave() {
    if (!TEST.id) return;
    store("yb.test." + TEST.id, JSON.stringify(TEST.st));
  }
  function ensureTestView() {
    if (TEST.view) return TEST.view;
    var v = document.createElement("section");
    v.id = "testView";
    v.className = "testview";
    v.hidden = true;
    var host = document.getElementById("bookContent") || document.body;
    host.appendChild(v);
    TEST.view = v;
    return v;
  }
  function testHTML(t) {
    var h = '<div class="tbar"><button type="button" class="btn ghost" id="tBack">رجوع للفهرس</button>' +
      '<span class="tprog" id="tProg"></span></div>';
    h += '<header class="thead"><span class="ptag">اختبار الوحدة ' + t.num + '</span>' +
      '<h2>' + esc(t.title) + '</h2>' +
      (t.subtitle ? '<p class="tsub">' + esc(t.subtitle) + '</p>' : '') +
      '<div class="note">' + esc(t.intro) + '</div></header>';
    h += '<section class="tsec"><h3>السؤال الأول: اختر الإجابة الصحيحة</h3>';
    t.mcq.forEach(function (q, i) {
      h += '<div class="qcard tq" data-q="' + i + '">' +
        '<div class="qtext"><span class="qnum">' + (i + 1) + '</span><span>' + esc(q.q) + '</span></div>' +
        '<div class="topts">' +
        q.options.map(function (o, k) {
          return '<button type="button" class="topt" data-q="' + i + '" data-o="' + k + '">' +
            '<b>' + TLET[k] + '</b><span>' + esc(o) + '</span></button>';
        }).join("") +
        '</div></div>';
    });
    h += '</section>';
    h += '<section class="tsec"><h3>السؤال الثاني: اكتب إجابتك بإيدك</h3>' +
      '<div class="note">اكتب بالفهم مش بالنقل، وبعد ما تخلص قارن إجابتك بالإجابة النموذجية.</div>';
    t.written.forEach(function (q, i) {
      h += '<div class="qcard tq" data-w="' + i + '">' +
        '<div class="qtext"><span class="qnum">' + (i + 1) + '</span><span>' + esc(q.q) + '</span></div>' +
        '<textarea class="twrite" data-w="' + i + '" rows="4" placeholder="اكتب إجابتك هنا…"></textarea>' +
        '<div class="tmodel" hidden><div class="mlabel">الإجابة النموذجية</div>' +
        '<div class="model">' + esc(q.model) + '</div>' +
        (q.why ? '<div class="why">ليه دي الإجابة النموذجية: ' + esc(q.why) + '</div>' : '') +
        '</div></div>';
    });
    h += '</section>';
    h += '<div class="tfoot"><button type="button" class="btn primary" id="tCheck">صحّح إجاباتي</button>' +
      '<button type="button" class="btn ghost" id="tClear">امسح كل الإجابات</button>' +
      '<div class="tscore" id="tScore" hidden></div></div>';
    return h;
  }
  function paintTest() {
    var v = TEST.view, t = TEST.data, st = TEST.st;
    if (!v || !t) return;
    var answered = 0;
    t.mcq.forEach(function (q, i) {
      var card = v.querySelector('.tq[data-q="' + i + '"]');
      if (!card) return;
      var pick = st.mcq[i];
      if (typeof pick === "number") answered++;
      Array.prototype.forEach.call(card.querySelectorAll(".topt"), function (b) {
        var o = parseInt(b.getAttribute("data-o"), 10);
        b.classList.toggle("sel", pick === o);
        b.classList.toggle("correct", st.shown && o === q.correct);
        b.classList.toggle("wrong", st.shown && pick === o && o !== q.correct);
      });
    });
    t.written.forEach(function (q, i) {
      var ta = v.querySelector('.twrite[data-w="' + i + '"]');
      if (ta && ta.value !== (st.w[i] || "")) ta.value = st.w[i] || "";
      if ((st.w[i] || "").trim()) answered++;
      var m = v.querySelector('.tq[data-w="' + i + '"] .tmodel');
      if (m) m.hidden = !st.shown;
    });
    var prog = v.querySelector("#tProg");
    if (prog) prog.textContent = "جاوبت " + answered + " من " + (t.mcq.length + t.written.length);
    var sc = v.querySelector("#tScore");
    if (sc) {
      if (st.shown) {
        var right = 0;
        t.mcq.forEach(function (q, i) { if (st.mcq[i] === q.correct) right++; });
        sc.hidden = false;
        sc.innerHTML = '<b>' + right + ' من ' + t.mcq.length + '</b> صح في الاختيارات. ' +
          'والأسئلة المكتوبة راجعها مع الإجابة النموذجية فوق، وكمّل أي عنصر ناقص في إجابتك.';
      } else {
        sc.hidden = true;
      }
    }
  }
  function openTest(id) {
    var t = (DATA.tests || {})[id];
    if (!t) return;
    if (GATE.enabled && !unlocked()) return;
    var v = ensureTestView();
    TEST.id = id;
    TEST.data = t;
    testLoad(id);
    v.innerHTML = testHTML(t);
    v.hidden = false;
    el.cover.hidden = true;
    el.home.hidden = true;
    el.reader.hidden = true;
    el.player.hidden = true;
    au.pause();
    v.querySelector("#tBack").addEventListener("click", home);
    v.querySelector("#tCheck").addEventListener("click", function () {
      TEST.st.shown = true;
      testSave();
      paintTest();
      var w0 = v.querySelector('.tq[data-w="0"]');
      if (w0) w0.scrollIntoView({ block: "start", behavior: "smooth" });
    });
    v.querySelector("#tClear").addEventListener("click", function () {
      var has = Object.keys(TEST.st.mcq).length || Object.keys(TEST.st.w).length || TEST.st.shown;
      if (!has) return;
      if (!window.confirm("هتمسح كل إجاباتك في الاختبار ده وتبدأ من الأول. نكمل؟")) return;
      TEST.st = { mcq: {}, w: {}, shown: false };
      testSave();
      Array.prototype.forEach.call(v.querySelectorAll(".twrite"), function (ta) { ta.value = ""; });
      paintTest();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    Array.prototype.forEach.call(v.querySelectorAll(".topt"), function (b) {
      b.addEventListener("click", function () {
        var qi = parseInt(b.getAttribute("data-q"), 10);
        var o = parseInt(b.getAttribute("data-o"), 10);
        if (TEST.st.mcq[qi] === o) delete TEST.st.mcq[qi]; else TEST.st.mcq[qi] = o;
        testSave();
        paintTest();
      });
    });
    Array.prototype.forEach.call(v.querySelectorAll(".twrite"), function (ta) {
      ta.addEventListener("input", function () {
        var i = parseInt(ta.getAttribute("data-w"), 10);
        TEST.st.w[i] = ta.value;
        testSave();
        paintTest();
      });
    });
    paintTest();
    window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
  }

  /* ---------- open / navigate ---------- */
  function open(id) {
    var l = DATA.lessons[id];
    if (!l) return;
    if (GATE.enabled && !unlocked()) return;
    state.lesson = l;
    state.pages = buildPages(l);
    state.weights = beatWeights(l);
    el.rTitle.textContent = l.title;
    el.rUnit.textContent = "الوحدة " + l.unit + " · الدرس " + l.num;
    el.cover.hidden = true;
    el.home.hidden = true;
    if (TEST.view) TEST.view.hidden = true;
    el.reader.hidden = false;
    el.player.hidden = false;
    store(LS.last, id);
    au.pause();
    au.removeAttribute("src");
    loadAudio(l);
    showPage(0);
    window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
  }
  function unlocked() { try { return localStorage.getItem(GATE.key) === "ok"; } catch (e) { return false; } }
  function home() {
    au.pause();
    state.lesson = null;
    el.reader.hidden = true;
    if (TEST.view) TEST.view.hidden = true;
    el.home.hidden = false;
    el.cover.hidden = false;
    el.player.hidden = true;
    renderHome();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  el.backBtn.addEventListener("click", home);
  el.startBtn.addEventListener("click", function () { var o = ordered(); if (o.length) open(o[0]); });
  el.continueBtn.addEventListener("click", function () { var id = store(LS.last); if (id && DATA.lessons[id]) open(id); });

  renderHome();
  if (!DATA.order || !DATA.order.length) {
    el.coverMeta.textContent = "المحتوى لسه بيتجهز…";
  }
  // deep link: index.html#l01 opens that lesson
  var h = (location.hash || "").replace("#", "");
  if (h && (DATA.tests || {})[h]) openTest(h);
  else if (h && DATA.lessons[h]) open(h);
})();
