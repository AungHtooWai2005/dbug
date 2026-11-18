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
    if (palette === "beetle") {
      if (ch === "D") return COLORS.silhouette;
      return null;
    }
    // frog / logo share G W K D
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

  /** Drifting beetle silhouettes around the pad (mockup scatter). */
  function bugSilhouettes(wide) {
    var bugs = [
      { x: "6%", y: "18%", s: 3, d: "a", o: "0.55" },
      { x: "22%", y: "58%", s: 4, d: "b", o: "0.65" },
      { x: "72%", y: "22%", s: 3, d: "c", o: "0.5" },
      { x: "84%", y: "52%", s: 4, d: "d", o: "0.7" },
      { x: "12%", y: "78%", s: 3, d: "e", o: "0.6" },
    ];
    var extras = [
      { x: "35%", y: "30%", s: 3, d: "f", o: "0.45" },
      { x: "48%", y: "70%", s: 4, d: "g", o: "0.55" },
      { x: "58%", y: "18%", s: 3, d: "h", o: "0.5" },
      { x: "92%", y: "38%", s: 4, d: "i", o: "0.6" },
      { x: "40%", y: "48%", s: 3, d: "j", o: "0.4" },
      { x: "15%", y: "40%", s: 4, d: "k", o: "0.5" },
    ];
    var list = wide ? bugs.concat(extras) : bugs;
    var html = '<div class="pond-bugs">';
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      var extraCls = i >= bugs.length ? " pond-extra" : "";
      html +=
        '<div class="pond-bug pond-bug--' +
        b.d +
        extraCls +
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
  function firefliesHtml(wide) {
    var flies = [
      { x: "18%", y: "28%", d: "a" },
      { x: "68%", y: "16%", d: "b" },
      { x: "78%", y: "62%", d: "c" },
      { x: "30%", y: "72%", d: "d" },
    ];
    var extras = [
      { x: "8%", y: "42%", d: "e" },
      { x: "42%", y: "22%", d: "f" },
      { x: "55%", y: "55%", d: "g" },
      { x: "88%", y: "28%", d: "h" },
      { x: "62%", y: "78%", d: "i" },
      { x: "25%", y: "50%", d: "j" },
      { x: "95%", y: "70%", d: "k" },
      { x: "50%", y: "12%", d: "l" },
    ];
    var list = wide ? flies.concat(extras) : flies;
    var html = '<div class="pond-fireflies">';
    for (var i = 0; i < list.length; i++) {
      var f = list[i];
      var extraCls = i >= flies.length ? " pond-extra" : "";
      html +=
        '<span class="firefly firefly--' +
        f.d +
        extraCls +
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
   * @param {{fat?: boolean, wide?: boolean, frogScale?: number, padScale?: number}} [opts]
   */
  function pondScene(mood, opts) {
    opts = opts || {};
    var wide = !!opts.wide;
    return (
      '<div class="pond-life' +
      (opts.fat || (opts.frogScale && opts.frogScale >= 8)
        ? " pond-life--fat"
        : "") +
      (wide ? " pond-life--wide" : "") +
      '">' +
      bugSilhouettes(wide) +
      firefliesHtml(wide) +
      (wide ? cattailsHtml() : "") +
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

  /**
   * Correct juice (~400ms ease-out):
   * squish → tongue stretch to bug + retract → gulp → +1 float → progress pop
   */
  function playCorrectFx(opts) {
    opts = opts || {};
    var frog = document.querySelector(".sprite-stage__frog");
    var stage = document.querySelector(".sprite-stage");
    var pond = document.querySelector(".pond-life");
    var bug = pickActorBug();
    var scale = frog
      ? parseInt(frog.getAttribute("data-scale"), 10) || 6
      : 6;
    var bugIndex = opts.bugIndex != null ? opts.bugIndex : 0;

    if (prefersReducedMotion()) {
      if (bug) bug.classList.add("pond-bug--gone");
      if (frog) frog.innerHTML = dbugSvg("happy", scale);
      popProgressSquare(bugIndex);
      return;
    }

    // 0ms — anticipation squish
    if (frog) {
      frog.classList.remove("frog--squish", "frog--gulp");
      void frog.offsetWidth;
      frog.classList.add("frog--squish");
      frog.innerHTML = dbugSvg("happy", scale);
    }

    // ~70ms — tongue out toward bug; reel bug in
    setTimeout(function () {
      if (frog) {
        frog.classList.remove("frog--squish");
        frog.innerHTML = dbugSvg("tongue1", scale);
      }

      if (pond && bug && stage) {
        var pr = pond.getBoundingClientRect();
        var fr = frog
          ? frog.getBoundingClientRect()
          : stage.getBoundingClientRect();
        var br = bug.getBoundingClientRect();
        var x1 = fr.left + fr.width * 0.5 - pr.left;
        var y1 = fr.top + fr.height * 0.45 - pr.top;
        var x2 = br.left + br.width * 0.5 - pr.left;
        var y2 = br.top + br.height * 0.5 - pr.top;
        var dx = x2 - x1;
        var dy = y2 - y1;
        var len = Math.sqrt(dx * dx + dy * dy) || 1;
        var angle = (Math.atan2(dy, dx) * 180) / Math.PI;

        var lash = document.createElement("div");
        lash.className = "tongue-lash";
        lash.style.left = x1 + "px";
        lash.style.top = y1 + "px";
        lash.style.width = "0px";
        lash.style.transform = "rotate(" + angle + "deg)";
        pond.appendChild(lash);
        void lash.offsetWidth;
        lash.style.width = len + "px";
        lash.classList.add("tongue-lash--out");

        bug.style.setProperty("--reel-x", x1 - (br.left + br.width / 2 - pr.left) + "px");
        bug.style.setProperty("--reel-y", y1 - (br.top + br.height / 2 - pr.top) + "px");
        bug.classList.add("pond-bug--reel");

        setTimeout(function () {
          if (frog) frog.innerHTML = dbugSvg("tongue2", scale);
          lash.classList.add("tongue-lash--retract");
          lash.style.width = "0px";
        }, 90);

        setTimeout(function () {
          if (lash.parentNode) lash.parentNode.removeChild(lash);
        }, 200);
      } else if (bug) {
        bug.classList.add("pond-bug--eaten");
        if (frog) frog.innerHTML = dbugSvg("tongue2", scale);
      }
    }, 70);

    // ~260ms — gulp squash/stretch, bug gone, happy face
    setTimeout(function () {
      if (bug) {
        bug.classList.remove("pond-bug--reel");
        bug.classList.add("pond-bug--gone");
      }
      if (frog) {
        frog.innerHTML = dbugSvg("happy", scale);
        frog.classList.add("frog--gulp");
      }
      spawnPlusOne(frog || stage);
    }, 260);

    // ~320ms — progress square pops green
    setTimeout(function () {
      popProgressSquare(bugIndex);
    }, 320);

    // cleanup gulp class
    setTimeout(function () {
      if (frog) frog.classList.remove("frog--gulp", "frog--squish");
    }, 420);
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
   * Wrong juice: zigzag flee, frog flinch → sad, code card shake, strike flash.
   */
  function playWrongFx(rootEl, opts) {
    opts = opts || {};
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

    if (prefersReducedMotion()) {
      if (bug) bug.classList.add("pond-bug--gone");
      if (frog) frog.innerHTML = dbugSvg("sad", scale);
      flashStrike(strikeIndex);
      return;
    }

    // Frog flinches, then settles on sad
    if (frog) {
      frog.innerHTML = dbugSvg("happy", scale);
      frog.classList.remove("frog--flinch");
      void frog.offsetWidth;
      frog.classList.add("frog--flinch");
      setTimeout(function () {
        frog.innerHTML = dbugSvg("sad", scale);
      }, 110);
      setTimeout(function () {
        frog.classList.remove("frog--flinch");
      }, 320);
    }

    // Bug zigzags off-screen
    if (bug) {
      bug.classList.remove("pond-bug--flee", "pond-bug--zigzag");
      void bug.offsetWidth;
      bug.classList.add("pond-bug--zigzag");
    }

    // Code card horizontal shake
    if (card) {
      card.classList.remove("code-shake");
      void card.offsetWidth;
      card.classList.add("code-shake");
      setTimeout(function () {
        card.classList.remove("code-shake");
      }, 280);
    }

    // Strike square flashes red
    flashStrike(strikeIndex);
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
      logo: LOGO,
      logoMark: LOGO_MARK,
    },
    svgFromMap: svgFromMap,
    dbugSvg: dbugSvg,
    lilySvg: lilySvg,
    beetleSvg: beetleSvg,
    logoSvg: logoSvg,
    dbugOnPad: dbugOnPad,
    bugSilhouettes: bugSilhouettes,
    firefliesHtml: firefliesHtml,
    pondScene: pondScene,
    prefersReducedMotion: prefersReducedMotion,
    playCorrectFx: playCorrectFx,
    playWrongFx: playWrongFx,
  };
})(typeof window !== "undefined" ? window : globalThis);
