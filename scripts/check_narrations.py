#!/usr/bin/env python3
"""Checks the narration scripts before they are turned into audio. The voice reads them after spoken.py turns
the usual written forms into words ("Cosimo I" → Cosimo primero, "siglo V" → siglo quinto, "a. C." → antes de
Cristo, "1495-1498" → 1495 a 1498); what is left must already be written as it is said:
- no Roman numerals spoken.py could not read;
- no other abbreviations or symbols: "kilómetros" (not "km"), "por ciento" (not "%"), no "St.", "etc.", "n.º".
- Spanish uses "tú" (no voseo).
- Each monument has the three languages, between 700 and 1900 characters, and a unique id.
Run: python3 scripts/check_narrations.py [files or folders]   (default: narrations/)
generate_audio.py runs the same checks and generates nothing when one fails. Stdlib only."""
import json
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from spoken import spoken  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[1]
LANGS = ("es", "en", "it")
MIN_CHARS, MAX_CHARS = 700, 1900
ROMAN = re.compile(r"(?<![\w'’])(?=[IVXLCDM]+(?![\w'’]))M{0,3}(?:CM|CD|D?C{0,3})(?:XC|XL|L?X{0,3})(?:IX|IV|V?I{0,3})(?![\w'’])")
COMMON = [
    (re.compile(r"\b\d+\s*[-–—]\s*\d+\b"), "a range written with a dash: say it in words"),
    (re.compile(r"%"), "the % sign: write it in words"),
    (re.compile(r"\d+\s*(?:km|m|cm|mm|kg|ha|m²|m2|km²)(?![\w])"), "a unit abbreviation: write it in words"),
    (re.compile(r"\d+\s*[.]?[ºª°]"), "an ordinal or degree sign: write it in words"),
    (re.compile(r"\b(?:etc|approx|aprox|ca|c)\.(?=\s|$)", re.I), "an abbreviation: write it in words"),
    (re.compile(r"&|\+|/|\(|\)|\[|\]|\*|#|@"), "a symbol or parenthesis the voice would read oddly"),
]
BY_LANG = {
    "es": [
        (re.compile(r"\b[ad]\.\s?C\.", re.I), "a. C. / d. C.: write antes de Cristo / después de Cristo"),
        (re.compile(r"\b(?:Sr|Sra|Dr|Sta|Sto|S|n\.º|núm|aprox)\.(?=\s)"), "an abbreviation: write it in words"),
        (re.compile(r"(?<![\wáéíóúñ])(vos|podés|tenés|querés|sabés|mirás|recorrés|observás|pasás|fijate|detenete|mirá|imaginá|"
                    r"observá|descubrí|empezá|entrá|bajá|salí|bordeá|seguí|llevá|pensá|probá|abrí|ajustá|tocá|elegí|cruzá|"
                    r"subí|caminá|tomá|girá|deslizá|acercate|asomate|caminá|recorré|escuchá|sentí)(?![\wáéíóúñ])", re.I),
         "voseo: Dimmi speaks with tú"),
    ],
    "en": [
        (re.compile(r"\b(?:B\.?C\.?E?|A\.?D\.?|C\.?E\.?)(?![\w])"), "BC / AD: write before Christ / after Christ, or say it in words"),
        (re.compile(r"\b(?:St|Mt|Dr|Mr|Mrs|No|approx)\.(?=\s)"), "an abbreviation: write it in words"),
    ],
    "it": [
        (re.compile(r"\b[ad]\.\s?C\.", re.I), "a.C. / d.C.: write avanti Cristo / dopo Cristo"),
        (re.compile(r"\b(?:S|Sig|Dott|n)\.(?=\s)"), "an abbreviation: write it in words"),
    ],
}


def roman(text, lang):
    found = []
    for m in ROMAN.finditer(text):
        word = m.group(0)
        if not word:
            continue
        # a lone "I" is the English pronoun or the Italian article, unless it follows a name (Cosimo I)
        if word == "I" and lang in ("en", "it") and not re.search(r"[A-ZÀ-Ý][a-zà-ÿ]+\s$", text[:m.start()]):
            continue
        found.append(word)
    return found


def problems(entries, where):
    out, seen = [], set()
    if not isinstance(entries, list):
        return [f"{where}: must be a list of monuments"]
    for entry in entries:
        slug = entry.get("id", "")
        label = f"{where}: {slug or '?'}"
        if not re.fullmatch(r"[a-z0-9][a-z0-9_-]*", slug):
            out.append(f"{label}: invalid id")
        if slug in seen:
            out.append(f"{label}: repeated id")
        seen.add(slug)
        texts = entry.get("narrations", {})
        for lang in LANGS:
            written = (texts.get(lang) or "").strip()
            text = spoken(written, lang)
            if not written:
                out.append(f"{label} [{lang}]: missing")
                continue
            if not MIN_CHARS <= len(written) <= MAX_CHARS:
                out.append(f"{label} [{lang}]: {len(written)} characters (between {MIN_CHARS} and {MAX_CHARS})")
            for word in roman(text, lang):
                out.append(f"{label} [{lang}]: Roman numeral “{word}”: write it as it is said")
            for rule, why in COMMON + BY_LANG[lang]:
                m = rule.search(text)
                if m:
                    out.append(f"{label} [{lang}]: “{m.group(0)}”: {why}")
    return out


def files(args):
    paths = [pathlib.Path(a) for a in args] or [ROOT / "narrations"]
    for p in paths:
        yield from (sorted(p.rglob("*.json")) if p.is_dir() else [p])


def check(args=()):
    out, ids = [], {}
    for f in files(args):
        entries = json.loads(f.read_text(encoding="utf-8"))
        out += problems(entries, f.name)
        for e in entries if isinstance(entries, list) else []:
            if e.get("id") in ids and ids[e["id"]] != f.name:
                out.append(f"{f.name}: {e['id']}: id also used in {ids[e['id']]}")
            ids.setdefault(e.get("id"), f.name)
    return out, len(ids)


if __name__ == "__main__":
    found, count = check(sys.argv[1:])
    for p in found:
        print("NARRATION:", p)
    if found:
        print(f"FAIL: {len(found)} problems")
        sys.exit(1)
    print(f"PASS: {count} monuments, every text reads as it should")
