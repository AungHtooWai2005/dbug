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
    R: "#e0567a", // tongue tip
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

  /* Idle: eyes closed. */
  var BLINK = [
    "....DDD..DDD....",
    "...DDDDDDDDDD...",
    "...DDDDDDDDDD...",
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

  /* Idle: eye lick — tongue rising (T tongue, R tip). */
  var LICK1 = [
    "....DDD..DDD....",
    "...DWWWDDWWWD...",
    "...DWKWDDWKWD...",
    "..DGGGGGGGGGGD..",
    ".DGGPGGGGGGPGGD.",
    ".DGGGGGTRGGGGGD.",
    ".DGDDD.T..DDDGD.",
    ".DGGGG.T..GGGGD.",
    "..DGLLLLLLLLGD..",
    "..DGLLLLLLLLGD..",
    ".DDGGDDDDDDGGDD.",
    "DGGGD......DGGGD",
  ];

  var LICK2 = [
    "....DDD..DDD....",
    "...DWWWDDWRTD...",
    "...DWKWDDW.WD...",
    "..DGGGGG.TGGGD..",
    ".DGGPGGG.TRPGGD.",
    ".DGGGGG..TGGGGD.",
    ".DGDDD....DDDGD.",
    ".DGGGG....GGGGD.",
    "..DGLLLLLLLLGD..",
    "..DGLLLLLLLLGD..",
    ".DDGGDDDDDDGGDD.",
    "DGGGD......DGGGD",
  ];

  var MOTH = [
    "D.......D",
    "DD.....DD",
    "DDD.D.DDD",
    ".DDDDDDD.",
    "..DD.DD..",
    "...D.D...",
  ];

  var DRAGONFLY = [
    "..DDD..DDD...",
    "...DD..DD....",
    "DDDDDDDDDDDDD",
    "...DD..DD....",
    "..DDD..DDD...",
  ];

  var STRIDER = [
    "D...DDD...D",
    ".D.DDDDD.D.",
    "D.D.....D.D",
  ];

  var ANT = [
    "........DD",
    ".DD..DD.DD",
    "DDDDDDDDD.",
    ".D.D..D.D.",
  ];

  var BEETLE = [
    ".D...D.",
    "..DDD..",
    ".DDDDD.",
    "DDDDDDD",
    ".D.D.D.",
  ];

  var FIREFLY = [
    "D.D..",
    "DDDDY",
    ".D.D.",
  ];

  var BUG_MAPS = {
    moth: MOTH,
    dragonfly: DRAGONFLY,
    strider: STRIDER,
    ant: ANT,
    beetle: BEETLE,
    firefly: FIREFLY,
  };

  var LILY = [
    "....PPPPPPPPPPPPPPPP....",
    "..PPPPPPPPPPPPPPPPPPPP..",
    ".PPPPPPPPPPP.PPPPPPPPPP.",
    "PPPPPPPPPPPPPPPPPPPPPPPP",
    ".PPPPPPPPPPPPPPPPPPPPPP.",
    "...pppppppppppppppppp...",
  ];

  /* Peeking D wordmark — G=#6fd99a W=#f4fff8 K/D=#0e2b20 */
  var LOGO = [
    "DD.DD..................",
    "WK.WK..................",
    "GGGG..GGGG..G...G..GGGG",
    "G...G.G...G.G...G.G....",
    "G...G.G...G.G...G.G....",
    "G...G.GGGG..G...G.G..GG",
    "G...G.G...G.G...G.G...G",
    "G...G.G...G.G...G.G...G",
    "GGGG..GGGG...GGG...GGG.",
  ];

  /** First 5 columns only — the peeking D with eyes (favicon). */
  var LOGO_MARK = LOGO.map(function (row) {
    return row.slice(0, 5);
  });

  function colorFor(ch, palette) {
    if (palette === "lily") {
      if (ch === "P") return COLORS.lily;
      if (ch === "p") return COLORS.p;
      return null;
    }
    if (palette === "bug" || palette === "beetle") {
      if (ch === "D") return "#03100c";
      if (ch === "Y") return "#f2d24b";
      return null;
    }
    // frog / logo share G W K D
    if (ch === ".") return null;
    return COLORS[ch] || null;
  }

  function bugKindForTier(tier) {
    if (tier === "medium") return "beetle";
    if (tier === "hard") return "dragonfly";
    if (tier === "abyss") return "firefly";
    return "ant"; // easy
  }

  function tierChipLabel(tier) {
    var kind = bugKindForTier(tier);
    var bugName = {
      ant: "ANT",
      beetle: "BEETLE",
      dragonfly: "DRAGONFLY",
      firefly: "FIREFLY",
    }[kind];
    var tierName = {
      easy: "EASY",
      medium: "MEDIUM",
      hard: "HARD",
      abyss: "ABYSS",
    }[tier] || String(tier).toUpperCase();
    return bugName + " · " + tierName;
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
    if (mood === "blink") return BLINK;
    if (mood === "lick1") return LICK1;
    if (mood === "lick2") return LICK2;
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
    return bugSvg("beetle", scale == null ? 4 : scale);
  }

  function bugSvg(kind, scale) {
    scale = scale == null ? 3 : scale;
    var map = BUG_MAPS[kind] || BEETLE;
    return svgFromMap(map, scale, "bug", {
      className: "sprite-bug sprite-bug--" + kind,
    });
  }

  function logoSvg(scale, opts) {
    scale = scale == null ? 3 : scale;
    opts = opts || {};
    return svgFromMap(opts.markOnly ? LOGO_MARK : LOGO, scale, "frog", {
      className: opts.className || "logo-pixel",
      ariaHidden: opts.ariaHidden,
    });
  }

  /**
   * Dbug sitting on a lily pad (mockup composition).
   * @param {'happy'|'sad'} mood
   * @param {{fat?: boolean}} [opts]
   */
  function dbugOnPad(mood, opts) {
    opts = opts || {};
    mood = mood === "sad" ? "sad" : "happy";
    var frogScale =
      opts.frogScale != null ? opts.frogScale : opts.fat ? 8 : 6;
    var padScale = opts.padScale != null ? opts.padScale : opts.fat ? 7 : 6;
    var fatCls = opts.fat || frogScale >= 8 ? " sprite-stage--fat" : "";
    var idleOff = opts.results ? ' data-idle="off"' : "";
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
      '" data-mood="' +
      mood +
      '"' +
      idleOff +
      ">" +
      dbugSvg(mood, frogScale) +
      "</div>" +
      "</div>"
    );
  }

  var CATTAIL = [
    "..G..",
    ".GGG.",
    "..G..",
    "..G..",
    ".DGD.",
    "..D..",
    "..D..",
    "..D..",
  ];

  function cattailSvg(scale) {
    scale = scale == null ? 4 : scale;
    return svgFromMap(CATTAIL, scale, "frog", { className: "sprite-cattail" });
  }

  function cattailsHtml() {
    return (
      '<div class="cattails pond-extra" aria-hidden="true">' +
      '<div class="cattail cattail--left">' +
      cattailSvg(5) +
      cattailSvg(4) +
      cattailSvg(5) +
      "</div>" +
      '<div class="cattail cattail--right">' +
      cattailSvg(5) +
      cattailSvg(4) +
      cattailSvg(5) +
      "</div></div>"
    );
  }

  function randBetween(a, b) {
    return a + Math.random() * (b - a);
  }

  function bugEntity(kind, opts) {
    opts = opts || {};
    var scale = opts.scale == null ? 3 : opts.scale;
    var o = opts.o == null ? 0.55 : opts.o;
    var dur = opts.dur != null ? opts.dur : randBetween(4, 11).toFixed(2);
    var delay = opts.delay != null ? opts.delay : (-randBetween(0, 8)).toFixed(2);
    var cls =
      "pond-bug pond-bug--" +
      kind +
      (opts.tier ? " pond-bug--tier" : "") +
      (opts.extra ? " pond-extra" : "");
    return (
      '<div class="' +
      cls +
      '" data-bug-type="' +
      kind +
      '" style="left:' +
      opts.x +
      ";top:" +
      opts.y +
      ";opacity:" +
      o +
      ";--bug-dur:" +
      dur +
      "s;--bug-delay:" +
      delay +
      's">' +
      bugSvg(kind, scale) +
      "</div>"
    );
  }

  function gnatCluster(opts) {
    opts = opts || {};
    var n = opts.n || 5;
    var delay = (-randBetween(0, 4)).toFixed(2);
    var html =
      '<div class="gnat-cluster' +
      (opts.extra ? " pond-extra" : "") +
      '" style="left:' +
      opts.x +
      ";top:" +
      opts.y +
      ";--bug-delay:" +
      delay +
      's">';
    for (var i = 0; i < n; i++) {
      html +=
        '<span class="gnat" style="--gx:' +
        (Math.random() * 10 - 2).toFixed(1) +
        "px;--gy:" +
        (Math.random() * 10 - 2).toFixed(1) +
        "px;--bug-delay:" +
        (-Math.random() * 2).toFixed(2) +
        's"></span>';
    }
    return html + "</div>";
  }

  /**
   * Ambient pond fauna. Mobile ≤8 total with tier; desktop ≤16.
   * All silhouettes (#03100c) except firefly glow (Y).
   */
  function ambientBugsHtml(wide) {
    var mobile = [
      { kind: "moth", x: "8%", y: "16%", s: 2, o: 0.5 },
      { kind: "dragonfly", x: "78%", y: "20%", s: 2, o: 0.55 },
      { kind: "strider", x: "20%", y: "88%", s: 2, o: 0.45 },
      { kind: "ant", x: "70%", y: "90%", s: 2, o: 0.5 },
      { kind: "beetle", x: "88%", y: "58%", s: 3, o: 0.6 },
      { kind: "firefly", x: "42%", y: "24%", s: 3, o: 0.7 },
    ];
    var desktop = [
      { kind: "moth", x: "28%", y: "12%", s: 2, o: 0.45, extra: true },
      { kind: "moth", x: "92%", y: "34%", s: 2, o: 0.5, extra: true },
      { kind: "dragonfly", x: "55%", y: "18%", s: 2, o: 0.5, extra: true },
      { kind: "strider", x: "48%", y: "86%", s: 2, o: 0.4, extra: true },
      { kind: "ant", x: "12%", y: "92%", s: 2, o: 0.5, extra: true },
      { kind: "beetle", x: "35%", y: "70%", s: 3, o: 0.55, extra: true },
      { kind: "firefly", x: "65%", y: "42%", s: 3, o: 0.65, extra: true },
      { kind: "firefly", x: "15%", y: "48%", s: 2, o: 0.6, extra: true },
    ];

    var list = wide ? mobile.concat(desktop) : mobile;
    var html = '<div class="pond-bugs" aria-hidden="true">';
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      html += bugEntity(b.kind, {
        x: b.x,
        y: b.y,
        scale: b.s,
        o: b.o,
        extra: !!b.extra,
      });
    }
    html += gnatCluster({ x: "58%", y: "62%", n: 5 });
    if (wide) {
      html += gnatCluster({ x: "22%", y: "36%", n: 4, extra: true });
      html += gnatCluster({ x: "80%", y: "72%", n: 6, extra: true });
    }
    html += "</div>";
    return html;
  }

  /** Spawn away from the frog/lily clear zone (upper / outer pond). */
  function tierBugHtml(tier) {
    var kind = bugKindForTier(tier || "easy");
    var spots = [
      { x: "78%", y: "18%" },
      { x: "18%", y: "14%" },
      { x: "88%", y: "42%" },
      { x: "64%", y: "12%" },
      { x: "32%", y: "22%" },
    ];
    var spot = spots[Math.floor(Math.random() * spots.length)];
    return bugEntity(kind, {
      x: spot.x,
      y: spot.y,
      scale: kind === "dragonfly" ? 4 : kind === "firefly" ? 4 : 5,
      o: 0.78,
      tier: true,
      dur: randBetween(6, 12).toFixed(2),
      delay: (-randBetween(0, 4)).toFixed(2),
    });
  }

  function faunaHtml(opts) {
    opts = opts || {};
    var wide = !!opts.wide;
    var showTier = opts.showTier !== false;
    return (
      '<div class="pond-fauna" aria-hidden="true">' +
      ambientBugsHtml(wide) +
      (showTier ? tierBugHtml(opts.tier || "easy") : "") +
      "</div>" +
      (wide ? cattailsHtml() : "")
    );
  }

  function resultsBugsHtml(marks, puzzleList) {
    var html = '<div class="results-bugs" aria-label="Bugs eaten">';
    for (var i = 0; i < 5; i++) {
      var tier =
        puzzleList && puzzleList[i] ? puzzleList[i].tier : "easy";
      var kind = bugKindForTier(tier);
      var fed = marks && marks[i] === "fed";
      html +=
        '<div class="results-bug' +
        (fed ? "" : " results-bug--esc") +
        '" title="' +
        kind +
        '">' +
        bugSvg(kind, 3) +
        "</div>";
    }
    return html + "</div>";
  }

  /** Frog + pad only — fauna lives in `.pond-fauna` (full pond layer). */
  function pondScene(mood, opts) {
    opts = opts || {};
    return (
      '<div class="pond-life' +
      (opts.fat || (opts.frogScale && opts.frogScale >= 8)
        ? " pond-life--fat"
        : "") +
      (opts.wide ? " pond-life--wide" : "") +
      '">' +
      dbugOnPad(mood, opts) +
      "</div>"
    );
  }

  function pickActorBug() {
    return (
      document.querySelector(".pond-bug--tier") ||
      document.querySelector(".pond-bug")
    );
  }

  function popProgressSquare(bugIndex) {
    var sq = document.querySelector(
      '.progress [data-sq="' + bugIndex + '"]'
    );
    if (!sq) return;
    sq.classList.remove("sq--pop");
    void sq.offsetWidth;
    sq.classList.add("sq--pop");
  }

  function spawnPlusOne(anchor) {
    var host = document.querySelector(".pond-life") || document.body;
    var el = document.createElement("div");
    el.className = "plus-one";
    el.textContent = "+1";
    host.appendChild(el);

    if (anchor && host.getBoundingClientRect) {
      var hr = host.getBoundingClientRect();
      var ar = anchor.getBoundingClientRect();
      el.style.left = ar.left + ar.width / 2 - hr.left + "px";
      el.style.top = ar.top - hr.top + "px";
    } else {
      el.style.left = "50%";
      el.style.top = "40%";
    }

    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 500);
  }

  function mouthPoint(frogEl) {
    var r = frogEl.getBoundingClientRect();
    return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.42 };
  }

  function bugCenter(bugEl) {
    var r = bugEl.getBoundingClientRect();
    return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5 };
  }

  function freezeBug(bug) {
    if (!bug) return;
    bug.classList.add("pond-bug--frozen");
    bug.style.animationPlayState = "paused";
  }

  /** Pixel tongue: rotate + scaleX from mouth to target (fixed coords). */
  function createTongueBeam(from, to) {
    var dx = to.x - from.x;
    var dy = to.y - from.y;
    var len = Math.max(8, Math.sqrt(dx * dx + dy * dy));
    var angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    var host = document.getElementById("app") || document.body;
    var el = document.createElement("div");
    el.className = "tongue-beam";
    el.style.left = from.x + "px";
    el.style.top = from.y + "px";
    el.style.width = len + "px";
    el.style.transform = "rotate(" + angle + "deg) scaleX(0)";
    el.innerHTML =
      '<div class="tongue-beam__shaft"></div>' +
      '<div class="tongue-beam__tip"></div>';
    host.appendChild(el);
    void el.offsetWidth;
    return { el: el, len: len, angle: angle, from: from, to: to };
  }

  function removeTongue(beam) {
    if (beam && beam.el && beam.el.parentNode) {
      beam.el.parentNode.removeChild(beam.el);
    }
  }

  /* —— Idle life: blink / eye-lick / 1px breath —— */
  var idleTimers = [];
  var idleBusy = false;
  var idlePaused = false;

  function clearIdleTimers() {
    for (var i = 0; i < idleTimers.length; i++) {
      clearTimeout(idleTimers[i]);
    }
    idleTimers = [];
  }

  function idleLater(fn, ms) {
    var id = setTimeout(fn, ms);
    idleTimers.push(id);
    return id;
  }

  function activeFrog() {
    return document.querySelector(".sprite-stage__frog");
  }

  function frogScaleOf(frog) {
    return frog ? parseInt(frog.getAttribute("data-scale"), 10) || 6 : 6;
  }

  function setFrogMood(frog, mood) {
    if (!frog) return;
    var scale = frogScaleOf(frog);
    frog.setAttribute("data-mood", mood);
    frog.innerHTML = dbugSvg(mood, scale);
  }

  function stopIdle() {
    idlePaused = false;
    idleBusy = false;
    clearIdleTimers();
    var frog = activeFrog();
    if (frog) {
      frog.classList.remove("frog--breathe");
      frog.style.removeProperty("--breath-px");
    }
  }

  function pauseIdle() {
    idlePaused = true;
    idleBusy = false;
    clearIdleTimers();
    var frog = activeFrog();
    if (frog) {
      frog.classList.remove("frog--breathe");
      frog.style.removeProperty("--breath-px");
    }
  }

  function startIdle() {
    stopIdle();
    var frog = activeFrog();
    if (!frog) return;
    if (frog.getAttribute("data-idle") === "off") return;
    if (frog.getAttribute("data-mood") === "sad") return;

    var scale = frogScaleOf(frog);
    var reduce = prefersReducedMotion();
    idlePaused = false;
    idleBusy = false;

    if (!reduce) {
      frog.style.setProperty("--breath-px", scale + "px");
      frog.classList.add("frog--breathe");
    }

    function scheduleBlink() {
      idleLater(function () {
        if (idlePaused || !frog.isConnected) return;
        if (idleBusy) {
          scheduleBlink();
          return;
        }
        idleBusy = true;
        setFrogMood(frog, "blink");
        idleLater(function () {
          if (!idlePaused && frog.isConnected) {
            setFrogMood(frog, "happy");
          }
          idleBusy = false;
          if (!idlePaused && frog.isConnected) scheduleBlink();
        }, 120);
      }, randBetween(3000, 6000));
    }

    function playLickOnce(done) {
      if (idlePaused || !frog.isConnected) {
        if (done) done();
        return;
      }
      idleBusy = true;
      setFrogMood(frog, "lick1");
      idleLater(function () {
        if (idlePaused || !frog.isConnected) {
          idleBusy = false;
          if (done) done();
          return;
        }
        setFrogMood(frog, "lick2");
        idleLater(function () {
          if (idlePaused || !frog.isConnected) {
            idleBusy = false;
            if (done) done();
            return;
          }
          setFrogMood(frog, "lick1");
          idleLater(function () {
            if (!idlePaused && frog.isConnected) {
              setFrogMood(frog, "happy");
            }
            idleBusy = false;
            if (done) done();
          }, 80);
        }, 250);
      }, 80);
    }

    function scheduleLick() {
      if (reduce) return;
      idleLater(function () {
        if (idlePaused || !frog.isConnected) return;
        if (idleBusy) {
          scheduleLick();
          return;
        }
        playLickOnce(function () {
          if (idlePaused || !frog.isConnected) return;
          if (Math.random() < 0.4) {
            playLickOnce(function () {
              if (!idlePaused && frog.isConnected) scheduleLick();
            });
          } else {
            scheduleLick();
          }
        });
      }, randBetween(10000, 18000));
    }

    scheduleBlink();
    scheduleLick();
  }

  /**
   * Correct: freeze tier bug → squish → long-range tongue catch → gulp.
   */
  function playCorrectFx(opts) {
    opts = opts || {};
    pauseIdle();
    var frog = document.querySelector(".sprite-stage__frog");
    var stage = document.querySelector(".sprite-stage");
    var bug = pickActorBug();
    var scale = frog
      ? parseInt(frog.getAttribute("data-scale"), 10) || 6
      : 6;
    var bugIndex = opts.bugIndex != null ? opts.bugIndex : 0;

    if (prefersReducedMotion()) {
      if (bug) bug.classList.add("pond-bug--gone");
      if (frog) setFrogMood(frog, "happy");
      popProgressSquare(bugIndex);
      startIdle();
      return;
    }

    freezeBug(bug);

    if (frog) {
      frog.classList.remove("frog--squish", "frog--gulp");
      void frog.offsetWidth;
      frog.classList.add("frog--squish");
      setFrogMood(frog, "happy");
    }

    var beam = null;

    // ~80ms — tongue shoots to frozen bug
    setTimeout(function () {
      if (frog) {
        frog.classList.remove("frog--squish");
        setFrogMood(frog, "tongue1");
      }
      if (!frog || !bug) {
        if (bug) bug.classList.add("pond-bug--gone");
        return;
      }

      var from = mouthPoint(frog);
      var to = bugCenter(bug);
      beam = createTongueBeam(from, to);
      beam.el.classList.add("tongue-beam--extend");
      beam.el.style.transform =
        "rotate(" + beam.angle + "deg) scaleX(1)";
    }, 80);

    // ~230ms — grab: stick bug to tip, retract (~200ms)
    setTimeout(function () {
      if (frog) setFrogMood(frog, "tongue2");
      if (bug && frog) {
        var from = mouthPoint(frog);
        var to = bugCenter(bug);
        bug.classList.add("pond-bug--caught");
        bug.style.position = "fixed";
        bug.style.left = to.x + "px";
        bug.style.top = to.y + "px";
        bug.style.transform = "translate(-50%, -50%)";
        bug.style.zIndex = "30";
        void bug.offsetWidth;
        bug.style.transition =
          "left 200ms cubic-bezier(0.2, 0.8, 0.2, 1), top 200ms cubic-bezier(0.2, 0.8, 0.2, 1)";
        bug.style.left = from.x + "px";
        bug.style.top = from.y + "px";
      }
      if (beam && beam.el) {
        beam.el.classList.remove("tongue-beam--extend");
        beam.el.classList.add("tongue-beam--retract");
        beam.el.style.transform =
          "rotate(" + beam.angle + "deg) scaleX(0)";
      }
    }, 230);

    // ~430ms — gulp
    setTimeout(function () {
      removeTongue(beam);
      if (bug) bug.classList.add("pond-bug--gone");
      if (frog) {
        setFrogMood(frog, "happy");
        frog.classList.add("frog--gulp");
      }
      spawnPlusOne(frog || stage);
      popProgressSquare(bugIndex);
    }, 430);

    setTimeout(function () {
      if (frog) frog.classList.remove("frog--gulp", "frog--squish");
      startIdle();
    }, 580);
  }

  function flashStrike(strikeIndex) {
    var nodes = document.querySelectorAll(
      '[data-strike="' + strikeIndex + '"]'
    );
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].classList.add("sq--strike-on", "sq--strike-flash");
    }
    setTimeout(function () {
      for (var j = 0; j < nodes.length; j++) {
        nodes[j].classList.remove("sq--strike-flash");
      }
    }, 420);
  }

  /**
   * Wrong: tongue shoots and misses — bug dodges, escapes in its style,
   * tongue retracts empty, sad frog + code shake + strike flash.
   */
  function playWrongFx(rootEl, opts) {
    opts = opts || {};
    pauseIdle();
    var frog = document.querySelector(".sprite-stage__frog");
    var bug = pickActorBug();
    var card =
      document.getElementById("snippet") ||
      document.querySelector(".code-card");
    var scale = frog
      ? parseInt(frog.getAttribute("data-scale"), 10) || 6
      : 6;
    var strikeIndex =
      opts.strikeIndex != null ? opts.strikeIndex : 0;
    var kind = bug
      ? bug.getAttribute("data-bug-type") || "beetle"
      : "beetle";

    if (prefersReducedMotion()) {
      if (bug) bug.classList.add("pond-bug--gone");
      if (frog) {
        frog.innerHTML = dbugSvg("sad", scale);
        frog.setAttribute("data-mood", "sad");
      }
      flashStrike(strikeIndex);
      return;
    }

    if (frog) {
      frog.classList.remove("frog--squish", "frog--flinch");
      void frog.offsetWidth;
      frog.classList.add("frog--squish");
      setFrogMood(frog, "happy");
    }

    var beam = null;

    setTimeout(function () {
      if (frog) {
        frog.classList.remove("frog--squish");
        setFrogMood(frog, "tongue1");
      }
      if (frog && bug) {
        beam = createTongueBeam(mouthPoint(frog), bugCenter(bug));
        beam.el.classList.add("tongue-beam--extend");
        beam.el.style.transform =
          "rotate(" + beam.angle + "deg) scaleX(1)";
      }
    }, 80);

    // Bug dodges at the last moment; tongue retracts empty
    setTimeout(function () {
      if (bug) {
        bug.classList.add("pond-bug--escape", "pond-bug--escape-" + kind);
      }
      if (beam && beam.el) {
        beam.el.classList.remove("tongue-beam--extend");
        beam.el.classList.add("tongue-beam--retract");
        beam.el.style.transform =
          "rotate(" + beam.angle + "deg) scaleX(0)";
      }
      if (frog) {
        setFrogMood(frog, "sad");
        frog.classList.add("frog--flinch");
      }
    }, 200);

    setTimeout(function () {
      removeTongue(beam);
      if (frog) frog.classList.remove("frog--flinch", "frog--squish");
      /* keep idle off while sad on reveal */
    }, 420);

    if (card) {
      card.classList.remove("code-shake");
      void card.offsetWidth;
      card.classList.add("code-shake");
      setTimeout(function () {
        card.classList.remove("code-shake");
      }, 280);
    }

    flashStrike(strikeIndex);
  }

  global.DbugSprites = {
    COLORS: COLORS,
    maps: {
      happy: HAPPY,
      sad: SAD,
      tongue1: TONGUE1,
      tongue2: TONGUE2,
      blink: BLINK,
      lick1: LICK1,
      lick2: LICK2,
      moth: MOTH,
      dragonfly: DRAGONFLY,
      strider: STRIDER,
      ant: ANT,
      beetle: BEETLE,
      firefly: FIREFLY,
      lily: LILY,
      logo: LOGO,
      logoMark: LOGO_MARK,
    },
    svgFromMap: svgFromMap,
    dbugSvg: dbugSvg,
    lilySvg: lilySvg,
    beetleSvg: beetleSvg,
    bugSvg: bugSvg,
    logoSvg: logoSvg,
    dbugOnPad: dbugOnPad,
    bugKindForTier: bugKindForTier,
    tierChipLabel: tierChipLabel,
    resultsBugsHtml: resultsBugsHtml,
    faunaHtml: faunaHtml,
    pondScene: pondScene,
    prefersReducedMotion: prefersReducedMotion,
    startIdle: startIdle,
    stopIdle: stopIdle,
    pauseIdle: pauseIdle,
    playCorrectFx: playCorrectFx,
    playWrongFx: playWrongFx,
  };
})(typeof window !== "undefined" ? window : globalThis);
