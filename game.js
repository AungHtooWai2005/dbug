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
    const fed = marks.filter((m) => m === "fed").length;

    app.innerHTML = `
      <h1>Dbug #${dayIndex + 1}</h1>
      <p>Bugs fed: ${fed}/5 · Bug ${bugIndex + 1} of 5 · Strikes: ${strikes}/${MAX_STRIKES}</p>
      <p>Tier: ${escapeHtml(puzzle.tier)}</p>
      <pre id="snippet">${escapeHtml(puzzle.code)}</pre>
      <label for="answer">Your answer</label><br>
      <input id="answer" type="text" autocomplete="off" autocapitalize="off"
             autocorrect="off" spellcheck="false" autofocus>
      <br>
      <button id="submit" type="button">Feed Dbug</button>
    `;

    const input = document.getElementById("answer");
    const submit = document.getElementById("submit");

    function onSubmit() {
      submitAnswer(input.value);
    }

    submit.addEventListener("click", onSubmit);
    input.addEventListener("keydown", (e) => {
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
    const fed = marks.filter((m) => m === "fed").length;
    const outcome = lastCorrect
      ? "<p><strong>Fed!</strong></p>"
      : "<p><strong>Bug escaped.</strong></p>";

    app.innerHTML = `
      <h1>Dbug #${dayIndex + 1}</h1>
      <p>Bugs fed: ${fed}/5 · Bug ${bugIndex + 1} of 5 · Strikes: ${strikes}/${MAX_STRIKES}</p>
      ${outcome}
      <p>You: <code>${escapeHtml(lastGuess)}</code>${lastCorrect ? "" : " (wrong)"}</p>
      <p>Answer: <code>${escapeHtml(puzzle.answer)}</code></p>
      <p><strong>Why:</strong> ${escapeHtml(puzzle.explanation)}</p>
      <button id="next" type="button">Next bug</button>
    `;

    document.getElementById("next").addEventListener("click", nextBug);
  }

  function nextBug() {
    const runOver =
      strikes >= MAX_STRIKES || marks.length >= BUGS_PER_DAY;

    if (runOver) {
      // Remaining bugs count as escaped when 3 strikes end the run early.
      while (marks.length < BUGS_PER_DAY) {
        marks.push("esc");
      }
      phase = "results";
      render();
      return;
    }

    bugIndex += 1;
    phase = "playing";
    render();
  }

  function renderResults() {
    const fed = marks.filter((m) => m === "fed").length;
    const markLine = marks
      .map((m) => (m === "fed" ? "✓" : "✕"))
      .join(" ");

    app.innerHTML = `
      <h1>Dbug #${dayIndex + 1}</h1>
      <h2>Bugs eaten: ${fed} / 5</h2>
      <p>${markLine}</p>
      <p>Strikes: ${strikes}/${MAX_STRIKES}</p>
      <p>Run over. Come back tomorrow for new bugs.</p>
    `;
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

      // If launchDate is in the future, dayIndex is negative; still play set 0
      // but show the computed puzzle number (can be 0 or less). Clamp display?
      // Spec: puzzle number = dayIndex + 1. Keep as-is.
      bugIndex = 0;
      strikes = 0;
      marks = [];
      phase = "playing";
      render();
    } catch (err) {
      app.innerHTML = `<p>Could not start game: ${escapeHtml(err.message)}</p>
        <p>Serve the folder over HTTP (not file://) so puzzles.json can load.</p>`;
    }
  }

  start();
})();
