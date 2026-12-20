"""Generate src/theme-night.generated.css from src/index.css.

The light theme hard-codes some colours instead of using the --um-*
variables: the brown ink rgba(42,30,18,a) / #2A1E12 for text and borders,
and white/cream backgrounds. For every such declaration this writes a
dark-theme twin under .um-night, so the dark theme stays readable.
Rules that only apply to the old .um-dark theme are skipped.

Run from the frontend folder:  python3 scripts/gen-night-theme.py
"""
import re
from pathlib import Path

SRC = Path("src/index.css")
OUT = Path("src/theme-night.generated.css")

INK_RGBA = re.compile(r"rgba\(\s*42\s*,\s*30\s*,\s*18\s*,\s*([0-9.]+)\s*\)")
INK_HEX = re.compile(r"#2a1e12\b", re.I)

# Any near-white or cream colour: hex, rgb() or rgba(), or "white"
LIGHT_COLOR = re.compile(
    r"#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b|rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*(?:,\s*[0-9.]+\s*)?\)|(?<![-\w])white\b")


def darken_light(m):
    """Swap a near-white background colour for the dark card surface, keeping its alpha."""
    t = m.group(0)
    if t.lower() == "white":
        return "#2A231C"
    if t.startswith("#"):
        h = t[1:]
        if len(h) == 3:
            h = "".join(c * 2 for c in h)
        rgb, alpha = [int(h[i:i + 2], 16) for i in (0, 2, 4)], None
    else:
        nums = re.findall(r"[0-9.]+", t)
        rgb, alpha = [int(float(x)) for x in nums[:3]], (nums[3] if len(nums) > 3 else None)
    if sum(rgb) / 3 < 215 or min(rgb) < 180:  # creams count; post-it yellow doesn't
        return t
    if alpha is not None and float(alpha) < 0.5:  # a faint tint over a dark section
        return t
    return f"rgba(42,35,28,{alpha})" if alpha is not None else "#2A231C"


COLOR_PROPS = ("color", "border", "border-top", "border-bottom", "border-left", "border-right",
               "border-color", "outline", "box-shadow", "fill", "stroke", "text-decoration-color",
               "caret-color", "-webkit-text-fill-color")
BG_PROPS = ("background", "background-color")


def strip_comments(css):
    return re.sub(r"/\*.*?\*/", "", css, flags=re.S)


def blocks(css):
    """Yield (prelude, body) for top-level blocks, recursing into @media."""
    i, n = 0, len(css)
    while i < n:
        start = css.find("{", i)
        if start < 0:
            return
        prelude = css[i:start].strip()
        depth, j = 1, start + 1
        while j < n and depth:
            if css[j] == "{":
                depth += 1
            elif css[j] == "}":
                depth -= 1
            j += 1
        yield prelude, css[start + 1:j - 1]
        i = j


def decls(body):
    for part in body.split(";"):
        if ":" in part:
            prop, val = part.split(":", 1)
            yield prop.strip().lower(), val.strip()


def night_value(prop, val):
    if prop in COLOR_PROPS:
        new = INK_RGBA.sub(lambda m: f"rgba(243,234,216,{min(1.0, float(m.group(1)) * 1.6):.2f})", val)
        new = INK_HEX.sub("#F3EAD8", new)
        return new if new != val else None
    if prop in BG_PROPS:
        if re.fullmatch(r"var\(--um-ink\)(\s*!important)?", val):
            return "#3A3027" + (" !important" if "important" in val else "")
        if "url(" in val:
            return None
        new = INK_RGBA.sub(lambda m: f"rgba(243,234,216,{float(m.group(1)):.2f})", val)
        new = INK_HEX.sub("#0F0C09", new)
        new = LIGHT_COLOR.sub(darken_light, new)
        return new if new != val else None
    return None


def split_selectors(selectors):
    """Split a selector list at top-level commas only, not inside
    [attr="..."], quotes or parentheses such as rgba(250,245,236,1)."""
    parts, buf, depth, quote = [], "", 0, None
    for ch in selectors:
        if quote:
            if ch == quote:
                quote = None
        elif ch in "\"'":
            quote = ch
        elif ch in "([":
            depth += 1
        elif ch in ")]":
            depth -= 1
        elif ch == "," and depth == 0:
            parts.append(buf)
            buf = ""
            continue
        buf += ch
    parts.append(buf)
    return parts


def prefix(selectors):
    out = []
    for s in split_selectors(selectors):
        s = s.strip()
        if not s or ".um-dark" in s or ".um-night" in s or s.startswith("@") or "%" in s or s in ("from", "to"):
            continue
        if s in (":root", "html", "body"):
            out.append(f".um-night {s}" if s == "body" else ".um-night")
        else:
            out.append(f".um-night {s}")
    return ", ".join(out)


def rules(css):
    for prelude, body in blocks(css):
        if prelude.startswith("@media") or prelude.startswith("@supports"):
            inner = "\n".join(rules(body))
            if inner.strip():
                yield f"{prelude} {{\n{inner}\n}}"
            continue
        if prelude.startswith("@"):
            continue  # keyframes, font-face
        sel = prefix(prelude)
        if not sel:
            continue
        has_ink_bg = any(p in BG_PROPS and re.fullmatch(r"var\(--um-ink\)(\s*!important)?", v) for p, v in decls(body))
        out = []
        for prop, val in decls(body):
            nv = night_value(prop, val)
            if nv:
                out.append(f"  {prop}: {nv};")
            elif has_ink_bg and prop == "color" and "var(--um-cream)" in val:
                out.append(f"  color: #F3EAD8{' !important' if 'important' in val else ''};")
        if out:
            yield f"{sel} {{\n" + "\n".join(out) + "\n}"


css = strip_comments(SRC.read_text())
generated = "\n".join(rules(css))
OUT.write_text("/* Generated by scripts/gen-night-theme.py from index.css. Do not edit by hand. */\n" + generated + "\n")
print(f"{generated.count('{')} rules written to {OUT}")
