(function () {
  const MAX_STRIKES = 3;
  const BUGS_PER_DAY = 5;
  const STORAGE_KEY = "dbug:v1";
  const FEEDBACK_LAST_KEY = "dbug:feedback:last";
  const FEEDBACK_COOLDOWN_MS = 30000;

  const app = document.getElementById("app");

  let dayIndex = 0;
  let puzzles = [];
  let bugIndex = 0;
  let strikes = 0;
  let marks = []; // "fed" | "esc"
  let phase = "start"; // start | playing | reveal | results
  let lastCorrect = false;
  let lastGuess = "";
  let submitCount = 0;
  let lastDebugCheck = null; // { raw, normGuess, normAnswer, isCorrect, submitCount }
  let streak = 0;
  let storageError = false;
  let resumed = false;
  let alreadyPlayed = false;
  let muted = false;
  let settings = {
    theme: "dark",
    codeSize: "m",
    zen: false,
    colourBlind: false,
    reduceMotion: "system",
  };
  let startMode = "fresh"; // fresh | resume | done
  let pendingResumeIp = null;
  let hatchInterval = null;
  let systemMediaBound = false;
  let percentileInfo = null; // { betterThan, total } | null
  let latestShareText = "";
  let latestShareBlob = null;
  let latestShareFile = null;
  let latestShareUrl = null;
  let shareCacheKeyValue = null;
  let shareMaking = false;
  let shareModalApi = null;

  let thinkingAccumSec = 0; // banked thinking time while paused
  let thinkingSegmentStart = null; // Date.now() while running; null if paused
  let timerPaused = true;
  let finalElapsedSec = null; // set when the run ends
  let timerInterval = null;

  function normalize(s) {
    return String(s)
      .trim()
      .replace(/\s+/g, "")
      .replace(/"/g, "'");
  }

  function answersMatch(guess, answer) {
    return normalize(guess) === normalize(answer);
  }

  function localDateParts(d) {
    return {
      y: d.getFullYear(),
      m: d.getMonth() + 1,
      day: d.getDate(),
    };
  }

  function parseYmd(ymd) {
    const [y, m, d] = ymd.split("-").map(Number);
    return { y, m, day: d };
  }

  /** Whole local calendar days from launchDate to today (can be negative pre-launch). */
  function daysBetween(launchYmd, today) {
    const a = parseYmd(launchYmd);
    const b = localDateParts(today);
    const utcA = Date.UTC(a.y, a.m - 1, a.day);
    const utcB = Date.UTC(b.y, b.m - 1, b.day);
    return Math.floor((utcB - utcA) / 86400000);
  }

  function positiveMod(n, len) {
    return ((n % len) + len) % len;
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function defaultStats() {
    return {
      played: 0,
      perfect: 0,
      bestStreak: 0,
      dist: [0, 0, 0, 0, 0, 0],
      bestTime: null,
    };
  }

  function normalizeStats(raw) {
    var s = Object.assign(defaultStats(), raw || {});
    if (!Array.isArray(s.dist) || s.dist.length !== 6) {
      s.dist = [0, 0, 0, 0, 0, 0];
    } else {
      s.dist = s.dist.map(function (n) {
        return Math.max(0, Number(n) || 0);
      });
    }
    s.played = Math.max(0, Number(s.played) || 0);
    s.perfect = Math.max(0, Number(s.perfect) || 0);
    s.bestStreak = Math.max(0, Number(s.bestStreak) || 0);
    if (s.bestTime != null) {
      s.bestTime = Math.max(0, Number(s.bestTime) || 0);
    } else {
      s.bestTime = null;
    }
    return s;
  }

  function defaultSettings() {
    return {
      theme: "dark", // dark | light | system
      codeSize: "m", // s | m | l
      zen: false,
      colourBlind: false,
      reduceMotion: "system", // system | on | off
    };
  }

  function normalizeSettings(raw) {
    var d = defaultSettings();
    var s = Object.assign({}, d, raw || {});
    if (["dark", "light", "system"].indexOf(s.theme) < 0) s.theme = d.theme;
    if (["s", "m", "l"].indexOf(s.codeSize) < 0) s.codeSize = d.codeSize;
    if (["system", "on", "off"].indexOf(s.reduceMotion) < 0) {
      s.reduceMotion = d.reduceMotion;
    }
    s.zen = !!s.zen;
    s.colourBlind = !!s.colourBlind;
    return s;
  }

  function defaultStorage() {
    return {
      lastPlayedDay: null,
      lastResult: null,
      streak: 0,
      inProgress: null,
      muted: false,
      stats: defaultStats(),
      settings: defaultSettings(),
    };
  }

  function systemPrefersDark() {
    try {
      return (
        typeof matchMedia === "undefined" ||
        matchMedia("(prefers-color-scheme: dark)").matches
      );
    } catch (e) {
      return true;
    }
  }

  function systemPrefersReduceMotion() {
    try {
      return (
        typeof matchMedia !== "undefined" &&
        matchMedia("(prefers-reduced-motion: reduce)").matches
      );
    } catch (e) {
      return false;
    }
  }

  function resolvedTheme() {
    if (settings.theme === "system") {
      return systemPrefersDark() ? "dark" : "light";
    }
    return settings.theme === "light" ? "light" : "dark";
  }

  function resolvedReduceMotion() {
    if (settings.reduceMotion === "on") return true;
    if (settings.reduceMotion === "off") return false;
    return systemPrefersReduceMotion();
  }

  function applySettings() {
    if (!settings) settings = defaultSettings();
    var root = document.documentElement;
    root.setAttribute("data-theme", resolvedTheme());
    root.setAttribute("data-code-size", settings.codeSize);
    root.setAttribute("data-zen", settings.zen ? "1" : "0");
    root.setAttribute("data-cb", settings.colourBlind ? "1" : "0");
    root.setAttribute("data-reduce-motion", settings.reduceMotion);
    root.classList.toggle("reduce-motion", resolvedReduceMotion());
    if (typeof DbugSound !== "undefined") DbugSound.setMuted(muted);
  }

  function saveSettings() {
    updateStorage({ muted: muted, settings: settings });
    applySettings();
  }

  function bindSystemMediaListeners() {
    if (systemMediaBound || typeof matchMedia === "undefined") return;
    systemMediaBound = true;
    try {
      var colorMq = matchMedia("(prefers-color-scheme: dark)");
      var motionMq = matchMedia("(prefers-reduced-motion: reduce)");
      var onChange = function () {
        applySettings();
      };
      if (colorMq.addEventListener) colorMq.addEventListener("change", onChange);
      else if (colorMq.addListener) colorMq.addListener(onChange);
      if (motionMq.addEventListener) motionMq.addEventListener("change", onChange);
      else if (motionMq.addListener) motionMq.addListener(onChange);
    } catch (e) {}
  }

  function sameDay(a, b) {
    return Number(a) === Number(b);
  }

  function readStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultStorage();
      const data = JSON.parse(raw);
      return Object.assign(defaultStorage(), data);
    } catch (e) {
      storageError = true;
      return defaultStorage();
    }
  }

  function writeStorage(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      const check = localStorage.getItem(STORAGE_KEY);
      if (!check) storageError = true;
    } catch (e) {
      storageError = true;
    }
  }

  function updateStorage(patch) {
    const cur = readStorage();
    writeStorage(Object.assign({}, cur, patch));
  }

  function storageBanner() {
    if (!storageError) return "";
    return (
      "<p><strong>Warning:</strong> this browser blocked saving progress. " +
      "Use Chrome/Safari at <code>http://localhost:8000</code> " +
      "(not a preview pane, and not 127.0.0.1 if you started on localhost).</p>"
    );
  }

  function strikesFromMarks(markList) {
    var esc = 0;
    for (var i = 0; i < markList.length; i++) {
      if (markList[i] === "esc") {
        esc += 1;
        if (esc >= MAX_STRIKES) return MAX_STRIKES;
      }
    }
    return esc;
  }

  function elapsedSeconds() {
    if (finalElapsedSec !== null) return finalElapsedSec;
    var total = thinkingAccumSec;
    if (thinkingSegmentStart != null) {
      total += Math.max(
        0,
        Math.floor((Date.now() - thinkingSegmentStart) / 1000)
      );
    }
    return total;
  }

  /** Spec format: 0:48, 2:14 */
  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return m + ":" + String(s).padStart(2, "0");
  }

  function updateTimerDisplay() {
    var el = document.getElementById("timer");
    if (el) el.textContent = formatTime(elapsedSeconds());
    var panel = document.querySelector(".px-panel--time");
    if (panel) panel.classList.toggle("px-panel--paused", timerPaused);
    var readout = document.querySelector(".time-readout");
    if (readout) readout.classList.toggle("time-readout--paused", timerPaused);
  }

  function ensureTimerTick() {
    if (timerInterval) return;
    timerInterval = setInterval(function () {
      updateTimerDisplay();
      if (phase === "playing" || phase === "reveal") {
        saveInProgress();
      }
    }, 1000);
  }

  function clearTimerTick() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  /** Bank current segment and pause (FEED → reveal / between bugs). */
  function pauseThinkingTimer() {
    if (thinkingSegmentStart != null) {
      thinkingAccumSec += Math.max(
        0,
        Math.floor((Date.now() - thinkingSegmentStart) / 1000)
      );
      thinkingSegmentStart = null;
    }
    timerPaused = true;
    updateTimerDisplay();
  }

  /** Resume counting while a snippet is unanswered. */
  function resumeThinkingTimer() {
    if (finalElapsedSec !== null) return;
    if (thinkingSegmentStart == null) {
      thinkingSegmentStart = Date.now();
    }
    timerPaused = false;
    ensureTimerTick();
    updateTimerDisplay();
  }

  /** Start or restore thinking time. running=false keeps it paused (e.g. mid-reveal). */
  function startThinkingTimer(fromSec, running) {
    thinkingAccumSec = Math.max(0, Number(fromSec) || 0);
    thinkingSegmentStart = null;
    finalElapsedSec = null;
    timerPaused = true;
    ensureTimerTick();
    if (running) resumeThinkingTimer();
    else updateTimerDisplay();
  }

  function stopTimer() {
    pauseThinkingTimer();
    finalElapsedSec = thinkingAccumSec;
    clearTimerTick();
    updateTimerDisplay();
  }

  function saveInProgress() {
    updateStorage({
      inProgress: {
        day: dayIndex,
        index: bugIndex,
        strikes: strikes,
        marks: marks.slice(),
        elapsed: elapsedSeconds(),
        timerPaused: timerPaused || phase === "reveal",
        phase: phase,
        lastGuess: lastGuess,
        lastCorrect: lastCorrect,
      },
    });
  }

  function clearInProgress() {
    updateStorage({ inProgress: null });
  }

  function finishRun() {
    stopTimer();
    while (marks.length < BUGS_PER_DAY) {
      marks.push("esc");
    }

    var fed = marks.filter(function (m) {
      return m === "fed";
    }).length;
    var time = elapsedSeconds();

    var store = readStorage();
    var nextStreak = 1;
    if (store.lastPlayedDay === dayIndex - 1) {
      nextStreak = (store.streak || 0) + 1;
    } else if (store.lastPlayedDay === dayIndex && store.streak) {
      nextStreak = store.streak;
    }

    var alreadyCounted =
      store.lastPlayedDay != null && sameDay(store.lastPlayedDay, dayIndex);
    var stats = normalizeStats(store.stats);
    if (!alreadyCounted) {
      stats.played += 1;
      stats.dist[fed] = (stats.dist[fed] || 0) + 1;
      if (fed === 5) {
        stats.perfect += 1;
        if (stats.bestTime == null || time < stats.bestTime) {
          stats.bestTime = time;
        }
      }
    }
    if (nextStreak > stats.bestStreak) stats.bestStreak = nextStreak;

    streak = nextStreak;
    writeStorage(
      Object.assign({}, store, {
        lastPlayedDay: dayIndex,
        lastResult: { fed: fed, marks: marks.slice(), time: time },
        streak: nextStreak,
        inProgress: null,
        muted: muted,
        stats: stats,
      })
    );

    phase = "results";
    alreadyPlayed = false;
    percentileInfo = null;
    if (typeof DbugSound !== "undefined") DbugSound.playJingle();
    render();
  }

  function fedCount() {
    return marks.filter(function (m) {
      return m === "fed";
    }).length;
  }

  /** Outer border + inner fill, both pixel-clipped (SPEC §7). */
  function pixelPanel(innerHtml, extraClass) {
    return (
      '<div class="px-panel' +
      (extraClass ? " " + extraClass : "") +
      '">' +
      '<div class="px-panel__border"></div>' +
      '<div class="px-panel__fill">' +
      innerHtml +
      "</div></div>"
    );
  }

  function progressSquares() {
    var html = '<div class="progress" aria-label="Bug progress">';
    for (var i = 0; i < BUGS_PER_DAY; i++) {
      var cls = "sq";
      var mark = marks[i];
      if (mark === "fed") cls += " sq--fed";
      else if (mark === "esc") cls += " sq--esc";
      else if (i === bugIndex && phase !== "results") cls += " sq--current";
      else cls += " sq--empty";

      var glyph = "";
      if (mark === "fed") glyph = "✓";
      else if (mark === "esc") glyph = "✕";

      html +=
        '<span class="' +
        cls +
        '" data-sq="' +
        i +
        '">' +
        glyph +
        "</span>";
    }
    html += "</div>";
    return html;
  }

  function strikeSquaresHtml() {
    var html = "";
    for (var i = 0; i < MAX_STRIKES; i++) {
      html +=
        '<span class="sq sq--strike' +
        (i < strikes ? " sq--strike-on" : "") +
        '" data-strike="' +
        i +
        '"></span>';
    }
    return html;
  }

  function hudBar() {
    var bugsInner =
      '<p class="panel-label">Bugs</p>' +
      '<p class="panel-value panel-value--fed">' +
      fedCount() +
      "/5</p>";
    var timeInner =
      '<p class="panel-label">Time</p>' +
      '<div class="time-readout' +
      (timerPaused ? " time-readout--paused" : "") +
      '">' +
      '<span class="pause-icon" aria-hidden="true"></span>' +
      '<p class="panel-value panel-value--time" id="timer">' +
      formatTime(elapsedSeconds()) +
      "</p></div>";

    return (
      '<div class="hud">' +
      pixelPanel(bugsInner, "px-panel--hud") +
      '<div class="hud-center">' +
      progressSquares() +
      '<div class="hud-center-meta">' +
      '<p class="hud-bug-label">Bug ' +
      (bugIndex + 1) +
      ' of 5<span class="hud-strikes-label"> · Strikes</span></p>' +
      '<div class="hud-strikes-inline strikes-sqs" aria-label="Strikes">' +
      strikeSquaresHtml() +
      "</div></div></div>" +
      pixelPanel(
        timeInner,
        "px-panel--hud px-panel--time" +
          (timerPaused ? " px-panel--paused" : "")
      ) +
      "</div>"
    );
  }

  function strikesRow() {
    return (
      '<div class="strikes" aria-label="Strikes">' +
      '<span class="strikes-label">Strikes</span>' +
      '<div class="strikes-sqs">' +
      strikeSquaresHtml() +
      "</div></div>"
    );
  }

  function isWideDesktop() {
    try {
      return window.matchMedia("(min-width: 900px)").matches;
    } catch (e) {
      return false;
    }
  }

  function logoHtml(scale, extraClass) {
    if (typeof DbugSprites === "undefined") {
      return '<span class="logo-fallback">DBUG</span>';
    }
    return (
      '<span class="logo-wrap' +
      (extraClass ? " " + extraClass : "") +
      '" data-scale="' +
      scale +
      '">' +
      DbugSprites.logoSvg(scale, { className: "logo-pixel" }) +
      "</span>"
    );
  }

  function headerActionsHtml() {
    return (
      '<div class="top-bar__actions">' +
      '<button type="button" id="help-btn" class="icon-btn icon-btn--pixel" aria-label="How to play" title="How to play">?</button>' +
      '<button type="button" id="stats-btn" class="icon-btn icon-btn--pixel" aria-label="Stats" title="Stats">▥</button>' +
      '<button type="button" id="settings-btn" class="icon-btn icon-btn--pixel" aria-label="Settings" title="Settings">⚙</button>' +
      "</div>"
    );
  }

  function topBarHtml() {
    if (phase === "results") {
      return (
        '<header class="top-bar top-bar--results">' +
        '<div class="top-bar__spacer" aria-hidden="true"></div>' +
        headerActionsHtml() +
        "</header>"
      );
    }
    return (
      '<header class="top-bar">' +
      '<div class="top-bar__brand">' +
      logoHtml(3, "logo-wrap--header") +
      '<span class="top-bar__day">#' +
      (dayIndex + 1) +
      "</span>" +
      "</div>" +
      headerActionsHtml() +
      "</header>"
    );
  }

  function modalShell(id, titleId, title, bodyHtml) {
    return (
      '<div id="' +
      id +
      '" class="px-modal" hidden>' +
      '<div class="px-modal__card px-clip" role="dialog" aria-modal="true" aria-labelledby="' +
      titleId +
      '">' +
      '<div class="px-modal__head">' +
      '<p id="' +
      titleId +
      '" class="label px-modal__title">' +
      title +
      "</p>" +
      '<button type="button" class="icon-btn icon-btn--pixel px-modal__x" data-modal-close aria-label="Close">✕</button>' +
      "</div>" +
      '<div class="px-modal__body">' +
      bodyHtml +
      "</div></div></div>"
    );
  }

  function helpModalHtml() {
    return modalShell(
      "help-modal",
      "help-title",
      "How to play",
      "<p>Dbug is hungry. Read the Python snippet and type exactly what it prints.</p>" +
        "<p>5 bugs a day. 3 strikes. The timer only counts thinking time (paused after you feed until the next bug). Answers are forgiving about spaces and quotes, but case still matters.</p>"
    );
  }

  function seedStatsFromLastResult(store) {
    var stats = normalizeStats(store.stats);
    if (stats.played > 0) return stats;
    if (!store.lastResult || store.lastPlayedDay == null) return stats;
    var fed = Math.max(0, Math.min(5, Number(store.lastResult.fed) || 0));
    var time =
      store.lastResult.time != null ? Number(store.lastResult.time) : null;
    stats.played = 1;
    stats.dist[fed] = 1;
    if (fed === 5) {
      stats.perfect = 1;
      if (time != null && !isNaN(time)) stats.bestTime = time;
    }
    stats.bestStreak = Math.max(stats.bestStreak, store.streak || 0);
    updateStorage({ stats: stats });
    return stats;
  }

  function computeStatsView() {
    var store = readStorage();
    var stats = seedStatsFromLastResult(store);
    if ((store.streak || 0) > stats.bestStreak) {
      stats.bestStreak = store.streak || 0;
    }
    var perfectPct =
      stats.played > 0
        ? Math.round((stats.perfect / stats.played) * 100)
        : 0;
    var todayFed = null;
    if (
      store.lastResult &&
      store.lastPlayedDay != null &&
      sameDay(store.lastPlayedDay, dayIndex)
    ) {
      todayFed = Number(store.lastResult.fed);
      if (isNaN(todayFed)) todayFed = null;
    }
    return {
      played: stats.played,
      perfectPct: perfectPct,
      streak: store.streak || 0,
      bestStreak: stats.bestStreak,
      dist: stats.dist,
      bestTime: stats.bestTime,
      todayFed: todayFed,
    };
  }

  function statsModalBodyHtml() {
    var v = computeStatsView();
    var maxDist = 1;
    var i;
    for (i = 0; i < 6; i++) {
      if (v.dist[i] > maxDist) maxDist = v.dist[i];
    }
    var bars = "";
    for (i = 0; i < 6; i++) {
      var count = v.dist[i] || 0;
      var pct = Math.round((count / maxDist) * 100);
      var today = v.todayFed === i;
      bars +=
        '<div class="stats-bar' +
        (today ? " stats-bar--today" : "") +
        '">' +
        '<span class="stats-bar__label">' +
        i +
        "</span>" +
        '<div class="stats-bar__track" role="img" aria-label="' +
        count +
        " day" +
        (count === 1 ? "" : "s") +
        " with " +
        i +
        ' bugs">' +
        '<div class="stats-bar__fill" style="width:' +
        pct +
        '%"></div>' +
        '<span class="stats-bar__count">' +
        count +
        "</span></div></div>";
    }
    var bestTimeStr =
      v.bestTime == null ? "—" : formatTime(v.bestTime);
    return (
      '<div class="stats-grid">' +
      '<div class="stats-stat"><span class="stats-stat__k">Played</span><span class="stats-stat__v">' +
      v.played +
      "</span></div>" +
      '<div class="stats-stat"><span class="stats-stat__k">Perfect %</span><span class="stats-stat__v">' +
      v.perfectPct +
      "%</span></div>" +
      '<div class="stats-stat"><span class="stats-stat__k">Streak</span><span class="stats-stat__v">' +
      v.streak +
      "</span></div>" +
      '<div class="stats-stat"><span class="stats-stat__k">Best streak</span><span class="stats-stat__v">' +
      v.bestStreak +
      "</span></div></div>" +
      '<p class="label stats-dist-label">Bugs eaten</p>' +
      '<div class="stats-bars">' +
      bars +
      "</div>" +
      '<p class="stats-best-time">Best time <strong>' +
      bestTimeStr +
      '</strong> <span class="stats-best-time__hint">(fastest 5/5)</span></p>'
    );
  }

  function statsModalHtml() {
    return modalShell(
      "stats-modal",
      "stats-title",
      "Stats",
      statsModalBodyHtml()
    );
  }

  function settingsRadio(name, value, checked, label) {
    return (
      '<label><input type="radio" name="' +
      name +
      '" value="' +
      value +
      '"' +
      (checked ? " checked" : "") +
      "> " +
      label +
      "</label>"
    );
  }

  function settingsModalBodyHtml() {
    var s = settings || defaultSettings();
    return (
      '<form class="settings-form" id="settings-form">' +
      '<fieldset class="settings-fieldset">' +
      "<legend>Sound</legend>" +
      '<div class="settings-row">' +
      '<label><input type="checkbox" id="set-sound" name="sound"' +
      (muted ? "" : " checked") +
      "> On</label></div></fieldset>" +
      '<fieldset class="settings-fieldset">' +
      "<legend>Theme</legend>" +
      '<div class="settings-row">' +
      settingsRadio("theme", "dark", s.theme === "dark", "Dark") +
      settingsRadio("theme", "light", s.theme === "light", "Light") +
      settingsRadio("theme", "system", s.theme === "system", "Match system") +
      "</div></fieldset>" +
      '<fieldset class="settings-fieldset">' +
      "<legend>Code text size</legend>" +
      '<div class="settings-row">' +
      settingsRadio("codeSize", "s", s.codeSize === "s", "S") +
      settingsRadio("codeSize", "m", s.codeSize === "m", "M") +
      settingsRadio("codeSize", "l", s.codeSize === "l", "L") +
      "</div></fieldset>" +
      '<fieldset class="settings-fieldset">' +
      "<legend>Zen mode</legend>" +
      '<div class="settings-row">' +
      '<label><input type="checkbox" id="set-zen" name="zen"' +
      (s.zen ? " checked" : "") +
      "> Hide timer on screen</label></div></fieldset>" +
      '<fieldset class="settings-fieldset">' +
      "<legend>Colour-blind mode</legend>" +
      '<div class="settings-row">' +
      '<label><input type="checkbox" id="set-cb" name="colourBlind"' +
      (s.colourBlind ? " checked" : "") +
      "> Blue / orange marks</label></div></fieldset>" +
      '<fieldset class="settings-fieldset">' +
      "<legend>Reduce motion</legend>" +
      '<div class="settings-row">' +
      settingsRadio(
        "reduceMotion",
        "system",
        s.reduceMotion === "system",
        "System"
      ) +
      settingsRadio("reduceMotion", "on", s.reduceMotion === "on", "On") +
      settingsRadio("reduceMotion", "off", s.reduceMotion === "off", "Off") +
      "</div></fieldset>" +
      '<button type="button" id="settings-reset" class="settings-reset">Reset progress</button>' +
      '<button type="button" id="settings-feedback" class="settings-feedback">Send feedback</button>' +
      '<button type="button" id="settings-about" class="settings-feedback">About</button>' +
      "</form>"
    );
  }

  function settingsModalHtml() {
    return modalShell(
      "settings-modal",
      "settings-title",
      "Settings",
      settingsModalBodyHtml()
    );
  }

  function feedbackTypeRadio(value, checked, label) {
    return (
      '<label class="feedback-type">' +
      '<input type="radio" name="fb-type" value="' +
      value +
      '"' +
      (checked ? " checked" : "") +
      "> " +
      label +
      "</label>"
    );
  }

  function feedbackModalBodyHtml(opts) {
    opts = opts || {};
    var type = opts.type || "bug";
    return (
      '<form class="feedback-form" id="feedback-form" novalidate>' +
      '<fieldset class="settings-fieldset">' +
      "<legend>Type</legend>" +
      '<div class="settings-row feedback-types" role="radiogroup" aria-label="Feedback type">' +
      feedbackTypeRadio("bug", type === "bug", "Bug") +
      feedbackTypeRadio(
        "puzzle",
        type === "puzzle",
        "Puzzle is wrong or unfair"
      ) +
      feedbackTypeRadio("idea", type === "idea", "Idea") +
      feedbackTypeRadio("other", type === "other", "Other") +
      "</div></fieldset>" +
      '<div class="feedback-field">' +
      '<label for="fb-message">Message</label>' +
      '<textarea id="fb-message" name="message" required maxlength="1000" rows="4" ' +
      'placeholder="What happened?"></textarea>' +
      "</div>" +
      '<div class="feedback-field">' +
      '<label for="fb-email">Email <span class="feedback-optional">(optional — only if you want a reply)</span></label>' +
      '<input id="fb-email" name="email" type="email" autocomplete="email" ' +
      'placeholder="you@example.com">' +
      "</div>" +
      '<div class="feedback-honeypot" aria-hidden="true">' +
      '<label for="fb-company">Company</label>' +
      '<input id="fb-company" name="company" type="text" tabindex="-1" autocomplete="off">' +
      "</div>" +
      '<p id="feedback-status" class="feedback-status" role="status" aria-live="polite" hidden></p>' +
      '<button type="submit" id="feedback-send" class="feedback-send">S E N D</button>' +
      "</form>"
    );
  }

  function feedbackModalHtml() {
    return modalShell(
      "feedback-modal",
      "feedback-title",
      "Send feedback",
      feedbackModalBodyHtml()
    );
  }

  function linkedInUrl() {
    var cfg = typeof DbugConfig !== "undefined" ? DbugConfig : null;
    return cfg && cfg.LINKEDIN_URL
      ? cfg.LINKEDIN_URL
      : "https://www.linkedin.com/in/aung-htoo-wai-466466328/";
  }

  function appVersionLabel() {
    var cfg = typeof DbugConfig !== "undefined" ? DbugConfig : null;
    var v = cfg && cfg.APP_VERSION ? String(cfg.APP_VERSION) : "1.0";
    return v.indexOf("v") === 0 ? v : "v" + v;
  }

  function creditLinkHtml(href, label) {
    return (
      '<a class="credit-link" href="' +
      escapeHtml(href) +
      '" target="_blank" rel="noopener noreferrer">' +
      label +
      "</a>"
    );
  }

  function creditFooterHtml() {
    return (
      '<p class="credit-footer">' +
      "made with 🐸 by " +
      creditLinkHtml(linkedInUrl(), "Aung Htoo Wai") +
      " · © 2026</p>"
    );
  }

  function resultsFootHtml() {
    return (
      '<div class="results-foot">' +
      '<p class="results-hatch" id="results-hatch">new bugs hatch in ' +
      formatHatchCountdown() +
      "</p>" +
      '<p class="results-foot-nav">' +
      '<button type="button" id="results-howto" class="credit-link credit-link--btn">how to play</button>' +
      "<span> · </span>" +
      '<button type="button" id="results-feedback" class="credit-link credit-link--btn">send feedback</button>' +
      "<span> · </span>" +
      '<button type="button" id="results-about" class="credit-link credit-link--btn">about</button>' +
      "<span> · </span>" +
      '<button type="button" id="results-privacy" class="credit-link credit-link--btn">privacy</button>' +
      "</p>" +
      creditFooterHtml() +
      "</div>"
    );
  }

  function aboutModalBodyHtml() {
    return (
      "<p>Dbug is a daily Python puzzle. Read the snippet, guess the output, feed the frog. Made by Aung Htoo Wai.</p>" +
      '<p class="about-links">' +
      creditLinkHtml(linkedInUrl(), "connect on LinkedIn ↗") +
      "</p>" +
      '<p class="about-links">' +
      '<button type="button" id="about-feedback" class="credit-link credit-link--btn">send feedback</button>' +
      "</p>"
    );
  }

  function aboutModalHtml() {
    return modalShell(
      "about-modal",
      "about-title",
      "About",
      aboutModalBodyHtml()
    );
  }

  function privacyModalBodyHtml() {
    return (
      "<p>Dbug keeps your streak, settings, and today's progress in your browser (localStorage). Optional anonymous daily scores and feedback are sent to our database so rankings and bug reports work.</p>" +
      "<p>We don't sell your data, show ads, or track you across other sites. Feedback email is optional and only used if you want a reply.</p>"
    );
  }

  function privacyModalHtml() {
    return modalShell(
      "privacy-modal",
      "privacy-title",
      "Privacy",
      privacyModalBodyHtml()
    );
  }

  function shareModalBodyHtml() {
    return (
      '<div class="share-modal-body">' +
      '<img id="share-modal-img" class="share-modal-image" alt="Dbug result card">' +
      '<button type="button" id="share-copy-img" class="share-btn">C O P Y  I M A G E</button>' +
      '<button type="button" id="share-download" class="share-btn share-btn--ghost">D O W N L O A D</button>' +
      '<button type="button" id="share-copy-text" class="feedback-link">copy text instead</button>' +
      '<p id="share-status" class="share-status" role="status" aria-live="polite"></p>' +
      "</div>"
    );
  }

  function shareModalHtml() {
    return modalShell(
      "share-modal",
      "share-title",
      "Share",
      shareModalBodyHtml()
    );
  }

  function modalsHtml() {
    return (
      helpModalHtml() +
      statsModalHtml() +
      settingsModalHtml() +
      aboutModalHtml() +
      privacyModalHtml() +
      feedbackModalHtml() +
      shareModalHtml()
    );
  }

  function readSettingsForm(form) {
    if (!form) return;
    var sound = form.querySelector("#set-sound");
    muted = !(sound && sound.checked);
    var theme = form.querySelector('input[name="theme"]:checked');
    var codeSize = form.querySelector('input[name="codeSize"]:checked');
    var zen = form.querySelector("#set-zen");
    var cb = form.querySelector("#set-cb");
    var reduce = form.querySelector('input[name="reduceMotion"]:checked');
    settings = normalizeSettings({
      theme: theme ? theme.value : "dark",
      codeSize: codeSize ? codeSize.value : "m",
      zen: !!(zen && zen.checked),
      colourBlind: !!(cb && cb.checked),
      reduceMotion: reduce ? reduce.value : "system",
    });
    saveSettings();
  }

  function resetProgress() {
    if (
      !window.confirm("This wipes your streak and stats. Sure?")
    ) {
      return;
    }
    writeStorage(
      Object.assign({}, defaultStorage(), {
        muted: muted,
        settings: normalizeSettings(settings),
      })
    );
    streak = 0;
    alreadyPlayed = false;
    resumed = false;
    pendingResumeIp = null;
    startMode = "fresh";
    marks = [];
    bugIndex = 0;
    strikes = 0;
    lastGuess = "";
    lastCorrect = false;
    thinkingAccumSec = 0;
    thinkingSegmentStart = null;
    timerPaused = true;
    finalElapsedSec = null;
    clearTimerTick();
    closeAllModals();
    phase = "start";
    render();
  }

  function bindSettingsControls(modal) {
    var form = modal.querySelector("#settings-form");
    if (!form) return;
    form.addEventListener("change", function () {
      readSettingsForm(form);
    });
    var resetBtn = modal.querySelector("#settings-reset");
    if (resetBtn) {
      resetBtn.addEventListener("click", function (e) {
        e.preventDefault();
        resetProgress();
      });
    }
    var fbBtn = modal.querySelector("#settings-feedback");
    if (fbBtn) {
      fbBtn.addEventListener("click", function (e) {
        e.preventDefault();
        openFeedbackModal({});
      });
    }
    var aboutBtn = modal.querySelector("#settings-about");
    if (aboutBtn) {
      aboutBtn.addEventListener("click", function (e) {
        e.preventDefault();
        openAboutModal();
      });
    }
  }

  var helpModalApi = null;
  var aboutModalApi = null;
  var privacyModalApi = null;

  function openHelpModal() {
    if (helpModalApi && helpModalApi.open) {
      helpModalApi.open();
    }
  }

  function openAboutModal() {
    if (aboutModalApi && aboutModalApi.open) {
      aboutModalApi.open();
    }
  }

  function openPrivacyModal() {
    if (privacyModalApi && privacyModalApi.open) {
      privacyModalApi.open();
    }
  }

  function bindAboutModalActions(modal) {
    var fb = modal.querySelector("#about-feedback");
    if (!fb) return;
    fb.addEventListener("click", function (e) {
      e.preventDefault();
      openFeedbackModal({});
    });
  }

  function currentPuzzleId() {
    var p = puzzles && puzzles[bugIndex];
    return p && p.id ? p.id : null;
  }

  function feedbackMeta() {
    var cfg = typeof DbugConfig !== "undefined" ? DbugConfig : null;
    return {
      theme: resolvedTheme(),
      userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "",
      screen:
        (typeof window !== "undefined" ? window.innerWidth : 0) +
        "x" +
        (typeof window !== "undefined" ? window.innerHeight : 0),
      appVersion: cfg && cfg.APP_VERSION ? String(cfg.APP_VERSION) : "1",
    };
  }

  function feedbackCooldownRemaining() {
    try {
      var last = Number(localStorage.getItem(FEEDBACK_LAST_KEY) || 0);
      if (!last) return 0;
      var left = FEEDBACK_COOLDOWN_MS - (Date.now() - last);
      return left > 0 ? left : 0;
    } catch (e) {
      return 0;
    }
  }

  function markFeedbackSent() {
    try {
      localStorage.setItem(FEEDBACK_LAST_KEY, String(Date.now()));
    } catch (e) {}
  }

  function postFeedback(payload) {
    if (typeof DbugConfig === "undefined" || !DbugConfig.SUPABASE_ANON_KEY) {
      return Promise.reject(new Error("no config"));
    }
    return fetch(supabaseUrl("feedback"), {
      method: "POST",
      headers: supabaseHeaders({ Prefer: "return=minimal" }),
      body: JSON.stringify(payload),
    }).then(function (res) {
      if (!res.ok) {
        return res.text().then(function (t) {
          throw new Error("feedback " + res.status + " " + t);
        });
      }
      return true;
    });
  }

  var feedbackCloseTimer = null;
  var feedbackOpenOpts = { type: "bug", puzzleId: null };
  var feedbackModalApi = null;

  function openFeedbackModal(opts) {
    opts = opts || {};
    feedbackOpenOpts = {
      type: opts.type || "bug",
      puzzleId:
        opts.puzzleId != null ? opts.puzzleId : currentPuzzleId(),
    };
    if (feedbackModalApi && feedbackModalApi.open) {
      feedbackModalApi.open();
    }
  }

  var activeModalKeyHandler = null;

  function closeAllModals() {
    if (feedbackCloseTimer) {
      clearTimeout(feedbackCloseTimer);
      feedbackCloseTimer = null;
    }
    var nodes = document.querySelectorAll(".px-modal");
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].hidden = true;
    }
    if (activeModalKeyHandler) {
      document.removeEventListener("keydown", activeModalKeyHandler, true);
      activeModalKeyHandler = null;
    }
  }

  function bindPixelModal(modalId, openBtnId) {
    var modal = document.getElementById(modalId);
    var openBtn = openBtnId ? document.getElementById(openBtnId) : null;
    if (!modal) return null;
    if (openBtnId && !openBtn) return null;

    var card = modal.querySelector(".px-modal__card");
    var lastFocus = null;

    function focusable() {
      return Array.prototype.slice
        .call(
          modal.querySelectorAll(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        )
        .filter(function (el) {
          if (el.closest && el.closest(".feedback-honeypot")) return false;
          return el.offsetParent !== null || el === document.activeElement;
        });
    }

    function onKey(e) {
      if (modal.hidden) return;
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }
      if (e.key !== "Tab") return;
      var nodes = focusable();
      if (!nodes.length) {
        e.preventDefault();
        return;
      }
      var first = nodes[0];
      var last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    function open() {
      if (feedbackCloseTimer) {
        clearTimeout(feedbackCloseTimer);
        feedbackCloseTimer = null;
      }
      closeAllModals();
      lastFocus = document.activeElement;
      var body = modal.querySelector(".px-modal__body");
      if (modalId === "stats-modal" && body) {
        body.innerHTML = statsModalBodyHtml();
      }
      if (modalId === "settings-modal" && body) {
        body.innerHTML = settingsModalBodyHtml();
        bindSettingsControls(modal);
      }
      if (modalId === "feedback-modal" && body) {
        body.innerHTML = feedbackModalBodyHtml(feedbackOpenOpts);
        bindFeedbackForm(modal);
      }
      if (modalId === "share-modal" && body) {
        body.innerHTML = shareModalBodyHtml();
        var img = body.querySelector("#share-modal-img");
        if (img && latestShareUrl) img.src = latestShareUrl;
        bindShareModalActions(modal);
      }
      if (modalId === "about-modal" && body) {
        body.innerHTML = aboutModalBodyHtml();
        bindAboutModalActions(modal);
      }
      modal.hidden = false;
      activeModalKeyHandler = onKey;
      document.addEventListener("keydown", onKey, true);
      var nodes = focusable();
      if (modalId === "feedback-modal") {
        var msg = modal.querySelector("#fb-message");
        if (msg) msg.focus();
        else if (nodes.length) nodes[0].focus();
      } else {
        var xBtn = modal.querySelector("[data-modal-close]");
        if (xBtn) xBtn.focus();
        else if (nodes.length) nodes[0].focus();
      }
    }

    function close() {
      if (feedbackCloseTimer) {
        clearTimeout(feedbackCloseTimer);
        feedbackCloseTimer = null;
      }
      modal.hidden = true;
      if (activeModalKeyHandler === onKey) {
        document.removeEventListener("keydown", onKey, true);
        activeModalKeyHandler = null;
      }
      if (lastFocus && typeof lastFocus.focus === "function") {
        try {
          lastFocus.focus();
        } catch (err) {}
      }
    }

    if (openBtn) {
      openBtn.addEventListener("click", function (e) {
        e.preventDefault();
        open();
      });
    }

    modal.addEventListener("click", function (e) {
      if (e.target === modal) close();
    });

    var closers = modal.querySelectorAll("[data-modal-close]");
    for (var i = 0; i < closers.length; i++) {
      closers[i].addEventListener("click", function (e) {
        e.preventDefault();
        close();
      });
    }

    if (card) {
      card.addEventListener("click", function (e) {
        e.stopPropagation();
      });
    }

    return { open: open, close: close, modal: modal };
  }

  function setFeedbackStatus(modal, text, kind) {
    var status = modal.querySelector("#feedback-status");
    if (!status) return;
    if (!text) {
      status.hidden = true;
      status.textContent = "";
      status.className = "feedback-status";
      return;
    }
    status.hidden = false;
    status.textContent = text;
    status.className =
      "feedback-status" + (kind ? " feedback-status--" + kind : "");
  }

  function bindFeedbackForm(modal) {
    var form = modal.querySelector("#feedback-form");
    if (!form) return;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var sendBtn = modal.querySelector("#feedback-send");
      var messageEl = modal.querySelector("#fb-message");
      var emailEl = modal.querySelector("#fb-email");
      var honeyEl = modal.querySelector("#fb-company");
      var typeEl = modal.querySelector('input[name="fb-type"]:checked');
      var message = messageEl ? String(messageEl.value || "").trim() : "";
      if (!message) {
        setFeedbackStatus(modal, "message is required", "error");
        if (messageEl) messageEl.focus();
        return;
      }
      if (message.length > 1000) {
        setFeedbackStatus(modal, "message is too long", "error");
        return;
      }
      if (feedbackCooldownRemaining() > 0) {
        setFeedbackStatus(
          modal,
          "couldn't send — try again later",
          "error"
        );
        return;
      }

      var type = typeEl ? typeEl.value : "other";
      var email = emailEl ? String(emailEl.value || "").trim() : "";
      var honey = honeyEl ? String(honeyEl.value || "").trim() : "";

      function succeed() {
        markFeedbackSent();
        setFeedbackStatus(modal, "thanks! dbug is on it 🐸", "ok");
        if (sendBtn) {
          sendBtn.disabled = true;
          sendBtn.textContent = "S E N D";
        }
        feedbackCloseTimer = setTimeout(function () {
          feedbackCloseTimer = null;
          if (feedbackModalApi && feedbackModalApi.close) {
            feedbackModalApi.close();
          }
        }, 2000);
      }

      if (sendBtn) {
        sendBtn.disabled = true;
        sendBtn.textContent = "S E N D I N G…";
      }
      setFeedbackStatus(modal, "", "");

      // Honeypot filled → pretend success, do not POST
      if (honey) {
        succeed();
        return;
      }

      var payload = {
        type: type,
        message: message,
        day: dayIndex,
        meta: feedbackMeta(),
      };
      if (feedbackOpenOpts.puzzleId) {
        payload.puzzle_id = feedbackOpenOpts.puzzleId;
      }
      if (email) payload.email = email;

      postFeedback(payload)
        .then(function () {
          succeed();
        })
        .catch(function () {
          if (sendBtn) {
            sendBtn.disabled = false;
            sendBtn.textContent = "S E N D";
          }
          setFeedbackStatus(
            modal,
            "couldn't send — try again later",
            "error"
          );
        });
    });
  }

  function bindHeaderChrome() {
    helpModalApi = bindPixelModal("help-modal", "help-btn");
    bindPixelModal("stats-modal", "stats-btn");
    bindPixelModal("settings-modal", "settings-btn");
    aboutModalApi = bindPixelModal("about-modal", null);
    privacyModalApi = bindPixelModal("privacy-modal", null);
    feedbackModalApi = bindPixelModal("feedback-modal", null);
    shareModalApi = bindPixelModal("share-modal", null);
  }

  function bindFeedbackTriggers() {
    var resultsLink = document.getElementById("results-feedback");
    if (resultsLink) {
      resultsLink.addEventListener("click", function (e) {
        e.preventDefault();
        openFeedbackModal({});
      });
    }
    var reportBtn = document.getElementById("report-puzzle");
    if (reportBtn) {
      reportBtn.addEventListener("click", function (e) {
        e.preventDefault();
        openFeedbackModal({
          type: "puzzle",
          puzzleId: currentPuzzleId(),
        });
      });
    }
    var howto = document.getElementById("results-howto");
    if (howto) {
      howto.addEventListener("click", function (e) {
        e.preventDefault();
        openHelpModal();
      });
    }
    var about = document.getElementById("results-about");
    if (about) {
      about.addEventListener("click", function (e) {
        e.preventDefault();
        openAboutModal();
      });
    }
    var privacy = document.getElementById("results-privacy");
    if (privacy) {
      privacy.addEventListener("click", function (e) {
        e.preventDefault();
        openPrivacyModal();
      });
    }
  }

  function shell(skyInner, pondInner) {
    var wide = isWideDesktop();
    var fauna =
      typeof DbugSprites !== "undefined"
        ? DbugSprites.faunaHtml({
            wide: wide,
            tier: currentTier(),
            showTier: phase !== "results",
          })
        : "";
    var fixedBg =
      phase === "results"
        ? '<div class="pond-bg-fixed" aria-hidden="true"></div>'
        : "";
    return (
      storageBanner() +
      fixedBg +
      topBarHtml() +
      '<div class="sky">' +
      skyInner +
      "</div>" +
      '<div class="pond">' +
      fauna +
      '<div class="pond-flow">' +
      pondInner +
      "</div></div>" +
      modalsHtml()
    );
  }

  function spriteMood() {
    if (phase === "reveal" && !lastCorrect) return "sad";
    return "happy";
  }

  function currentTier() {
    var p = puzzles[bugIndex];
    return p && p.tier ? p.tier : "easy";
  }

  function codePanelHtml(puzzle, index) {
    var tier = puzzle.tier || "easy";
    var chip =
      typeof DbugSprites !== "undefined"
        ? DbugSprites.tierChipLabel(tier)
        : tier.toUpperCase();
    var num = String(index + 1).padStart(2, "0");
    return (
      '<div class="code-panel">' +
      '<div class="code-panel__head">' +
      '<span class="snippet-label">Snippet ' +
      num +
      "</span>" +
      '<span class="tier-chip tier-chip--' +
      escapeHtml(tier) +
      '">' +
      escapeHtml(chip) +
      "</span></div>" +
      '<pre id="snippet" class="code-card">' +
      escapeHtml(puzzle.code) +
      "</pre></div>"
    );
  }

  /** Whole-number pixel scales for results, keyed by viewport height. */
  function resultsScaleBucket() {
    var h = window.innerHeight || 900;
    if (h < 700) return "s";
    if (h < 820) return "m";
    return "l";
  }

  function resultsScales() {
    var b = resultsScaleBucket();
    if (b === "s") {
      return { logo: 5, frogFat: 5, frogNorm: 5, padFat: 5, padNorm: 5 };
    }
    if (b === "m") {
      return { logo: 6, frogFat: 5, frogNorm: 5, padFat: 5, padNorm: 5 };
    }
    return { logo: 8, frogFat: 7, frogNorm: 6, padFat: 6, padNorm: 5 };
  }

  function spriteSlot(opts) {
    opts = opts || {};
    var wide = isWideDesktop();
    var sceneOpts = {
      wide: wide,
      results: phase === "results" || !!opts.results,
    };
    if (phase === "results" || opts.results) {
      var rs = resultsScales();
      var fat = opts.fat != null ? !!opts.fat : true;
      sceneOpts.fat = fat;
      sceneOpts.frogScale = fat ? rs.frogFat : rs.frogNorm;
      sceneOpts.padScale = fat ? rs.padFat : rs.padNorm;
    } else if (opts.fat != null) {
      sceneOpts.fat = !!opts.fat;
      sceneOpts.frogScale = opts.fat ? (wide ? 10 : 8) : wide ? 7 : 5;
      sceneOpts.padScale = opts.fat ? (wide ? 9 : 7) : wide ? 7 : 5;
    } else if (wide) {
      sceneOpts.fat = true;
      sceneOpts.frogScale = 8;
      sceneOpts.padScale = 8;
    } else {
      /* Phone in-game: compact 5× frog */
      sceneOpts.fat = false;
      sceneOpts.frogScale = 5;
      sceneOpts.padScale = 5;
    }
    var inner =
      typeof DbugSprites !== "undefined"
        ? DbugSprites.pondScene(spriteMood(), sceneOpts)
        : "";
    var slotCls = "sprite-slot";
    if (wide && phase !== "results") slotCls += " sprite-slot--wide";
    if (phase === "results" || opts.results) slotCls += " sprite-slot--results";
    if (sceneOpts.fat) slotCls += " sprite-slot--fat";
    return (
      '<div class="' +
      slotCls +
      '" aria-hidden="true">' +
      inner +
      "</div>"
    );
  }

  function debugEnabled() {
    try {
      return /(?:\?|&)debug=1(?:&|$)/.test(location.search || "");
    } catch (e) {
      return false;
    }
  }

  function debugHudHtml() {
    if (!debugEnabled() || !lastDebugCheck) return "";
    var d = lastDebugCheck;
    return (
      '<pre id="debug-hud" class="debug-hud" aria-live="polite">' +
      "raw: " +
      escapeHtml(d.raw) +
      "\nnorm in: " +
      escapeHtml(d.normGuess) +
      "\nnorm ans: " +
      escapeHtml(d.normAnswer) +
      "\nisCorrect: " +
      String(d.isCorrect) +
      "\nsubmit #: " +
      d.submitCount +
      "\nbranch: " +
      (d.isCorrect ? "catch" : "miss") +
      "\nstrikes: " +
      strikes +
      "</pre>"
    );
  }

  function playRevealFx(correct) {
    // Branch ONLY on the boolean captured at submit (never re-check the DOM input)
    var isCorrect = correct === true;
    console.log(
      "[dbug fx] branch:",
      isCorrect ? "catch" : "miss",
      "| strikes:",
      strikes,
      "| lastCorrect:",
      lastCorrect
    );
    if (typeof DbugSound !== "undefined") {
      if (isCorrect) DbugSound.playCorrect();
      else DbugSound.playWrong();
    }
    if (typeof DbugSprites === "undefined") return;
    if (isCorrect === true) {
      DbugSprites.playCorrectFx({ bugIndex: bugIndex });
      return;
    }
    // Miss: playWrongFx only — must not create tongue beams
    DbugSprites.playWrongFx(app, {
      strikeIndex: Math.max(0, strikes - 1),
    });
  }

  function siteUrl() {
    var path = location.pathname.replace(/index\.html$/, "");
    if (!path.endsWith("/")) path += "/";
    return location.origin + path;
  }

  function supabaseHeaders(extra) {
    var cfg = typeof DbugConfig !== "undefined" ? DbugConfig : null;
    var key = cfg && cfg.SUPABASE_ANON_KEY ? cfg.SUPABASE_ANON_KEY : "";
    var headers = {
      apikey: key,
      Authorization: "Bearer " + key,
      "Content-Type": "application/json",
    };
    if (extra) {
      for (var k in extra) {
        if (Object.prototype.hasOwnProperty.call(extra, k)) {
          headers[k] = extra[k];
        }
      }
    }
    return headers;
  }

  function supabaseUrl(path) {
    var cfg = typeof DbugConfig !== "undefined" ? DbugConfig : null;
    var base =
      cfg && cfg.SUPABASE_URL
        ? cfg.SUPABASE_URL
        : "https://lsvginqfuejcpqfdccjl.supabase.co/rest/v1/";
    if (base.charAt(base.length - 1) !== "/") base += "/";
    return base + path.replace(/^\//, "");
  }

  function submittedGuardKey(day) {
    return "dbug:submitted:" + day;
  }

  function hasSubmittedResult(day) {
    try {
      return !!localStorage.getItem(submittedGuardKey(day));
    } catch (e) {
      return false;
    }
  }

  function markSubmittedResult(day) {
    try {
      localStorage.setItem(submittedGuardKey(day), "1");
    } catch (e) {}
  }

  /** POST results once per day. Resolves true if inserted, false if skipped. */
  function submitResultIfNeeded(day, fed, timeSeconds) {
    if (hasSubmittedResult(day)) {
      return Promise.resolve(false);
    }
    if (typeof DbugConfig === "undefined" || !DbugConfig.SUPABASE_ANON_KEY) {
      return Promise.reject(new Error("no config"));
    }
    return fetch(supabaseUrl("results"), {
      method: "POST",
      headers: supabaseHeaders({ Prefer: "return=minimal" }),
      body: JSON.stringify({
        day: day,
        fed: fed,
        time_seconds: timeSeconds,
      }),
    }).then(function (res) {
      if (!res.ok) {
        return res.text().then(function (t) {
          throw new Error("submit " + res.status + " " + t);
        });
      }
      markSubmittedResult(day);
      return true;
    });
  }

  /** RPC percentile → { betterThan, total } or null */
  function fetchPercentile(day, fed, timeSeconds) {
    if (typeof DbugConfig === "undefined" || !DbugConfig.SUPABASE_ANON_KEY) {
      return Promise.reject(new Error("no config"));
    }
    return fetch(supabaseUrl("rpc/percentile"), {
      method: "POST",
      headers: supabaseHeaders(),
      body: JSON.stringify({
        p_day: day,
        p_fed: fed,
        p_time: timeSeconds,
      }),
    }).then(function (res) {
      if (!res.ok) {
        return res.text().then(function (t) {
          throw new Error("percentile " + res.status + " " + t);
        });
      }
      return res.json();
    }).then(function (data) {
      var row = Array.isArray(data) ? data[0] : data;
      if (!row || row.better_than == null || row.total == null) return null;
      return {
        betterThan: Number(row.better_than),
        total: Number(row.total),
      };
    });
  }

  function percentileLineText() {
    if (!percentileInfo || isNaN(percentileInfo.total)) return "";
    if (percentileInfo.total < 20) {
      return "early bird 🐸 — check back later";
    }
    return (
      "better than " +
      percentileInfo.betterThan +
      "% of players today"
    );
  }

  function shareTrophyPart() {
    if (
      !percentileInfo ||
      isNaN(percentileInfo.total) ||
      percentileInfo.total < 20 ||
      isNaN(percentileInfo.betterThan)
    ) {
      return "";
    }
    var top = Math.max(0, Math.min(100, 100 - percentileInfo.betterThan));
    return " · 🏆 top " + top + "%";
  }

  function buildShareText() {
    var fed = marks.filter(function (m) {
      return m === "fed";
    }).length;
    var fedIcon = settings && settings.colourBlind ? "🟦" : "🪲";
    var escIcon = settings && settings.colourBlind ? "🟧" : "❌";
    var bugs = marks
      .map(function (m) {
        return m === "fed" ? fedIcon : escIcon;
      })
      .join("");
    var timePart =
      settings && settings.zen ? "zen" : formatTime(elapsedSeconds());
    return (
      "🐸 Dbug #" +
      (dayIndex + 1) +
      " · " +
      fed +
      "/5\n" +
      bugs +
      " · ⏱️ " +
      timePart +
      shareTrophyPart() +
      "\n" +
      siteUrl()
    );
  }

  function applyPercentileToResultsUI() {
    if (phase !== "results") return;
    var line = document.getElementById("percentile-line");
    var text = percentileLineText();
    if (line) {
      if (text) {
        line.hidden = false;
        line.textContent = text;
      } else {
        line.hidden = true;
        line.textContent = "";
      }
    }
    latestShareText = buildShareText();
    // Cache stays until SHARE; rebuilt only if percentile key changed.
  }

  function revokeShareUrl() {
    if (latestShareUrl) {
      try {
        URL.revokeObjectURL(latestShareUrl);
      } catch (e) {}
      latestShareUrl = null;
    }
  }

  function shareCaptionText() {
    return (
      "Dbug #" +
      (dayIndex + 1) +
      " · " +
      fedCount() +
      "/5 — " +
      siteUrl()
    );
  }

  function currentShareCacheKey() {
    var p = percentileInfo;
    return (
      (p && !isNaN(p.betterThan) ? p.betterThan : "x") +
      ":" +
      (p && !isNaN(p.total) ? p.total : "x")
    );
  }

  function shareOptsForRender() {
    return {
      dayIndex: dayIndex,
      fed: fedCount(),
      marks: marks,
      puzzles: puzzles,
      strikes: strikes,
      timeSeconds: elapsedSeconds(),
      zen: !!(settings && settings.zen),
      colourBlind: !!(settings && settings.colourBlind),
      percentile: percentileInfo,
      url: siteUrl(),
    };
  }

  function getOrBuildShareImage() {
    latestShareText = buildShareText();
    var key = currentShareCacheKey();
    if (
      latestShareBlob &&
      latestShareFile &&
      shareCacheKeyValue === key
    ) {
      return Promise.resolve({
        blob: latestShareBlob,
        file: latestShareFile,
      });
    }
    if (typeof DbugShare === "undefined") {
      return Promise.reject(new Error("no share module"));
    }
    return DbugShare.renderShareImage(shareOptsForRender()).then(
      function (pack) {
        latestShareBlob = pack.blob;
        latestShareFile = pack.file;
        shareCacheKeyValue = key;
        return pack;
      }
    );
  }

  function bindShareModalActions(modal) {
    var copyImgBtn = modal.querySelector("#share-copy-img");
    var dlBtn = modal.querySelector("#share-download");
    var copyTextBtn = modal.querySelector("#share-copy-text");
    var status = modal.querySelector("#share-status");

    function flashStatus(msg) {
      if (!status) return;
      status.textContent = msg || "";
      if (!msg) return;
      setTimeout(function () {
        if (status.textContent === msg) status.textContent = "";
      }, 2000);
    }

    if (copyImgBtn) {
      copyImgBtn.addEventListener("click", function () {
        copyShareImage().then(function (ok) {
          flashStatus(ok ? "C O P I E D  ✓" : "Couldn't copy image");
          if (ok) {
            copyImgBtn.textContent = "C O P I E D  ✓";
            setTimeout(function () {
              copyImgBtn.textContent = "C O P Y  I M A G E";
            }, 2000);
          }
        });
      });
    }
    if (dlBtn) {
      dlBtn.addEventListener("click", function () {
        downloadShareImage();
      });
    }
    if (copyTextBtn) {
      copyTextBtn.addEventListener("click", function () {
        copyShareText(latestShareText || buildShareText());
      });
    }
  }

  function openShareDesktopPopup() {
    if (!latestShareBlob) return;
    revokeShareUrl();
    latestShareUrl = URL.createObjectURL(latestShareBlob);
    if (shareModalApi && shareModalApi.open) {
      shareModalApi.open();
    }
  }

  function wireShareButton() {
    var shareBtn = document.getElementById("share-btn");
    if (!shareBtn) return;
    shareBtn.addEventListener("click", function () {
      if (shareMaking) return;
      shareMaking = true;
      shareBtn.disabled = true;
      shareBtn.textContent = "M A K I N G…";
      getOrBuildShareImage()
        .then(function (pack) {
          var can =
            typeof DbugShare !== "undefined" &&
            DbugShare.canShareFile(pack.file);
          if (can) {
            return navigator
              .share({
                files: [pack.file],
                text: shareCaptionText(),
              })
              .catch(function (err) {
                if (err && err.name === "AbortError") return;
                openShareDesktopPopup();
              });
          }
          openShareDesktopPopup();
        })
        .catch(function () {
          shareBtn.textContent = "S H A R E";
          var status = document.getElementById("share-btn-status");
          if (status) status.textContent = "Couldn't make image";
        })
        .then(function () {
          shareMaking = false;
          shareBtn.disabled = false;
          shareBtn.textContent = "S H A R E";
        });
    });
  }

  function copyShareImage() {
    if (!latestShareBlob) return Promise.resolve(false);
    if (
      navigator.clipboard &&
      window.ClipboardItem &&
      navigator.clipboard.write
    ) {
      try {
        var item = new ClipboardItem({
          "image/png": Promise.resolve(latestShareBlob),
        });
        return navigator.clipboard.write([item]).then(
          function () {
            return true;
          },
          function () {
            return false;
          }
        );
      } catch (e) {
        return Promise.resolve(false);
      }
    }
    return Promise.resolve(false);
  }

  function downloadShareImage() {
    if (!latestShareBlob) return;
    var a = document.createElement("a");
    var url = URL.createObjectURL(latestShareBlob);
    a.href = url;
    a.download = "dbug-" + (dayIndex + 1) + ".png";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () {
      try {
        URL.revokeObjectURL(url);
      } catch (e) {}
    }, 1000);
  }

  /**
   * Submit today's result at most once, then (re)fetch percentile.
   * Failures are silent — results UI stays usable offline.
   */
  function refreshPercentile() {
    var fed = fedCount();
    var time = elapsedSeconds();
    var day = dayIndex;

    submitResultIfNeeded(day, fed, time)
      .catch(function () {
        /* insert failed — still try percentile */
      })
      .then(function () {
        return fetchPercentile(day, fed, time);
      })
      .then(function (info) {
        percentileInfo = info;
        applyPercentileToResultsUI();
      })
      .catch(function () {
        percentileInfo = null;
        applyPercentileToResultsUI();
      });
  }

  function clearHatchTick() {
    if (hatchInterval) {
      clearInterval(hatchInterval);
      hatchInterval = null;
    }
  }

  function msUntilLocalMidnight() {
    var now = new Date();
    var next = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
      0,
      0,
      0,
      0
    );
    return Math.max(0, next.getTime() - now.getTime());
  }

  function formatHatchCountdown() {
    var s = Math.floor(msUntilLocalMidnight() / 1000);
    var h = Math.floor(s / 3600);
    var m = Math.floor((s % 3600) / 60);
    var sec = s % 60;
    function pad(n) {
      return n < 10 ? "0" + n : String(n);
    }
    return pad(h) + ":" + pad(m) + ":" + pad(sec);
  }

  function setAppMode(mode) {
    document.body.classList.toggle("body--start", mode === "start");
    document.body.classList.toggle("body--results", mode === "results");
    document.body.classList.toggle("body--game", mode === "game");
    app.classList.toggle("app--start", mode === "start");
    app.classList.toggle("app--results", mode === "results");
    app.classList.toggle("app--game", mode === "game");
  }

  function startResultsHatchTick() {
    clearHatchTick();
    hatchInterval = setInterval(function () {
      var el = document.getElementById("results-hatch");
      if (el) {
        el.textContent =
          "new bugs hatch in " + formatHatchCountdown();
      }
    }, 1000);
  }

  function leaveStartScreen(then) {
    clearHatchTick();
    if (typeof DbugSprites !== "undefined") {
      DbugSprites.stopIdle();
      DbugSprites.stopFireflyLife();
    }
    var screen = document.querySelector(".start-screen");
    var reduce =
      typeof DbugSprites !== "undefined" &&
      DbugSprites.prefersReducedMotion();
    if (!screen) {
      then();
      return;
    }
    screen.classList.add("start-screen--leaving");
    setTimeout(then, reduce ? 200 : 500);
  }

  function renderStart() {
    setAppMode("start");
    clearHatchTick();
    var wide = isWideDesktop();
    var scene =
      typeof DbugSprites !== "undefined"
        ? DbugSprites.startSceneHtml({ wide: wide })
        : "";
    var cta;
    if (startMode === "done") {
      cta =
        '<button type="button" id="start-begin" class="start-begin">SEE TODAY\'S RESULTS</button>' +
        '<p class="start-hatch" id="start-hatch">new bugs hatch in ' +
        formatHatchCountdown() +
        "</p>";
    } else {
      cta =
        '<button type="button" id="start-begin" class="start-begin">BEGIN ▶</button>';
    }

    app.innerHTML =
      storageBanner() +
      '<div class="start-screen">' +
      '<div class="start-chrome">' +
      headerActionsHtml() +
      "</div>" +
      scene +
      '<div class="start-top">' +
      '<div class="start-logo">' +
      logoHtml(wide ? 14 : 10, "logo-wrap--start") +
      "</div>" +
      '<p class="start-tagline">a  daily  python  bug  hunt</p>' +
      "</div>" +
      '<div class="start-bottom">' +
      '<p class="start-meta">BUGS #' +
      (dayIndex + 1) +
      " · STREAK " +
      streak +
      "</p>" +
      cta +
      '<p class="start-rules">5 bugs · 3 strikes · how fast can you think?</p>' +
      creditFooterHtml() +
      "</div></div>" +
      modalsHtml();

    bindHeaderChrome();

    var btn = document.getElementById("start-begin");
    if (btn) {
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        if (typeof DbugSound !== "undefined") DbugSound.unlock();
        if (startMode === "done") {
          leaveStartScreen(function () {
            var store = readStorage();
            loadFinishedResult(store);
          });
          return;
        }
        leaveStartScreen(function () {
          if (startMode === "resume" && pendingResumeIp) {
            resumeInProgress(pendingResumeIp);
            pendingResumeIp = null;
          } else {
            beginNewRun();
          }
        });
      });
    }

    if (startMode === "done") {
      hatchInterval = setInterval(function () {
        var el = document.getElementById("start-hatch");
        if (el) {
          el.textContent =
            "new bugs hatch in " + formatHatchCountdown();
        }
      }, 1000);
    }

    if (typeof DbugSprites !== "undefined") {
      DbugSprites.startEyeTracking();
      DbugSprites.startIdle();
      DbugSprites.startFireflyLife();
    }
  }

  function render() {
    if (typeof DbugSprites !== "undefined") {
      DbugSprites.stopIdle();
      DbugSprites.stopEyeTracking();
      DbugSprites.stopFireflyLife();
    }
    clearHatchTick();
    closeAllModals();
    if (phase === "start") {
      renderStart();
      return;
    }
    if (phase === "results") {
      setAppMode("results");
      renderResults();
    } else {
      setAppMode("game");
      if (phase === "reveal") {
        renderReveal();
      } else {
        renderPlaying();
      }
    }
    bindHeaderChrome();
    bindFeedbackTriggers();
    if (typeof DbugSprites === "undefined") return;
    if (phase === "results") return;
    DbugSprites.startEyeTracking();
    if (phase === "playing") DbugSprites.startIdle();
  }

  function renderPlaying() {
    const puzzle = puzzles[bugIndex];

    app.innerHTML = shell(
      hudBar(),
      strikesRow() +
        '<div class="pond-ui">' +
        (resumed ? "<p><em>Resumed your run.</em></p>" : "") +
        '<p class="tagline play-tagline">· dbug ran this. what came out? ·</p>' +
        codePanelHtml(puzzle, bugIndex) +
        "</div>" +
        spriteSlot() +
        '<div class="pond-ui pond-ui--answer">' +
        '<div class="answer-block">' +
        '<label for="answer">Your answer</label>' +
        '<div class="answer-row">' +
        '<input id="answer" type="text" inputmode="text" enterkeyhint="done" ' +
        'autocomplete="off" autocapitalize="off" autocorrect="off" ' +
        'spellcheck="false" autofocus>' +
        '<button id="submit" type="button">Feed Dbug ▶</button>' +
        "</div>" +
        '<p class="enter-hint">press enter to feed</p>' +
        "</div>" +
        '<p class="tagline footer-day">dbug #' +
        (dayIndex + 1) +
        "</p>" +
        creditFooterHtml() +
        "</div>"
    );

    const input = document.getElementById("answer");
    const submit = document.getElementById("submit");

    function onSubmit() {
      submitAnswer(input.value);
    }

    submit.addEventListener("click", onSubmit);
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter") onSubmit();
    });
    input.addEventListener("focus", function () {
      setTimeout(function () {
        try {
          input.scrollIntoView({
            block: "center",
            inline: "nearest",
            behavior: "smooth",
          });
        } catch (err) {
          input.scrollIntoView(true);
        }
        if (submit) {
          try {
            submit.scrollIntoView({
              block: "nearest",
              inline: "nearest",
              behavior: "smooth",
            });
          } catch (err2) {}
        }
      }, 320);
    });
    if (debugEnabled()) {
      var playPond = document.querySelector(".pond-flow") || app;
      playPond.insertAdjacentHTML("afterbegin", debugHudHtml());
    }
    input.focus();
  }

  function submitAnswer(guess) {
    const puzzle = puzzles[bugIndex];
    lastGuess = guess;
    var raw = String(guess == null ? "" : guess);
    var normGuess = normalize(raw);
    var normAnswer = normalize(puzzle.answer);
    // Store boolean once — animations must branch on this, not re-read the input
    lastCorrect = normGuess === normAnswer;
    submitCount += 1;
    lastDebugCheck = {
      raw: raw,
      normGuess: normGuess,
      normAnswer: normAnswer,
      isCorrect: lastCorrect,
      submitCount: submitCount,
    };
    console.log("[dbug check]", {
      normalizedGuess: normGuess,
      normalizedAnswer: normAnswer,
      correct: lastCorrect,
      rawGuess: raw,
      rawAnswer: String(puzzle.answer),
      submitCount: submitCount,
    });

    // Stop thinking time at FEED (covers animation + explanation)
    pauseThinkingTimer();

    if (lastCorrect) {
      marks.push("fed");
    } else {
      marks.push("esc");
      strikes += 1; // strike counter DOES go up on wrong
    }

    phase = "reveal";
    saveInProgress();
    render();
  }

  function renderReveal() {
    const puzzle = puzzles[bugIndex];
    const outcome = lastCorrect
      ? "<p><strong>Fed!</strong></p>"
      : '<p><strong style="color:var(--strike-text)">Bug escaped.</strong></p>';

    app.innerHTML = shell(
      hudBar(),
      strikesRow() +
        '<div class="pond-ui">' +
        (resumed ? "<p><em>Resumed your run.</em></p>" : "") +
        codePanelHtml(puzzle, bugIndex) +
        outcome +
        "<p>You: <code>" +
        escapeHtml(lastGuess) +
        "</code>" +
        (lastCorrect ? "" : " (wrong)") +
        "</p>" +
        "<p>Answer: <code>" +
        escapeHtml(puzzle.answer) +
        "</code></p>" +
        "<p><strong>Why:</strong> " +
        escapeHtml(puzzle.explanation) +
        "</p>" +
        '<button id="next" type="button">Next bug ▶</button>' +
        '<p class="feedback-inline">' +
        '<button type="button" id="report-puzzle" class="feedback-link">⚑ report this puzzle</button>' +
        "</p>" +
        "</div>" +
        spriteSlot()
    );

    document.getElementById("next").addEventListener("click", nextBug);
    if (debugEnabled()) {
      var revealPond = document.querySelector(".pond-flow") || app;
      revealPond.insertAdjacentHTML("afterbegin", debugHudHtml());
    }
    // Branch on the check result captured at submit time (explicit boolean).
    playRevealFx(lastCorrect === true);
  }

  function nextBug() {
    const runOver =
      strikes >= MAX_STRIKES || marks.length >= BUGS_PER_DAY;

    if (runOver) {
      finishRun();
      return;
    }

    bugIndex += 1;
    phase = "playing";
    lastGuess = "";
    lastCorrect = false;
    resumeThinkingTimer();
    saveInProgress();
    render();
  }

  function resultsStatsPanelHtml() {
    var timeStr =
      settings && settings.zen ? "ZEN" : formatTime(elapsedSeconds());
    return (
      '<div class="results-stats" role="group" aria-label="Run stats">' +
      '<div class="results-stat">' +
      '<span class="results-stat__k">T I M E</span>' +
      '<span class="results-stat__v results-stat__v--time">' +
      escapeHtml(timeStr) +
      "</span></div>" +
      '<div class="results-stat">' +
      '<span class="results-stat__k">S T R E A K</span>' +
      '<span class="results-stat__v results-stat__v--streak">' +
      streak +
      "</span></div>" +
      '<div class="results-stat">' +
      '<span class="results-stat__k">S T R I K E S</span>' +
      '<span class="results-stat__v results-stat__v--strikes">' +
      strikes +
      "</span></div></div>"
    );
  }

  var resultsHeightBucket = null;

  function bindResultsHeightWatch() {
    resultsHeightBucket = resultsScaleBucket();
    if (bindResultsHeightWatch._on) return;
    bindResultsHeightWatch._on = true;
    var timer = null;
    window.addEventListener("resize", function () {
      if (phase !== "results") return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(function () {
        timer = null;
        if (phase !== "results") return;
        var next = resultsScaleBucket();
        if (next !== resultsHeightBucket) {
          resultsHeightBucket = next;
          render();
        }
      }, 120);
    });
  }

  function renderResults() {
    var fed = fedCount();
    var share = buildShareText();
    var fat = fed >= 4;
    var logoScale = resultsScales().logo;
    var tiles =
      typeof DbugSprites !== "undefined"
        ? DbugSprites.resultsTilesHtml(marks, puzzles, {
            colourBlind: !!(settings && settings.colourBlind),
          })
        : "";

    app.innerHTML = shell(
      "",
      '<div class="results">' +
        '<div class="results-logo">' +
        logoHtml(logoScale, "logo-wrap--results") +
        '<p class="results-day">#' +
        (dayIndex + 1) +
        "</p></div>" +
        (alreadyPlayed
          ? '<p class="results-revisit">already  played  today</p>'
          : "") +
        '<p class="results-eaten-label">B U G S  E A T E N</p>' +
        '<p class="results-score">' +
        '<span class="results-score__n">' +
        fed +
        '</span><span class="results-score__of"> / 5</span></p>' +
        tiles +
        resultsStatsPanelHtml() +
        '<p id="percentile-line" class="percentile-line"' +
        (percentileLineText() ? "" : " hidden") +
        ">" +
        escapeHtml(percentileLineText()) +
        "</p>" +
        spriteSlot({ results: true, fat: fat }) +
        '<div class="share-card">' +
        '<button type="button" id="share-btn" class="share-btn">S H A R E</button>' +
        '<p id="share-btn-status" class="share-status" role="status" aria-live="polite"></p>' +
        "</div>" +
        resultsFootHtml() +
        "</div>"
    );

    latestShareText = share;
    wireShareButton();
    startResultsHatchTick();
    bindResultsHeightWatch();
    refreshPercentile();
  }

  function copyShareText(text) {
    const status =
      document.getElementById("share-status") ||
      document.getElementById("share-btn-status");

    function ok() {
      if (status) status.textContent = "C O P I E D  ✓";
      setTimeout(function () {
        if (status && status.textContent === "C O P I E D  ✓") {
          status.textContent = "";
        }
      }, 2000);
    }

    function fail() {
      if (status) status.textContent = "Could not copy text";
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(ok).catch(function () {
        fallbackCopy(text) ? ok() : fail();
      });
      return;
    }

    fallbackCopy(text) ? ok() : fail();
  }

  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    var worked = false;
    try {
      worked = document.execCommand("copy");
    } catch (e) {
      worked = false;
    }
    document.body.removeChild(ta);
    return worked;
  }

  function loadFinishedResult(store) {
    var result = store.lastResult;
    marks = result.marks.slice();
    thinkingAccumSec = result.time || 0;
    thinkingSegmentStart = null;
    timerPaused = true;
    finalElapsedSec = result.time;
    strikes = strikesFromMarks(marks);
    streak = store.streak || 0;
    phase = "results";
    alreadyPlayed = true;
    resumed = false;
    percentileInfo = null;
    clearTimerTick();
    render();
  }

  function resumeInProgress(ip) {
    bugIndex = Number(ip.index) || 0;
    strikes = Number(ip.strikes) || 0;
    marks = Array.isArray(ip.marks) ? ip.marks.slice() : [];
    lastGuess = ip.lastGuess || "";
    lastCorrect = !!ip.lastCorrect;
    phase = ip.phase === "reveal" ? "reveal" : "playing";
    streak = readStorage().streak || 0;
    resumed = true;
    alreadyPlayed = false;
    var saved = Number(ip.elapsed) || 0;
    var shouldRun =
      phase === "playing" && ip.timerPaused !== true;
    startThinkingTimer(saved, shouldRun);
    saveInProgress();
    render();
  }

  function beginNewRun() {
    bugIndex = 0;
    strikes = 0;
    marks = [];
    lastGuess = "";
    lastCorrect = false;
    phase = "playing";
    streak = readStorage().streak || 0;
    resumed = false;
    alreadyPlayed = false;
    startThinkingTimer(0, true);
    saveInProgress();
    render();
  }

  function persistElapsedOnHide() {
    // Save progress only — do NOT pause thinking time on tab switch.
    if (phase === "playing" || phase === "reveal") {
      saveInProgress();
    }
  }

  async function start() {
    try {
      const res = await fetch("puzzles.json");
      if (!res.ok) throw new Error("Failed to load puzzles.json");
      const data = await res.json();

      // Pre-launch: clamp to day 0 so we never show BUGS #-N
      dayIndex = Math.max(0, daysBetween(data.launchDate, new Date()));
      const setIndex = positiveMod(dayIndex, data.days.length);
      puzzles = data.days[setIndex];

      if (!puzzles || puzzles.length !== BUGS_PER_DAY) {
        throw new Error("Today's set must have exactly 5 puzzles");
      }

      const store = readStorage();
      const ip = store.inProgress;

      muted = !!store.muted;
      settings = normalizeSettings(store.settings);
      bindSystemMediaListeners();
      applySettings();

      // Stale in-progress from another day — drop it.
      // Use sameDay() so day 0 is handled correctly.
      if (ip && !sameDay(ip.day, dayIndex)) {
        clearInProgress();
      }

      const fresh = readStorage();
      const finishedToday =
        fresh.lastResult && sameDay(fresh.lastPlayedDay, dayIndex);
      const resumeToday =
        fresh.inProgress && sameDay(fresh.inProgress.day, dayIndex);

      streak = fresh.streak || 0;
      pendingResumeIp = null;

      if (finishedToday) {
        startMode = "done";
        alreadyPlayed = true;
      } else if (resumeToday) {
        startMode = "resume";
        pendingResumeIp = fresh.inProgress;
        alreadyPlayed = false;
      } else {
        startMode = "fresh";
        alreadyPlayed = false;
      }

      phase = "start";
      render();

      document.addEventListener("visibilitychange", function () {
        if (document.visibilityState === "hidden") persistElapsedOnHide();
      });
      window.addEventListener("pagehide", persistElapsedOnHide);
    } catch (err) {
      app.innerHTML =
        "<p>Could not start game: " +
        escapeHtml(err.message) +
        "</p>" +
        "<p>Serve the folder over HTTP (not file://) so puzzles.json can load.</p>";
    }
  }

  start();
})();
