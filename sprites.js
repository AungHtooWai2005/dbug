/**
 * Dbug pixel sprites — SVG <rect>s, crispEdges, whole-number scale only.
 * Spec §7 maps.
 */
(function (global) {
  var COLORS = {
    D: "#0e2b20", // outline / pupil
    G: "#6fd99a", // frog green
    L: "#c9f5d6", // belly
    W: "#f4fff8", // eye white
    K: "#0e2b20", // pupil (same as outline)
    P: "#ff8fab", // cheek
    T: "#ff8fab", // tongue
    p: "#143f2f", // lily dark
    silhouette: "#03100c",
    lily: "#1f5e44",
  };

  var HAPPY = [
    "....DDD..DDD....",
    "...DWWWDDWWWD...",
    "...DWKWDDWKWD...",
    "..DGGGGGGGGGGD..",
    ".DGGPGGGGGGPGGD.",
    ".DGGGGGGGGGGGGD.",
    ".DGDDDDDDDDDDGD.",
    ".DGGGGGGGGGGGGD.",
    "..DGLLLLLLLLGD..",
    "..DGLLLLLLLLGD..",
    ".DDGGDDDDDDGGDD.",
    "DGGGD......DGGGD",
  ];

  var SAD = [
    "................",
    "...DDDDDDDDDD...",
    "...DWKWDDWKWD...",
    "..DGGGGGGGGGGD..",
    ".DGGGGGGGGGGGGD.",
    ".DGGGGGGGGGGGGD.",
    ".DGGGDDDDDDGGGD.",
    ".DGGDGGGGGGDGGD.",
    "..DGLLLLLLLLGD..",
    "..DGLLLLLLLLGD..",
    ".DDGGDDDDDDGGDD.",
    "DGGGD......DGGGD",
  ];

  /* Tongue frames (happy → peek → out). Spec: swap frames ~300ms. */
  var TONGUE1 = [
    "....DDD..DDD....",
    "...DWWWDDWWWD...",
    "...DWKWDDWKWD...",
    "..DGGGGGGGGGGD..",
    ".DGGPGGGGGGPGGD.",
    ".DGGGGGGGGGGGGD.",
    ".DGDDD....DDDGD.",
    ".DGGGGTTTGGGGGD.",
    "..DGLLLLLLLLGD..",
    "..DGLLLLLLLLGD..",
    ".DDGGDDDDDDGGDD.",
    "DGGGD......DGGGD",
  ];

  var TONGUE2 = [
    "....DDD..DDD....",
    "...DWWWDDWWWD...",
    "...DWKWDDWKWD...",
    "..DGGGGGGGGGGD..",
    ".DGGPGGGGGGPGGD.",
    ".DGGGGGGGGGGGGD.",
    ".DGDDD....DDDGD.",
    ".DGGGGTTTGGGGGD.",
    "..DGLLTTTLLLGD..",
    "..DGLL.T..LLGD..",
    ".DDGGDDDDDDGGDD.",
    "DGGGD......DGGGD",
  ];

  var BEETLE = [
    ".D...D.",
    "..DDD..",
    ".DDDDD.",
    "DDDDDDD",
    ".D.D.D.",
  ];

  var LILY = [
    "....PPPPPPPPPPPPPPPP....",
    "..PPPPPPPPPPPPPPPPPPPP..",
    ".PPPPPPPPPPP.PPPPPPPPPP.",
    "PPPPPPPPPPPPPPPPPPPPPPPP",
    ".PPPPPPPPPPPPPPPPPPPPPP.",
    "...pppppppppppppppppp...",
  ];

  function colorFor(ch, palette) {
    if (palette === "lily") {
      if (ch === "P") return COLORS.lily;
      if (ch === "p") return COLORS.p;
      return null;
    }
    if (palette === "beetle") {
      if (ch === "D") return COLORS.silhouette;
      return null;
    }
    // frog
    if (ch === ".") return null;
    return COLORS[ch] || null;
  }

  /**
   * Build an SVG string from a pixel map.
   * @param {string[]} rows
   * @param {number} scale whole number only
   * @param {string} palette 'frog' | 'lily' | 'beetle'
   * @param {object} [opts]
   */
  function svgFromMap(rows, scale, palette, opts) {
    scale = Math.max(1, Math.floor(scale || 1));
    opts = opts || {};
    var h = rows.length;
    var w = rows[0].length;
    var parts = [];
    parts.push(
      '<svg xmlns="http://www.w3.org/2000/svg" width="' +
        w * scale +
        '" height="' +
        h * scale +
        '" viewBox="0 0 ' +
        w +
        " " +
        h +
        '" shape-rendering="crispEdges"' +
        (opts.className ? ' class="' + opts.className + '"' : "") +
        (opts.ariaHidden === false ? "" : ' aria-hidden="true"') +
        ">"
    );

    for (var y = 0; y < h; y++) {
      var row = rows[y];
      for (var x = 0; x < row.length; x++) {
        var fill = colorFor(row.charAt(x), palette);
        if (!fill) continue;
        parts.push(
          '<rect x="' +
            x +
            '" y="' +
            y +
            '" width="1" height="1" fill="' +
            fill +
            '"/>'
        );
      }
    }
    parts.push("</svg>");
    return parts.join("");
  }

  function mapForMood(mood) {
    if (mood === "sad") return SAD;
    if (mood === "tongue1") return TONGUE1;
    if (mood === "tongue2") return TONGUE2;
    return HAPPY;
  }

  function dbugSvg(mood, scale) {
    scale = scale == null ? 6 : scale;
    return svgFromMap(mapForMood(mood), scale, "frog", {
      className: "sprite-dbug",
    });
  }

  function prefersReducedMotion() {
    try {
      return (
        typeof matchMedia !== "undefined" &&
        matchMedia("(prefers-reduced-motion: reduce)").matches
      );
    } catch (e) {
      return false;
    }
  }

  function lilySvg(scale) {
    scale = scale == null ? 6 : scale;
    return svgFromMap(LILY, scale, "lily", { className: "sprite-lily" });
  }

  function beetleSvg(scale) {
    scale = scale == null ? 4 : scale;
    return svgFromMap(BEETLE, scale, "beetle", { className: "sprite-beetle" });
  }

  /**
   * Dbug sitting on a lily pad (mockup composition).
   * @param {'happy'|'sad'} mood
   * @param {{fat?: boolean}} [opts]
   */
  function dbugOnPad(mood, opts) {
    opts = opts || {};
    mood = mood === "sad" ? "sad" : "happy";
    var frogScale = opts.fat ? 8 : 6;
    var padScale = opts.fat ? 7 : 6;
    var fatCls = opts.fat ? " sprite-stage--fat" : "";
    return (
      '<div class="sprite-stage sprite-stage--' +
      mood +
      fatCls +
      '">' +
      '<div class="sprite-stage__pad">' +
      lilySvg(padScale) +
      "</div>" +
      '<div class="sprite-stage__frog" data-scale="' +
      frogScale +
      '">' +
      dbugSvg(mood, frogScale) +
      "</div>" +
      "</div>"
    );
  }

  /** Drifting beetle silhouettes around the pad (mockup scatter). */
  function bugSilhouettes() {
    var bugs = [
      { x: "6%", y: "18%", s: 3, d: "a", o: "0.55" },
      { x: "22%", y: "58%", s: 4, d: "b", o: "0.65" },
      { x: "72%", y: "22%", s: 3, d: "c", o: "0.5" },
      { x: "84%", y: "52%", s: 4, d: "d", o: "0.7" },
      { x: "12%", y: "78%", s: 3, d: "e", o: "0.6" },
    ];
    var html = '<div class="pond-bugs">';
    for (var i = 0; i < bugs.length; i++) {
      var b = bugs[i];
      html +=
        '<div class="pond-bug pond-bug--' +
        b.d +
        '" style="left:' +
        b.x +
        ";top:" +
        b.y +
        ";opacity:" +
        b.o +
        '">' +
        beetleSvg(b.s) +
        "</div>";
    }
    html += "</div>";
    return html;
  }

  /** 4px yellow squares + soft glow (SPEC §7). */
  function firefliesHtml() {
    var flies = [
      { x: "18%", y: "28%", d: "a" },
      { x: "68%", y: "16%", d: "b" },
      { x: "78%", y: "62%", d: "c" },
      { x: "30%", y: "72%", d: "d" },
    ];
    var html = '<div class="pond-fireflies">';
    for (var i = 0; i < flies.length; i++) {
      var f = flies[i];
      html +=
        '<span class="firefly firefly--' +
        f.d +
        '" style="left:' +
        f.x +
        ";top:" +
        f.y +
        '"></span>';
    }
    html += "</div>";
    return html;
  }

  /**
   * Full pond vignette: silhouettes + fireflies + Dbug on pad.
   * @param {'happy'|'sad'} mood
   * @param {{fat?: boolean}} [opts]
   */
  function pondScene(mood, opts) {
    return (
      '<div class="pond-life' +
      (opts && opts.fat ? " pond-life--fat" : "") +
      '">' +
      bugSilhouettes() +
      firefliesHtml() +
      dbugOnPad(mood, opts) +
      "</div>"
    );
  }

  function pickActorBug() {
    return (
      document.querySelector(".pond-bug--c") ||
      document.querySelector(".pond-bug--b") ||
      document.querySelector(".pond-bug")
    );
  }

  /** Correct: tongue flick (~300ms) + bug disappears. */
  function playCorrectFx() {
    var frog = document.querySelector(".sprite-stage__frog");
    var bug = pickActorBug();
    var scale = frog
      ? parseInt(frog.getAttribute("data-scale"), 10) || 6
      : 6;

    if (prefersReducedMotion()) {
      if (bug) bug.classList.add("pond-bug--gone");
      if (frog) frog.innerHTML = dbugSvg("happy", scale);
      return;
    }

    if (bug) {
      bug.classList.add("pond-bug--eaten");
    }

    if (!frog) return;
    var frames = ["tongue1", "tongue2", "tongue1", "happy"];
    var i = 0;
    var stepMs = 75; // 4 frames ≈ 300ms

    function tick() {
      if (i >= frames.length) return;
      frog.innerHTML = dbugSvg(frames[i], scale);
      i += 1;
      if (i < frames.length) setTimeout(tick, stepMs);
    }
    tick();
  }

  /** Wrong: sad frog (already rendered) + shake (~200ms) + bug flies away. */
  function playWrongFx(rootEl) {
    var bug = pickActorBug();

    if (prefersReducedMotion()) {
      if (bug) bug.classList.add("pond-bug--gone");
      return;
    }

    if (rootEl) {
      rootEl.classList.remove("shake");
      // reflow so re-adding restarts the animation
      void rootEl.offsetWidth;
      rootEl.classList.add("shake");
      setTimeout(function () {
        rootEl.classList.remove("shake");
      }, 220);
    }

    if (bug) {
      bug.classList.add("pond-bug--flee");
    }
  }

  global.DbugSprites = {
    COLORS: COLORS,
    maps: {
      happy: HAPPY,
      sad: SAD,
      tongue1: TONGUE1,
      tongue2: TONGUE2,
      beetle: BEETLE,
      lily: LILY,
    },
    svgFromMap: svgFromMap,
    dbugSvg: dbugSvg,
    lilySvg: lilySvg,
    beetleSvg: beetleSvg,
    dbugOnPad: dbugOnPad,
    bugSilhouettes: bugSilhouettes,
    firefliesHtml: firefliesHtml,
    pondScene: pondScene,
    prefersReducedMotion: prefersReducedMotion,
    playCorrectFx: playCorrectFx,
    playWrongFx: playWrongFx,
  };
})(typeof window !== "undefined" ? window : globalThis);
