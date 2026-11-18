(function () {
  const MAX_STRIKES = 3;
  const BUGS_PER_DAY = 5;
  const STORAGE_KEY = "dbug:v1";

  const app = document.getElementById("app");

  let dayIndex = 0;
  let puzzles = [];
  let bugIndex = 0;
  let strikes = 0;
  let marks = []; // "fed" | "esc"
  let phase = "playing"; // playing | reveal | results
  let lastCorrect = false;
  let lastGuess = "";
  let streak = 0;
  let storageError = false;
  let resumed = false;
  let alreadyPlayed = false;
  let muted = false;

  let runStartedAt = 0;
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

  function defaultStorage() {
    return {
      lastPlayedDay: null,
      lastResult: null,
      streak: 0,
      inProgress: null,
      muted: false,
    };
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
    return Math.max(0, Math.floor((Date.now() - runStartedAt) / 1000));
  }

  /** Spec format: 0:48, 2:14 */
  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return m + ":" + String(s).padStart(2, "0");
  }

  function startTimer(fromSec) {
    var base = fromSec || 0;
    runStartedAt = Date.now() - base * 1000;
    finalElapsedSec = null;
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(function () {
      const el = document.getElementById("timer");
      if (el) el.textContent = formatTime(elapsedSeconds());
      if (phase === "playing" || phase === "reveal") {
        saveInProgress();
      }
    }, 1000);
  }

  function stopTimer() {
    finalElapsedSec = elapsedSeconds();
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function saveInProgress() {
    updateStorage({
      inProgress: {
        day: dayIndex,
        index: bugIndex,
        strikes: strikes,
        marks: marks.slice(),
        elapsed: elapsedSeconds(),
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

    streak = nextStreak;
    writeStorage({
      lastPlayedDay: dayIndex,
      lastResult: { fed: fed, marks: marks.slice(), time: time },
      streak: nextStreak,
      inProgress: null,
      muted: muted,
    });

    phase = "results";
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

  function hudBar() {
    var bugsInner =
      '<p class="panel-label">Bugs</p>' +
      '<p class="panel-value panel-value--fed">' +
      fedCount() +
      "/5</p>";
    var timeInner =
      '<p class="panel-label">Time</p>' +
      '<p class="panel-value panel-value--time" id="timer">' +
      formatTime(elapsedSeconds()) +
      "</p>";

    return (
      '<div class="hud">' +
      pixelPanel(bugsInner, "px-panel--hud") +
      '<div class="hud-center">' +
      progressSquares() +
      '<p class="hud-bug-label">Bug ' +
      (bugIndex + 1) +
      " of 5</p>" +
      "</div>" +
      pixelPanel(timeInner, "px-panel--hud") +
      "</div>"
    );
  }

  function strikesRow() {
    var html =
      '<div class="strikes" aria-label="Strikes">' +
      '<span class="strikes-label">Strikes</span>' +
      '<div class="strikes-sqs">';
    for (var i = 0; i < MAX_STRIKES; i++) {
      html +=
        '<span class="sq sq--strike' +
        (i < strikes ? " sq--strike-on" : "") +
        '" data-strike="' +
        i +
        '"></span>';
    }
    html += "</div></div>";
    return html;
  }

  function logoHtml(scale, extraClass) {
    if (typeof DbugSprites === "undefined") {
      return '<span class="logo-fallback">DBUG</span>';
    }
    return (
      '<span class="logo-wrap' +
      (extraClass ? " " + extraClass : "") +
      '">' +
      DbugSprites.logoSvg(scale, { className: "logo-pixel" }) +
      "</span>"
    );
  }

  function topBarHtml() {
    return (
      '<header class="top-bar">' +
      '<div class="top-bar__brand">' +
      logoHtml(3, "logo-wrap--header") +
      '<span class="top-bar__day">#' +
      (dayIndex + 1) +
      "</span>" +
      "</div>" +
      '<div class="top-bar__actions">' +
      '<button type="button" id="help-btn" class="icon-btn" aria-label="How to play">?</button>' +
      '<button type="button" id="mute-btn" class="icon-btn mute-btn" aria-pressed="' +
      (muted ? "true" : "false") +
      '" aria-label="' +
      (muted ? "Unmute sound" : "Mute sound") +
      '">' +
      (muted ? "Mute" : "Snd") +
      "</button>" +
      "</div>" +
      "</header>"
    );
  }

  function helpModalHtml() {
    return (
      '<div id="help-modal" class="help-modal" hidden>' +
      '<div class="help-modal__card" role="dialog" aria-modal="true" aria-labelledby="help-title">' +
      '<p id="help-title" class="label">How to play</p>' +
      "<p>Dbug is hungry. Read the Python snippet and type exactly what it prints.</p>" +
      "<p>5 bugs a day. 3 strikes. One timer. Answers are forgiving about spaces and quotes, but case still matters.</p>" +
      '<button type="button" id="help-close" class="icon-btn help-modal__close">OK</button>' +
      "</div></div>"
    );
  }

  function bindMuteButton() {
    var btn = document.getElementById("mute-btn");
    if (!btn) return;
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      if (typeof DbugSound !== "undefined") DbugSound.unlock();
      muted = !muted;
      if (typeof DbugSound !== "undefined") DbugSound.setMuted(muted);
      updateStorage({ muted: muted });
      btn.textContent = muted ? "Mute" : "Snd";
      btn.setAttribute("aria-pressed", muted ? "true" : "false");
      btn.setAttribute("aria-label", muted ? "Unmute sound" : "Mute sound");
      btn.classList.toggle("mute-btn--on", muted);
    });
    btn.classList.toggle("mute-btn--on", muted);
  }

  function bindHelpButton() {
    var openBtn = document.getElementById("help-btn");
    var modal = document.getElementById("help-modal");
    var closeBtn = document.getElementById("help-close");
    if (!openBtn || !modal) return;

    function open() {
      modal.hidden = false;
    }
    function close() {
      modal.hidden = true;
    }

    openBtn.addEventListener("click", function (e) {
      e.preventDefault();
      open();
    });
    if (closeBtn) {
      closeBtn.addEventListener("click", function (e) {
        e.preventDefault();
        close();
      });
    }
    modal.addEventListener("click", function (e) {
      if (e.target === modal) close();
    });
  }

  function shell(skyInner, pondInner) {
    return (
      storageBanner() +
      topBarHtml() +
      '<div class="sky">' +
      skyInner +
      "</div>" +
      '<div class="pond">' +
      pondInner +
      "</div>" +
      helpModalHtml()
    );
  }

  function spriteMood() {
    if (phase === "reveal" && !lastCorrect) return "sad";
    return "happy";
  }

  function spriteSlot() {
    var opts = { fat: phase === "results" };
    var inner =
      typeof DbugSprites !== "undefined"
        ? DbugSprites.pondScene(spriteMood(), opts)
        : "";
    return (
      '<div class="sprite-slot" aria-hidden="true">' + inner + "</div>"
    );
  }

  function playRevealFx() {
    if (typeof DbugSound !== "undefined") {
      if (lastCorrect) DbugSound.playCorrect();
      else DbugSound.playWrong();
    }
    if (typeof DbugSprites === "undefined") return;
    if (lastCorrect) DbugSprites.playCorrectFx({ bugIndex: bugIndex });
    else
      DbugSprites.playWrongFx(app, {
        strikeIndex: Math.max(0, strikes - 1),
      });
  }

  function siteUrl() {
    var path = location.pathname.replace(/index\.html$/, "");
    if (!path.endsWith("/")) path += "/";
    return location.origin + path;
  }

  function buildShareText() {
    var fed = marks.filter(function (m) {
      return m === "fed";
    }).length;
    var bugs = marks
      .map(function (m) {
        return m === "fed" ? "🪲" : "❌";
      })
      .join("");
    return (
      "🐸 Dbug #" +
      (dayIndex + 1) +
      " · " +
      fed +
      "/5\n" +
      bugs +
      " · " +
      formatTime(elapsedSeconds()) +
      "\n" +
      siteUrl()
    );
  }

  function render() {
    if (phase === "results") {
      renderResults();
    } else if (phase === "reveal") {
      renderReveal();
    } else {
      renderPlaying();
    }
    bindMuteButton();
    bindHelpButton();
  }

  function renderPlaying() {
    const puzzle = puzzles[bugIndex];

    app.innerHTML = shell(
      hudBar(),
      strikesRow() +
        (resumed ? "<p><em>Resumed your run.</em></p>" : "") +
        '<p class="tagline">· dbug ran this. what came out? ·</p>' +
        "<p>Tier: " +
        escapeHtml(puzzle.tier) +
        "</p>" +
        '<pre id="snippet" class="code-card">' +
        escapeHtml(puzzle.code) +
        "</pre>" +
        spriteSlot() +
        '<label for="answer">Your answer</label>' +
        '<input id="answer" type="text" inputmode="text" enterkeyhint="done" ' +
        'autocomplete="off" autocapitalize="off" autocorrect="off" ' +
        'spellcheck="false" autofocus>' +
        '<button id="submit" type="button">Feed Dbug ▶</button>' +
        '<p class="tagline">dbug #' +
        (dayIndex + 1) +
        "</p>"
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
    input.focus();
  }

  function submitAnswer(guess) {
    const puzzle = puzzles[bugIndex];
    lastGuess = guess;
    lastCorrect = answersMatch(guess, puzzle.answer);

    if (lastCorrect) {
      marks.push("fed");
    } else {
      marks.push("esc");
      strikes += 1;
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
        (resumed ? "<p><em>Resumed your run.</em></p>" : "") +
        '<pre id="snippet" class="code-card">' +
        escapeHtml(puzzle.code) +
        "</pre>" +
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
        spriteSlot() +
        '<button id="next" type="button">Next bug ▶</button>'
    );

    document.getElementById("next").addEventListener("click", nextBug);
    playRevealFx();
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
    saveInProgress();
    render();
  }

  function renderResults() {
    const fed = fedCount();
    const markLine = marks
      .map(function (m) {
        return m === "fed" ? "✓" : "✕";
      })
      .join(" ");
    const share = buildShareText();

    app.innerHTML = shell(
      '<div class="results-logo">' +
        logoHtml(8, "logo-wrap--results") +
        '<p class="results-day">#' +
        (dayIndex + 1) +
        "</p>" +
        "</div>",
      (alreadyPlayed
        ? "<p><em>Already played today — showing your result.</em></p>"
        : "") +
        '<p class="label">Bugs eaten</p>' +
        "<h2>" +
        fed +
        " / 5</h2>" +
        "<p>" +
        markLine +
        "</p>" +
        spriteSlot() +
        "<p>Time: " +
        formatTime(elapsedSeconds()) +
        " · Streak: " +
        streak +
        ' · Strikes: <span class="strike-num">' +
        strikes +
        "</span></p>" +
        '<pre id="share-preview">' +
        escapeHtml(share) +
        "</pre>" +
        '<button id="copy" type="button">Copy result</button>' +
        '<span id="copy-status"></span>' +
        '<p class="tagline">new bugs hatch tomorrow · dbug #' +
        (dayIndex + 2) +
        "</p>"
    );

    document.getElementById("copy").addEventListener("click", function () {
      copyShareText(share);
    });
  }

  function copyShareText(text) {
    const status = document.getElementById("copy-status");

    function ok() {
      if (status) status.textContent = "Copied!";
    }

    function fail() {
      if (status) status.textContent = "Could not copy — select the text above.";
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
    finalElapsedSec = result.time;
    strikes = strikesFromMarks(marks);
    streak = store.streak || 0;
    phase = "results";
    alreadyPlayed = true;
    resumed = false;
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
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
    startTimer(Number(ip.elapsed) || 0);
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
    startTimer(0);
    saveInProgress();
    render();
  }

  function persistElapsedOnHide() {
    if (phase === "playing" || phase === "reveal") {
      saveInProgress();
    }
  }

  async function start() {
    try {
      const res = await fetch("puzzles.json");
      if (!res.ok) throw new Error("Failed to load puzzles.json");
      const data = await res.json();

      dayIndex = daysBetween(data.launchDate, new Date());
      const setIndex = positiveMod(dayIndex, data.days.length);
      puzzles = data.days[setIndex];

      if (!puzzles || puzzles.length !== BUGS_PER_DAY) {
        throw new Error("Today's set must have exactly 5 puzzles");
      }

      const store = readStorage();
      const ip = store.inProgress;

      muted = !!store.muted;
      if (typeof DbugSound !== "undefined") DbugSound.setMuted(muted);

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

      if (finishedToday) {
        loadFinishedResult(fresh);
      } else if (resumeToday) {
        resumeInProgress(fresh.inProgress);
      } else {
        beginNewRun();
      }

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
