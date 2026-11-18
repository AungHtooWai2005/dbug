(function () {
  const MAX_STRIKES = 3;
  const BUGS_PER_DAY = 5;

  const app = document.getElementById("app");

  let dayIndex = 0;
  let puzzles = [];
  let bugIndex = 0;
  let strikes = 0;
  let marks = []; // "fed" | "esc"
  let phase = "playing"; // playing | reveal | results
  let lastCorrect = false;
  let lastGuess = "";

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

  function startTimer() {
    runStartedAt = Date.now();
    finalElapsedSec = null;
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(function () {
      const el = document.getElementById("timer");
      if (el) el.textContent = formatTime(elapsedSeconds());
    }, 250);
  }

  function stopTimer() {
    finalElapsedSec = elapsedSeconds();
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function hudLine() {
    const fed = marks.filter(function (m) {
      return m === "fed";
    }).length;
    return (
      "<p>Bugs fed: " +
      fed +
      "/5 · Bug " +
      (bugIndex + 1) +
      " of 5 · Strikes: " +
      strikes +
      "/" +
      MAX_STRIKES +
      " · Time: <span id=\"timer\">" +
      formatTime(elapsedSeconds()) +
      "</span></p>"
    );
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
      return;
    }
    if (phase === "reveal") {
      renderReveal();
      return;
    }
    renderPlaying();
  }

  function renderPlaying() {
    const puzzle = puzzles[bugIndex];

    app.innerHTML =
      "<h1>Dbug #" +
      (dayIndex + 1) +
      "</h1>" +
      hudLine() +
      "<p>Tier: " +
      escapeHtml(puzzle.tier) +
      "</p>" +
      '<pre id="snippet">' +
      escapeHtml(puzzle.code) +
      "</pre>" +
      '<label for="answer">Your answer</label><br>' +
      '<input id="answer" type="text" autocomplete="off" autocapitalize="off" ' +
      'autocorrect="off" spellcheck="false" autofocus>' +
      "<br>" +
      '<button id="submit" type="button">Feed Dbug</button>';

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
    render();
  }

  function renderReveal() {
    const puzzle = puzzles[bugIndex];
    const outcome = lastCorrect
      ? "<p><strong>Fed!</strong></p>"
      : "<p><strong>Bug escaped.</strong></p>";

    app.innerHTML =
      "<h1>Dbug #" +
      (dayIndex + 1) +
      "</h1>" +
      hudLine() +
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
      '<button id="next" type="button">Next bug</button>';

    document.getElementById("next").addEventListener("click", nextBug);
  }

  function nextBug() {
    const runOver =
      strikes >= MAX_STRIKES || marks.length >= BUGS_PER_DAY;

    if (runOver) {
      while (marks.length < BUGS_PER_DAY) {
        marks.push("esc");
      }
      stopTimer();
      phase = "results";
      render();
      return;
    }

    bugIndex += 1;
    phase = "playing";
    render();
  }

  function renderResults() {
    const fed = marks.filter(function (m) {
      return m === "fed";
    }).length;
    const markLine = marks
      .map(function (m) {
        return m === "fed" ? "✓" : "✕";
      })
      .join(" ");
    const share = buildShareText();

    app.innerHTML =
      "<h1>Dbug #" +
      (dayIndex + 1) +
      "</h1>" +
      "<h2>Bugs eaten: " +
      fed +
      " / 5</h2>" +
      "<p>" +
      markLine +
      "</p>" +
      "<p>Time: " +
      formatTime(elapsedSeconds()) +
      "</p>" +
      "<p>Strikes: " +
      strikes +
      "/" +
      MAX_STRIKES +
      "</p>" +
      "<h3>Share</h3>" +
      "<pre id=\"share-preview\">" +
      escapeHtml(share) +
      "</pre>" +
      '<button id="copy" type="button">Copy result</button>' +
      ' <span id="copy-status"></span>' +
      "<p>Run over. Come back tomorrow for new bugs.</p>";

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

      bugIndex = 0;
      strikes = 0;
      marks = [];
      phase = "playing";
      startTimer();
      render();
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
