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
  let phase = "start"; // start | playing | reveal | results
  let lastCorrect = false;
  let lastGuess = "";
  let streak = 0;
  let storageError = false;
  let resumed = false;
  let alreadyPlayed = false;
  let muted = false;
  let startMode = "fresh"; // fresh | resume | done
  let pendingResumeIp = null;
  let hatchInterval = null;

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
      "<p>5 bugs a day. 3 strikes. The timer only counts thinking time (paused after you feed until the next bug). Answers are forgiving about spaces and quotes, but case still matters.</p>" +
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
    var wide = isWideDesktop();
    var fauna =
      typeof DbugSprites !== "undefined"
        ? DbugSprites.faunaHtml({
            wide: wide,
            tier: currentTier(),
            showTier: phase !== "results",
          })
        : "";
    return (
      storageBanner() +
      topBarHtml() +
      '<div class="sky">' +
      skyInner +
      "</div>" +
      '<div class="pond">' +
      fauna +
      '<div class="pond-flow">' +
      pondInner +
      "</div></div>" +
      helpModalHtml()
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

  function spriteSlot() {
    var wide = isWideDesktop();
    var opts = { wide: wide, results: phase === "results" };
    if (phase === "results" || wide) {
      opts.fat = true;
      opts.frogScale = 8;
      opts.padScale = wide ? 8 : 7;
    }
    var inner =
      typeof DbugSprites !== "undefined"
        ? DbugSprites.pondScene(spriteMood(), opts)
        : "";
    return (
      '<div class="sprite-slot' +
      (wide ? " sprite-slot--wide" : "") +
      '" aria-hidden="true">' +
      inner +
      "</div>"
    );
  }

  function playRevealFx(correct) {
    var isCorrect = correct === true;
    console.log(
      "[dbug fx] branch:",
      isCorrect ? "catch" : "miss",
      "| strikes:",
      strikes
    );
    if (typeof DbugSound !== "undefined") {
      if (isCorrect) DbugSound.playCorrect();
      else DbugSound.playWrong();
    }
    if (typeof DbugSprites === "undefined") return;
    if (isCorrect) {
      DbugSprites.playCorrectFx({ bugIndex: bugIndex });
    } else {
      DbugSprites.playWrongFx(app, {
        strikeIndex: Math.max(0, strikes - 1),
      });
    }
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
    app.classList.toggle("app--start", mode === "start");
  }

  function leaveStartScreen(then) {
    clearHatchTick();
    if (typeof DbugSprites !== "undefined") DbugSprites.stopIdle();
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
      "</div></div>";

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

    if (typeof DbugSprites !== "undefined") DbugSprites.startIdle();
  }

  function render() {
    if (typeof DbugSprites !== "undefined") {
      DbugSprites.stopIdle();
      DbugSprites.stopEyeTracking();
    }
    clearHatchTick();
    if (phase === "start") {
      renderStart();
      return;
    }
    setAppMode("game");
    if (phase === "results") {
      renderResults();
    } else if (phase === "reveal") {
      renderReveal();
    } else {
      renderPlaying();
    }
    bindMuteButton();
    bindHelpButton();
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
    input.focus();
  }

  function submitAnswer(guess) {
    const puzzle = puzzles[bugIndex];
    lastGuess = guess;
    var normGuess = normalize(guess);
    var normAnswer = normalize(puzzle.answer);
    lastCorrect = normGuess === normAnswer;
    console.log("[dbug check]", {
      normalizedGuess: normGuess,
      normalizedAnswer: normAnswer,
      correct: lastCorrect,
      rawGuess: String(guess),
      rawAnswer: String(puzzle.answer),
    });

    // Stop thinking time at FEED (covers animation + explanation)
    pauseThinkingTimer();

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
        "</div>" +
        spriteSlot()
    );

    document.getElementById("next").addEventListener("click", nextBug);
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
      '<div class="pond-ui">' +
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
        (typeof DbugSprites !== "undefined"
          ? DbugSprites.resultsBugsHtml(marks, puzzles)
          : "") +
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
        "</p>" +
        "</div>" +
        spriteSlot()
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
    thinkingAccumSec = result.time || 0;
    thinkingSegmentStart = null;
    timerPaused = true;
    finalElapsedSec = result.time;
    strikes = strikesFromMarks(marks);
    streak = store.streak || 0;
    phase = "results";
    alreadyPlayed = true;
    resumed = false;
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
