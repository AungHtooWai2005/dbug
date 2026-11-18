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

  /* Start screen props */
  var PINE = [
    "....D....",
    "...DDD...",
    "..DDDDD..",
    "...DDD...",
    "..DDDDD..",
    ".DDDDDDD.",
    "...DDD...",
    "..DDDDD..",
    ".DDDDDDD.",
    "DDDDDDDDD",
    "....D....",
    "....D....",
    "....D....",
  ];

  var MOON = [
    "..MMMMM..",
    ".MMMMMMM.",
    "MMMMMMMMM",
    "MMMMMMMmM",
    "MMMMMMMMM",
    "MMmMMMMMM",
    "MMMMMMMMM",
    ".MMMMMMM.",
    "..MMMMM..",
  ];

  var LOG = [
    "..LLLLLLLLLLLLLLLLLLLLLLLLLL..",
    ".LLLLLLLLLLLLLLLLLLLLLLLLLLLl.",
    "LLLLlLLLLLLLLLLLLLLLLLLLLlLLLl",
    "LLLLLLLLLLLLLLlLLLLLLLLLLLLLLl",
    ".LLLLLLLLLLLLLLLLLLLLLLLLLLLl.",
  ];

  function colorFor(ch, palette, opts) {
    opts = opts || {};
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
    if (palette === "pine") {
      if (ch === "D") return opts.fill || "#0a2523";
      return null;
    }
    if (palette === "moon") {
      if (ch === "M") return "#e8f3d8";
      if (ch === "m") return "#c5d6bd";
      return null;
    }
    if (palette === "log") {
      if (ch === "L") return "#2a1d14";
      if (ch === "l") return "#1a120c";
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
        var fill = colorFor(row.charAt(x), palette, opts);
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

  /* Eye white 3×2: rows 1–2; left cols 4–6, right cols 9–11. Pupil = one of 6. */
  var LEFT_EYE_CELLS = [
    [4, 1],
    [5, 1],
    [6, 1],
    [4, 2],
    [5, 2],
    [6, 2],
  ];
  var RIGHT_EYE_CELLS = [
    [9, 1],
    [10, 1],
    [11, 1],
    [9, 2],
    [10, 2],
    [11, 2],
  ];

  var eyeTrack = {
    running: false,
    raf: 0,
    listenersOn: false,
    mouse: null,
    lastMouseAt: 0,
    leftIdx: 4, // default centre-bottom
    rightIdx: 4,
    lastLeft: -1,
    lastRight: -1,
    lockEl: null,
  };

  function withPupils(map, leftIdx, rightIdx) {
    var rows = [];
    for (var y = 0; y < map.length; y++) {
      rows.push(map[y].split(""));
    }

    function paint(cells, idx) {
      var writable = [];
      for (var i = 0; i < cells.length; i++) {
        var x = cells[i][0];
        var yy = cells[i][1];
        var ch = map[yy].charAt(x);
        if (ch === "W" || ch === "K") writable.push(i);
      }
      if (!writable.length) return; // eye closed / covered
      var pick = idx;
      if (writable.indexOf(pick) < 0) {
        pick = writable[0];
        var best = 99;
        for (var k = 0; k < writable.length; k++) {
          var d = Math.abs(writable[k] - idx);
          if (d < best) {
            best = d;
            pick = writable[k];
          }
        }
      }
      for (var j = 0; j < writable.length; j++) {
        var c = cells[writable[j]];
        rows[c[1]][c[0]] = "W";
      }
      var p = cells[pick];
      rows[p[1]][p[0]] = "K";
    }

    paint(LEFT_EYE_CELLS, leftIdx == null ? 4 : leftIdx);
    paint(RIGHT_EYE_CELLS, rightIdx == null ? 4 : rightIdx);
    return rows.map(function (r) {
      return r.join("");
    });
  }

  function dbugSvg(mood, scale) {
    scale = scale == null ? 6 : scale;
    var map = mapForMood(mood);
    if (mood !== "blink") {
      map = withPupils(map, eyeTrack.leftIdx, eyeTrack.rightIdx);
    }
    return svgFromMap(map, scale, "frog", {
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

  function pineSvg(scale, fill) {
    scale = scale == null ? 3 : scale;
    return svgFromMap(PINE, scale, "pine", {
      className: "sprite-pine",
      fill: fill,
    });
  }

  function moonSvg(scale) {
    scale = scale == null ? 4 : scale;
    return svgFromMap(MOON, scale, "moon", { className: "sprite-moon" });
  }

  function logSvg(scale) {
    scale = scale == null ? 4 : scale;
    return svgFromMap(LOG, scale, "log", { className: "sprite-log" });
  }

  function randBetween(a, b) {
    return a + Math.random() * (b - a);
  }

  function placeTree(layer, xPct, scale, fill, extraCls) {
    return (
      '<div class="start-tree start-tree--' +
      layer +
      (extraCls ? " " + extraCls : "") +
      '" style="left:' +
      xPct +
      "%;--tree-s:" +
      scale +
      '">' +
      pineSvg(scale, fill) +
      "</div>"
    );
  }

  function startStarsHtml(wide) {
    var n = wide ? 42 : 22;
    var html = '<div class="start-stars" aria-hidden="true">';
    for (var i = 0; i < n; i++) {
      var x = (Math.random() * 96 + 2).toFixed(1);
      var y = (Math.random() * 58 + 2).toFixed(1);
      var d = (Math.random() * 3 + 1.5).toFixed(2);
      var delay = (-Math.random() * 4).toFixed(2);
      html +=
        '<span class="start-star" style="left:' +
        x +
        "%;top:" +
        y +
        "%;animation-duration:" +
        d +
        "s;animation-delay:" +
        delay +
        's"></span>';
    }
    return html + "</div>";
  }

  function startTreesHtml(wide) {
    var html = "";
    var far = wide
      ? [4, 12, 20, 28, 36, 44, 52, 60, 68, 76, 84, 92]
      : [6, 18, 30, 42, 55, 68, 82, 94];
    var near = wide
      ? [8, 18, 30, 42, 55, 66, 78, 90]
      : [10, 28, 48, 70, 88];
    var i;
    for (i = 0; i < far.length; i++) {
      html += placeTree(
        "far",
        far[i] + (Math.random() * 3 - 1.5),
        wide ? (i % 3 === 0 ? 3 : 2) : i % 2 ? 2 : 3,
        "#0f3433"
      );
    }
    for (i = 0; i < near.length; i++) {
      html += placeTree(
        "near",
        near[i] + (Math.random() * 2 - 1),
        wide ? (i % 2 ? 4 : 5) : i % 2 ? 3 : 4,
        "#0a2523"
      );
    }
    /* Big framing trees at the edges */
    html += placeTree("frame", -2, wide ? 8 : 6, "#020a08", "start-tree--left");
    html += placeTree("frame", wide ? 94 : 88, wide ? 9 : 7, "#020a08", "start-tree--right");
    if (wide) {
      html += placeTree("frame", 2, 7, "#020a08");
      html += placeTree("frame", 97, 8, "#020a08");
    }
    return '<div class="start-trees" aria-hidden="true">' + html + "</div>";
  }

  function startSkyBugsHtml(wide) {
    var html = '<div class="start-sky-bugs" aria-hidden="true">';
    html +=
      '<div class="start-sky-bug start-sky-bug--moth" style="top:18%;animation-duration:14s;animation-delay:-2s">' +
      bugSvg("moth", 3) +
      "</div>";
    html +=
      '<div class="start-sky-bug start-sky-bug--dragonfly" style="top:28%;animation-duration:9s;animation-delay:-4s">' +
      bugSvg("dragonfly", 3) +
      "</div>";
    if (wide) {
      html +=
        '<div class="start-sky-bug start-sky-bug--moth" style="top:12%;animation-duration:18s;animation-delay:-8s">' +
        bugSvg("moth", 2) +
        "</div>";
      html +=
        '<div class="start-sky-bug start-sky-bug--dragonfly" style="top:40%;animation-duration:11s;animation-delay:-1s">' +
        bugSvg("dragonfly", 4) +
        "</div>";
    }
    return html + "</div>";
  }

  function startFirefliesHtml(wide) {
    var spots = wide
      ? [
          [12, 55],
          [22, 48],
          [35, 62],
          [48, 44],
          [58, 58],
          [70, 50],
          [82, 60],
          [90, 46],
          [15, 70],
          [75, 72],
          [40, 75],
          [63, 68],
        ]
      : [
          [14, 52],
          [28, 60],
          [42, 48],
          [58, 58],
          [72, 50],
          [84, 62],
          [36, 70],
          [66, 72],
        ];
    var html = '<div class="start-fireflies" aria-hidden="true">';
    for (var i = 0; i < spots.length; i++) {
      var dur = (2.2 + Math.random() * 2.4).toFixed(2);
      var delay = (-Math.random() * 5).toFixed(2);
      html +=
        '<div class="start-firefly" style="left:' +
        spots[i][0] +
        "%;top:" +
        spots[i][1] +
        "%;animation-duration:" +
        dur +
        "s;animation-delay:" +
        delay +
        's">' +
        bugSvg("firefly", 2) +
        "</div>";
    }
    /* One hovering by Dbug's head (near center log) */
    html +=
      '<div class="start-firefly start-firefly--dbug" style="animation-duration:2.8s;animation-delay:-1s">' +
      bugSvg("firefly", 3) +
      "</div>";
    return html + "</div>";
  }

  /**
   * Full start-screen forest scene (Dbug on log + fauna).
   * UI chrome (logo/button) is layered by game.js.
   */
  function startSceneHtml(opts) {
    opts = opts || {};
    var wide = !!opts.wide;
    var frogScale = wide ? 7 : 6;
    var logScale = wide ? 5 : 4;
    return (
      '<div class="start-scene" aria-hidden="true">' +
      startStarsHtml(wide) +
      '<div class="start-moon-wrap">' +
      '<div class="start-moon-glow"></div>' +
      moonSvg(wide ? 5 : 4) +
      "</div>" +
      startTreesHtml(wide) +
      startSkyBugsHtml(wide) +
      startFirefliesHtml(wide) +
      '<div class="start-ground"></div>' +
      '<div class="start-log-stage">' +
      '<div class="start-log">' +
      logSvg(logScale) +
      "</div>" +
      '<div class="sprite-stage__frog start-frog" data-scale="' +
      frogScale +
      '" data-mood="happy">' +
      dbugSvg("happy", frogScale) +
      "</div></div></div>"
    );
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

  function angleDiff(a, b) {
    var d = a - b;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return Math.abs(d);
  }

  /** Screen-space centre of an eye's 3×2 white area. */
  function eyeCentre(frogRect, scale, cells) {
    var cx = 0;
    var cy = 0;
    for (var i = 0; i < cells.length; i++) {
      cx += frogRect.left + (cells[i][0] + 0.5) * scale;
      cy += frogRect.top + (cells[i][1] + 0.5) * scale;
    }
    return { x: cx / cells.length, y: cy / cells.length };
  }

  /**
   * One shared pupil cell for both eyes: angle from the midpoint
   * between the eyes → nearest of the 6 relative cells.
   * Default centre-bottom (index 4) inside a ~20px head dead zone.
   */
  function snapSharedPupilIndex(frogRect, scale, target) {
    var left = eyeCentre(frogRect, scale, LEFT_EYE_CELLS);
    var right = eyeCentre(frogRect, scale, RIGHT_EYE_CELLS);
    var midX = (left.x + right.x) * 0.5;
    var midY = (left.y + right.y) * 0.5;

    var dx = target.x - midX;
    var dy = target.y - midY;
    if (dx * dx + dy * dy <= 20 * 20) return 4; // dead zone → centre-bottom

    var angle = Math.atan2(dy, dx);
    // Relative offsets of the 6 cells from an eye's centre (cols -1..+1, rows -0.5..+0.5)
    var best = 4;
    var bestDiff = Infinity;
    for (var i = 0; i < LEFT_EYE_CELLS.length; i++) {
      var ox = LEFT_EYE_CELLS[i][0] - 5; // centre col of left eye white
      var oy = LEFT_EYE_CELLS[i][1] - 1.5; // centre row of eye white
      var a = Math.atan2(oy, ox);
      var diff = angleDiff(angle, a);
      if (diff < bestDiff) {
        bestDiff = diff;
        best = i;
      }
    }
    return best;
  }

  function nearestFireflyTarget(frog) {
    var flies = document.querySelectorAll(".start-firefly");
    if (!flies.length) return null;
    var fr = frog.getBoundingClientRect();
    var fx = fr.left + fr.width * 0.5;
    var fy = fr.top + fr.height * 0.35;
    var best = null;
    var bestD = Infinity;
    for (var i = 0; i < flies.length; i++) {
      var r = flies[i].getBoundingClientRect();
      if (r.width < 1 && r.height < 1) continue;
      var cx = r.left + r.width * 0.5;
      var cy = r.top + r.height * 0.5;
      var d = (cx - fx) * (cx - fx) + (cy - fy) * (cy - fy);
      if (d < bestD) {
        bestD = d;
        best = { x: cx, y: cy };
      }
    }
    return best;
  }

  function resolveEyeTarget(frog) {
    if (eyeTrack.lockEl && eyeTrack.lockEl.isConnected) {
      var lr = eyeTrack.lockEl.getBoundingClientRect();
      if (lr.width > 0 || lr.height > 0) {
        return {
          x: lr.left + lr.width * 0.5,
          y: lr.top + lr.height * 0.5,
        };
      }
    }

    var now = Date.now();
    var mouseFresh =
      eyeTrack.mouse && now - eyeTrack.lastMouseAt < 3000;
    if (mouseFresh) return eyeTrack.mouse;

    if (document.querySelector(".start-screen")) {
      return nearestFireflyTarget(frog);
    }

    var tier =
      document.querySelector(
        ".pond-bug--tier:not(.pond-bug--gone):not(.pond-bug--escape)"
      ) || document.querySelector(".pond-bug--tier:not(.pond-bug--gone)");
    if (tier) {
      var tr = tier.getBoundingClientRect();
      return {
        x: tr.left + tr.width * 0.5,
        y: tr.top + tr.height * 0.5,
      };
    }

    return eyeTrack.mouse;
  }

  function eyeFrame() {
    if (!eyeTrack.running) return;
    eyeTrack.raf = requestAnimationFrame(eyeFrame);

    if (document.visibilityState === "hidden") return;

    var frog = activeFrog();
    if (!frog || !frog.isConnected) return;
    if (frog.getAttribute("data-idle") === "off") return;

    var mood = frog.getAttribute("data-mood") || "happy";
    if (mood === "blink") return; // lids closed — skip until open

    var target = resolveEyeTarget(frog);
    if (!target) return;

    var scale = frogScaleOf(frog);
    var fr = frog.getBoundingClientRect();
    if (fr.width < 1) return;

    var cellIdx = snapSharedPupilIndex(fr, scale, target);

    if (cellIdx === eyeTrack.lastLeft) {
      return; // chosen cell unchanged — skip redraw / flicker
    }

    eyeTrack.lastLeft = cellIdx;
    eyeTrack.lastRight = cellIdx;
    eyeTrack.leftIdx = cellIdx;
    eyeTrack.rightIdx = cellIdx;
    setFrogMood(frog, mood);
  }

  function onEyePointerMove(e) {
    if (e.pointerType === "touch") return;
    eyeTrack.mouse = { x: e.clientX, y: e.clientY };
    eyeTrack.lastMouseAt = Date.now();
  }

  function onEyeMouseMove(e) {
    eyeTrack.mouse = { x: e.clientX, y: e.clientY };
    eyeTrack.lastMouseAt = Date.now();
  }

  function ensureEyeListeners() {
    if (eyeTrack.listenersOn) return;
    eyeTrack.listenersOn = true;
    if (window.PointerEvent) {
      document.addEventListener("pointermove", onEyePointerMove, {
        passive: true,
      });
    } else {
      document.addEventListener("mousemove", onEyeMouseMove, {
        passive: true,
      });
    }
  }

  function startEyeTracking() {
    ensureEyeListeners();
    if (eyeTrack.running) return;
    eyeTrack.running = true;
    eyeTrack.lastLeft = -1;
    eyeTrack.lastRight = -1;
    eyeTrack.raf = requestAnimationFrame(eyeFrame);
  }

  function stopEyeTracking() {
    eyeTrack.running = false;
    eyeTrack.lockEl = null;
    if (eyeTrack.raf) {
      cancelAnimationFrame(eyeTrack.raf);
      eyeTrack.raf = 0;
    }
  }

  function setEyeLock(el) {
    eyeTrack.lockEl = el || null;
    eyeTrack.lastLeft = -1;
    eyeTrack.lastRight = -1;
  }

  function clearEyeLock() {
    eyeTrack.lockEl = null;
    eyeTrack.lastLeft = -1;
    eyeTrack.lastRight = -1;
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
    startEyeTracking();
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

  var fxTimers = [];
  var fxToken = 0;

  function clearFxTimers() {
    for (var i = 0; i < fxTimers.length; i++) clearTimeout(fxTimers[i]);
    fxTimers = [];
    var leftover = document.querySelectorAll(".tongue-beam");
    for (var j = 0; j < leftover.length; j++) {
      if (leftover[j].parentNode) leftover[j].parentNode.removeChild(leftover[j]);
    }
  }

  function fxLater(fn, ms) {
    var id = setTimeout(fn, ms);
    fxTimers.push(id);
    return id;
  }

  /**
   * Correct: freeze tier bug → squish → long-range tongue catch → gulp.
   */
  function playCorrectFx(opts) {
    opts = opts || {};
    clearFxTimers();
    pauseIdle();
    startEyeTracking();
    var myToken = ++fxToken;
    var frog = document.querySelector(".sprite-stage__frog");
    var stage = document.querySelector(".sprite-stage");
    var bug = pickActorBug();
    setEyeLock(bug);
    var scale = frog
      ? parseInt(frog.getAttribute("data-scale"), 10) || 6
      : 6;
    var bugIndex = opts.bugIndex != null ? opts.bugIndex : 0;

    if (prefersReducedMotion()) {
      if (bug) bug.classList.add("pond-bug--gone");
      if (frog) setFrogMood(frog, "happy");
      popProgressSquare(bugIndex);
      clearEyeLock();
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
    fxLater(function () {
      if (myToken !== fxToken) return;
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
    fxLater(function () {
      if (myToken !== fxToken) return;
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
    fxLater(function () {
      if (myToken !== fxToken) return;
      removeTongue(beam);
      if (bug) bug.classList.add("pond-bug--gone");
      clearEyeLock();
      if (frog) {
        setFrogMood(frog, "happy");
        frog.classList.add("frog--gulp");
      }
      spawnPlusOne(frog || stage);
      popProgressSquare(bugIndex);
    }, 430);

    fxLater(function () {
      if (myToken !== fxToken) return;
      if (frog) frog.classList.remove("frog--gulp", "frog--squish");
      clearEyeLock();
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
    clearFxTimers();
    pauseIdle();
    clearEyeLock();
    startEyeTracking();
    var myToken = ++fxToken;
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
        setFrogMood(frog, "sad");
      }
      flashStrike(strikeIndex);
      return;
    }

    if (frog) {
      frog.classList.remove("frog--squish", "frog--flinch", "frog--gulp");
      void frog.offsetWidth;
      frog.classList.add("frog--squish");
      setFrogMood(frog, "happy");
    }

    var beam = null;

    fxLater(function () {
      if (myToken !== fxToken) return;
      if (frog) {
        frog.classList.remove("frog--squish");
        setFrogMood(frog, "tongue1");
      }
      if (frog && bug) {
        // Aim at bug — miss path never freezes or reels it in
        beam = createTongueBeam(mouthPoint(frog), bugCenter(bug));
        beam.el.classList.add("tongue-beam--extend");
        beam.el.style.transform =
          "rotate(" + beam.angle + "deg) scaleX(1)";
      }
    }, 80);

    // Bug dodges at the last moment; tongue retracts empty (no catch/gulp)
    fxLater(function () {
      if (myToken !== fxToken) return;
      if (bug) {
        bug.classList.remove("pond-bug--caught", "pond-bug--frozen");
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

    fxLater(function () {
      if (myToken !== fxToken) return;
      removeTongue(beam);
      if (frog) frog.classList.remove("frog--flinch", "frog--squish");
      /* keep idle off while sad on reveal */
    }, 420);

    if (card) {
      card.classList.remove("code-shake");
      void card.offsetWidth;
      card.classList.add("code-shake");
      fxLater(function () {
        if (myToken !== fxToken) return;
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
      pine: PINE,
      moon: MOON,
      log: LOG,
    },
    svgFromMap: svgFromMap,
    dbugSvg: dbugSvg,
    lilySvg: lilySvg,
    beetleSvg: beetleSvg,
    bugSvg: bugSvg,
    logoSvg: logoSvg,
    pineSvg: pineSvg,
    moonSvg: moonSvg,
    logSvg: logSvg,
    dbugOnPad: dbugOnPad,
    bugKindForTier: bugKindForTier,
    tierChipLabel: tierChipLabel,
    resultsBugsHtml: resultsBugsHtml,
    faunaHtml: faunaHtml,
    pondScene: pondScene,
    startSceneHtml: startSceneHtml,
    prefersReducedMotion: prefersReducedMotion,
    startIdle: startIdle,
    stopIdle: stopIdle,
    pauseIdle: pauseIdle,
    startEyeTracking: startEyeTracking,
    stopEyeTracking: stopEyeTracking,
    setEyeLock: setEyeLock,
    clearEyeLock: clearEyeLock,
    playCorrectFx: playCorrectFx,
    playWrongFx: playWrongFx,
  };
})(typeof window !== "undefined" ? window : globalThis);
