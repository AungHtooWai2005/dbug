"""
Dbug answer builder.

Reads puzzles.src.json (puzzles WITHOUT answers), runs every snippet,
and writes puzzles.json with the real output filled in as `answer`.

Usage (from the project root):
    python3 tools/build_answers.py
    python3 tools/build_answers.py path/to/puzzles.src.json path/to/puzzles.json

Fails loudly if any snippet:
  - raises an error
  - prints nothing, prints more than one line, or prints an empty line
  - is longer than 10 lines or has a line over 35 characters
  - has a duplicate id
  - or if a day doesn't have exactly 5 puzzles in tier order
"""
import contextlib
import io
import json
import sys

MAX_LINES = 10
MAX_COLS = 35
TIER_ORDER = ["easy", "easy", "medium", "hard", "abyss"]


def run(code):
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        exec(compile(code, "<snippet>", "exec"), {"__name__": "__snippet__"})
    return buf.getvalue()


def main():
    src = sys.argv[1] if len(sys.argv) > 1 else "puzzles.src.json"
    dst = sys.argv[2] if len(sys.argv) > 2 else "puzzles.json"
    data = json.load(open(src, encoding="utf-8"))

    errors, seen = [], set()
    for d, day in enumerate(data["days"]):
        tiers = [p["tier"] for p in day]
        if tiers != TIER_ORDER:
            errors.append(f"day {d + 1}: tiers are {tiers}, expected {TIER_ORDER}")
        for p in day:
            pid = p["id"]
            where = f"day {d + 1} / {pid}"
            if pid in seen:
                errors.append(f"{where}: duplicate id")
            seen.add(pid)

            lines = p["code"].split("\n")
            if len(lines) > MAX_LINES:
                errors.append(f"{where}: {len(lines)} lines (max {MAX_LINES})")
            for ln in lines:
                if len(ln) > MAX_COLS:
                    errors.append(f"{where}: line too long ({len(ln)}): {ln!r}")

            try:
                out = run(p["code"])
            except Exception as e:  # noqa: BLE001
                errors.append(f"{where}: raised {type(e).__name__}: {e}")
                continue

            out_lines = out.rstrip("\n").split("\n") if out else []
            if len(out_lines) != 1:
                errors.append(f"{where}: printed {len(out_lines)} lines (must be exactly 1)")
                continue
            if out_lines[0].strip() == "":
                errors.append(f"{where}: printed an empty line")
                continue
            p["answer"] = out_lines[0]

    if errors:
        print("❌ build failed:\n  " + "\n  ".join(errors))
        sys.exit(1)

    json.dump(data, open(dst, "w", encoding="utf-8"), indent=2, ensure_ascii=False)
    total = sum(len(day) for day in data["days"])
    print(f"✅ {total} puzzles across {len(data['days'])} days → {dst}")


if __name__ == "__main__":
    main()
