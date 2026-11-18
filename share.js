/**
 * Dbug share card — offscreen canvas 1080×1350 PNG (no html2canvas).
 */
(function (global) {
  var W = 1080;
  var H = 1350;
  var BORDER = 12;

  var BANDS = [
    { y0: 0, y1: 0.18, c: "#0b1622" },
    { y0: 0.18, y1: 0.34, c: "#0e1e2a" },
    { y0: 0.34, y1: 0.5, c: "#112630" },
    { y0: 0.5, y1: 0.66, c: "#123f36" },
    { y0: 0.66, y1: 0.82, c: "#0f362f" },
    { y0: 0.82, y1: 1, c: "#081c18" },
  ];

  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r || 0, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawBands(ctx) {
    for (var i = 0; i < BANDS.length; i++) {
      var b = BANDS[i];
      ctx.fillStyle = b.c;
      ctx.fillRect(0, Math.round(b.y0 * H), W, Math.round((b.y1 - b.y0) * H) + 1);
    }
  }

  function drawStars(ctx, seed) {
    var rng = seed || 12;
    function next() {
      rng = (rng * 1103515245 + 12345) & 0x7fffffff;
      return rng / 0x7fffffff;
    }
    for (var i = 0; i < 48; i++) {
      var x = Math.floor(BORDER + 20 + next() * (W - BORDER * 2 - 40));
      var y = Math.floor(BORDER + 16 + next() * 180);
      var s = next() > 0.85 ? 3 : 2;
      ctx.fillStyle =
        next() > 0.7 ? "rgba(242,210,75,0.55)" : "rgba(215,239,228,0.55)";
      ctx.fillRect(x, y, s, s);
    }
  }

  function drawScanlines(ctx) {
    ctx.fillStyle = "rgba(0,0,0,0.14)";
    for (var y = 0; y < H; y += 3) {
      ctx.fillRect(0, y, W, 1);
    }
  }

  function drawBorder(ctx) {
    ctx.strokeStyle = "#2a6b5a";
    ctx.lineWidth = BORDER;
    ctx.strokeRect(BORDER / 2, BORDER / 2, W - BORDER, H - BORDER);
  }

  function spaced(s) {
    return String(s)
      .split("")
      .join(" ");
  }

  function ensureFonts() {
    if (!document.fonts || !document.fonts.load) {
      return Promise.resolve();
    }
    return Promise.all([
      document.fonts.load('700 60px "JetBrains Mono"'),
      document.fonts.load('700 42px "JetBrains Mono"'),
      document.fonts.load('700 28px "JetBrains Mono"'),
      document.fonts.load('400 22px "JetBrains Mono"'),
    ]).catch(function () {});
  }

  function rankLabel(percentile) {
    if (!percentile || isNaN(percentile.total)) return "—";
    if (percentile.total < 20) return "EARLY BIRD";
    var top = Math.max(0, Math.min(100, 100 - percentile.betterThan));
    return "TOP " + top + "%";
  }

  function formatTime(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  function tileColors(fed, colourBlind) {
    if (colourBlind) {
      return fed
        ? { bg: "#0f2740", border: "#4ea1ff", mark: "#4ea1ff" }
        : { bg: "#2a1a0e", border: "#ff9f43", mark: "#ff9f43" };
    }
    return fed
      ? { bg: "#123f36", border: "#6fd99a", mark: "#6fd99a" }
      : { bg: "#2a1416", border: "#ff6b6b", mark: "#ff6b6b" };
  }

  function drawText(ctx, text, x, y, opts) {
    opts = opts || {};
    ctx.font =
      (opts.weight || "700") +
      " " +
      (opts.size || 28) +
      'px "JetBrains Mono", monospace';
    ctx.fillStyle = opts.color || "#d7efe4";
    ctx.textAlign = opts.align || "left";
    ctx.textBaseline = opts.baseline || "alphabetic";
    ctx.fillText(text, x, y);
  }

  function drawFireflyDot(ctx, x, y, scale) {
    scale = scale || 4;
    var S = global.DbugSprites;
    if (S && S.maps && S.maps.firefly) {
      S.drawPixelMap(ctx, S.maps.firefly, x, y, scale, "bug", { glowY: true });
      return;
    }
    ctx.fillStyle = "#f2d24b";
    ctx.fillRect(x, y, scale, scale);
  }

  /**
   * @param {object} opts
   * @returns {Promise<{canvas:HTMLCanvasElement, blob:Blob, file:File}>}
   */
  function renderShareImage(opts) {
    opts = opts || {};
    var dayNum = (opts.dayIndex || 0) + 1;
    var fed = opts.fed || 0;
    var marks = opts.marks || [];
    var puzzles = opts.puzzles || [];
    var strikes = opts.strikes || 0;
    var zen = !!opts.zen;
    var colourBlind = !!opts.colourBlind;
    var url = opts.url || "dbug.gg";
    var timeStr = zen ? "ZEN" : formatTime(opts.timeSeconds);
    var rank = rankLabel(opts.percentile);

    return ensureFonts().then(function () {
      var canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      var ctx = canvas.getContext("2d");
      ctx.imageSmoothingEnabled = false;

      drawBands(ctx);
      drawStars(ctx, dayNum * 97 + fed * 13);
      drawScanlines(ctx);
      drawBorder(ctx);

      var S = global.DbugSprites;
      var padX = 64;
      var y = 56;

      // Logo + day
      if (S && S.maps && S.maps.logo) {
        var logoScale = 8;
        var logoSize = S.mapSize(S.maps.logo, logoScale);
        var logoX = Math.round((W - logoSize.w) / 2);
        S.drawPixelMap(ctx, S.maps.logo, logoX, y, logoScale, "frog");
        y += logoSize.h + 18;
      }

      drawText(ctx, "#" + dayNum + "  ·  " + fed + "/5", W / 2, y + 28, {
        size: 28,
        color: "#8fb8a8",
        align: "center",
      });
      y += 56;

      drawText(ctx, spaced("BUGS EATEN"), W / 2, y + 22, {
        size: 22,
        color: "#8fb8a8",
        align: "center",
        letterSpacing: true,
      });
      y += 40;

      ctx.font = '700 92px "JetBrains Mono", monospace';
      var fedPart = String(fed) + " ";
      var slashPart = "/ 5";
      var fedW = ctx.measureText(fedPart).width;
      var slashW = ctx.measureText(slashPart).width;
      var scoreLeft = Math.round((W - (fedW + slashW)) / 2);
      drawText(ctx, fedPart, scoreLeft, y + 70, {
        size: 92,
        color: "#f4fff8",
        align: "left",
      });
      drawText(ctx, slashPart, scoreLeft + fedW, y + 70, {
        size: 92,
        color: "#4a7a6a",
        align: "left",
      });
      y += 110;

      // Bug tiles
      var tile = 132;
      var gap = 18;
      var rowW = tile * 5 + gap * 4;
      var tx0 = Math.round((W - rowW) / 2);
      for (var i = 0; i < 5; i++) {
        var isFed = marks[i] === "fed";
        var cols = tileColors(isFed, colourBlind);
        var tx = tx0 + i * (tile + gap);
        var ty = y;
        ctx.fillStyle = cols.bg;
        ctx.fillRect(tx, ty, tile, tile);
        ctx.strokeStyle = cols.border;
        ctx.lineWidth = 6;
        ctx.strokeRect(tx + 3, ty + 3, tile - 6, tile - 6);

        var tier =
          puzzles[i] && puzzles[i].tier ? puzzles[i].tier : "easy";
        var kind =
          S && S.bugKindForTier ? S.bugKindForTier(tier) : "ant";
        var bugMap =
          S && S.maps && S.maps[kind] ? S.maps[kind] : null;
        if (bugMap) {
          var bugScale = kind === "dragonfly" ? 7 : kind === "firefly" ? 10 : 9;
          var bsz = S.mapSize(bugMap, bugScale);
          var bx = Math.round(tx + (tile - bsz.w) / 2);
          var by = Math.round(ty + (tile - bsz.h) / 2 - 8);
          S.drawPixelMap(ctx, bugMap, bx, by, bugScale, "bug", {
            alpha: isFed ? 1 : 0.35,
            glowY: isFed && kind === "firefly",
          });
        }

        drawText(ctx, isFed ? "✓" : "✕", tx + tile / 2, ty + tile - 18, {
          size: 28,
          color: cols.mark,
          align: "center",
        });
      }
      y += tile + 36;

      // Fat Dbug on lily
      if (S && S.maps) {
        var padScale = 10;
        var frogScale = 12;
        var lilySize = S.mapSize(S.maps.lily, padScale);
        var frogSize = S.mapSize(S.maps.happy, frogScale);
        var stageW = Math.max(lilySize.w, frogSize.w);
        var stageX = Math.round((W - stageW) / 2);
        var lilyX = Math.round(stageX + (stageW - lilySize.w) / 2);
        var lilyY = y + frogSize.h - 28;
        S.drawPixelMap(ctx, S.maps.lily, lilyX, lilyY, padScale, "lily");
        var frogX = Math.round(stageX + (stageW - frogSize.w) / 2);
        S.drawPixelMap(ctx, S.maps.happy, frogX, y, frogScale, "frog");

        // Ambient fireflies around frog
        drawFireflyDot(ctx, frogX - 48, y + 40, 5);
        drawFireflyDot(ctx, frogX + frogSize.w + 20, y + 70, 4);
        drawFireflyDot(ctx, frogX + frogSize.w - 10, y + 10, 5);
        drawFireflyDot(ctx, frogX - 20, lilyY + 10, 4);

        y = lilyY + lilySize.h + 36;
      } else {
        y += 220;
      }

      // Stats panel
      var panelW = W - padX * 2;
      var panelH = 120;
      var px = padX;
      var py = y;
      ctx.fillStyle = "rgba(6,20,17,0.72)";
      ctx.strokeStyle = "#2a6b5a";
      ctx.lineWidth = 4;
      roundRect(ctx, px, py, panelW, panelH, 8);
      ctx.fill();
      ctx.stroke();

      var colW = panelW / 3;
      var stats = [
        { k: "TIME", v: timeStr, c: "#f2d24b" },
        { k: "RANK", v: rank, c: "#6fd99a" },
        { k: "STRIKES", v: String(strikes), c: "#ff6b6b" },
      ];
      for (var si = 0; si < 3; si++) {
        var cx = px + colW * si + colW / 2;
        drawText(ctx, spaced(stats[si].k), cx, py + 36, {
          size: 16,
          color: "#8fb8a8",
          align: "center",
        });
        var vSize = String(stats[si].v).length > 8 ? 26 : 36;
        drawText(ctx, stats[si].v, cx, py + 84, {
          size: vSize,
          color: stats[si].c,
          align: "center",
        });
      }
      y += panelH + 48;

      drawText(ctx, "CAN YOU BEAT DBUG?", W / 2, y + 28, {
        size: 28,
        color: "#6fd99a",
        align: "center",
      });
      y += 52;
      drawText(ctx, url.replace(/^https?:\/\//, "").replace(/\/$/, ""), W / 2, y + 22, {
        size: 22,
        color: "#8fb8a8",
        align: "center",
      });

      // Re-draw border/scanlines lightly on top edge only already done
      drawBorder(ctx);

      return new Promise(function (resolve, reject) {
        canvas.toBlob(function (blob) {
          if (!blob) {
            reject(new Error("toBlob failed"));
            return;
          }
          var file = new File([blob], "dbug-" + dayNum + ".png", {
            type: "image/png",
          });
          resolve({ canvas: canvas, blob: blob, file: file });
        }, "image/png");
      });
    });
  }

  function canShareFile(file) {
    try {
      return !!(
        navigator.share &&
        navigator.canShare &&
        file &&
        navigator.canShare({ files: [file] })
      );
    } catch (e) {
      return false;
    }
  }

  global.DbugShare = {
    WIDTH: W,
    HEIGHT: H,
    renderShareImage: renderShareImage,
    canShareFile: canShareFile,
    rankLabel: rankLabel,
  };
})(typeof window !== "undefined" ? window : globalThis);
