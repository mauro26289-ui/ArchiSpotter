#!/usr/bin/env python3
"""Generate ArchiSpotter narration MP3s with ElevenLabs. Stdlib only.
--input takes a file or a folder of narration files (narrations/cities/ has one per city). Before spending
anything, every text is checked (check_narrations.py) and the voice gets it as it should be said (spoken.py:
"Cosimo I" is read Cosimo primero, "siglo V" siglo quinto). With the key, it also shows the characters the batch
needs and those left in the ElevenLabs plan, and stops when they are not enough."""
import argparse
import json
import os
import pathlib
import re
import sys
import time
import urllib.error
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from spoken import spoken  # noqa: E402
import check_narrations  # noqa: E402
VOICES = {
    "en": "zzAIcrq5pp7webLI6ptl",  # Maya
    "it": "nH7uLS5UdEnvKEOAXtlQ",  # Vittorio
    "es": "7nCYbNPCi8RLAKVnYEoO",  # Luisa
}

def remaining_characters():
    """Characters left this month, or None without a key or permission to read the subscription."""
    key = os.getenv("ELEVENLABS_API_KEY", "").strip()
    if not key:
        return None
    req = urllib.request.Request("https://api.elevenlabs.io/v1/user/subscription", headers={"xi-api-key": key})
    try:
        with urllib.request.urlopen(req, timeout=30) as response:
            sub = json.load(response)
        return int(sub["character_limit"]) - int(sub["character_count"])
    except Exception as exc:  # a key limited to text to speech cannot read it: go on without the figure
        print(f"(Could not read the ElevenLabs plan: {exc})")
        return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--input", default=str(ROOT / "narrations"), help="A narration file or a folder of them (default: all)")
    ap.add_argument("--output", default=str(ROOT / "audio"))
    ap.add_argument("--only", default="", help="Optional monument ids, comma separated; id:lang for one language")
    ap.add_argument("--language", choices=("all", "en", "es", "it"), default="all", help="Only generate one language, or all")
    ap.add_argument("--force", action="store_true", help="Regenerate existing files (costs credits)")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()
    found, _ = check_narrations.check([args.input])
    if found:
        for p in found:
            print("NARRATION:", p)
        raise ValueError(f"{len(found)} problems in the narration texts: nothing generated")
    data = []
    for f in check_narrations.files([args.input]):
        data += json.loads(f.read_text(encoding="utf-8"))
    only = {}
    for item in filter(None, (x.strip() for x in args.only.split(","))):
        slug, _, lang = item.partition(":")
        only.setdefault(slug, set())
        if lang:
            only[slug].add(lang)
        elif slug in only:
            only[slug] = set()
    unknown = set(only) - {m.get("id") for m in data}
    if unknown:
        raise ValueError(f"Not in the narration files: {', '.join(sorted(unknown))}")
    out = pathlib.Path(args.output)
    tasks = []
    seen = set()
    for monument in data:
        slug = monument.get("id", "")
        if not re.fullmatch(r"[a-z0-9][a-z0-9_-]*", slug):
            raise ValueError(f"Invalid monument id: {slug!r}")
        if only and slug not in only:
            continue
        for lang, voice in VOICES.items():
            if args.language != "all" and lang != args.language:
                continue
            if only and only[slug] and lang not in only[slug]:
                continue
            narrative = monument.get("narrations", {}).get(lang, "").strip()
            if not narrative:
                continue
            key = (slug, lang)
            if key in seen:
                raise ValueError(f"Duplicate audio: {slug}/{lang}")
            seen.add(key)
            path = out / f"{slug}-{lang}.mp3"
            tasks.append((slug, lang, voice, spoken(narrative, lang), path))
    if args.only and not tasks:
        raise ValueError(f"No narration found for {args.only!r}")
    print(f"Prepared {len(tasks)} narration(s).")
    missing = [(s, l, v, t, p) for s, l, v, t, p in tasks if args.force or not p.is_file() or p.stat().st_size == 0]
    needed = sum(len(t) for _, _, _, t, _ in missing)
    print(f"To generate: {len(missing)}; already present: {len(tasks)-len(missing)}; characters needed: {needed}")
    left = remaining_characters()
    if left is not None:
        print(f"Characters left in the ElevenLabs plan: {left}")
        if not args.dry_run and needed > left:
            raise RuntimeError(f"The batch needs {needed} characters and the plan has {left} left: nothing generated")
    if args.dry_run:
        for _, _, _, _, p in missing:
            print(f"DRY RUN: {p.name}")
        return
    if not missing:
        return
    key = os.getenv("ELEVENLABS_API_KEY", "").strip()
    if not key:
        raise RuntimeError("ELEVENLABS_API_KEY secret is missing")
    out.mkdir(parents=True, exist_ok=True)
    for idx, (slug, lang, voice, narrative, path) in enumerate(missing, 1):
        print(f"[{idx}/{len(missing)}] Generating {path.name} ({len(narrative)} characters)", flush=True)
        url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice}?output_format=mp3_44100_128"
        payload = json.dumps({
            "text": narrative,
            "model_id": "eleven_multilingual_v2",
            "voice_settings": {"stability": 0.55, "similarity_boost": 0.80, "style": 0.10, "use_speaker_boost": True},
        }).encode("utf-8")
        req = urllib.request.Request(url, data=payload, method="POST", headers={
            "xi-api-key": key,
            "Content-Type": "application/json",
            "Accept": "audio/mpeg",
        })
        for attempt in range(4):
            try:
                with urllib.request.urlopen(req, timeout=120) as response:
                    audio = response.read()
                if len(audio) < 1000:
                    raise RuntimeError("Unexpectedly small audio response")
                temp = path.with_suffix(".mp3.part")
                temp.write_bytes(audio)
                temp.replace(path)
                break
            except urllib.error.HTTPError as exc:
                detail = exc.read(800).decode("utf-8", "replace")
                if exc.code in (401, 402, 403, 422):
                    raise RuntimeError(f"ElevenLabs HTTP {exc.code} for {path.name}: {detail}") from None
                if attempt == 3:
                    raise RuntimeError(f"ElevenLabs HTTP {exc.code}: {detail}") from None
                time.sleep(2 ** attempt * 3)
            except (urllib.error.URLError, TimeoutError) as exc:
                if attempt == 3:
                    raise
                time.sleep(2 ** attempt * 3)
    print("Generation complete.")

if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        sys.exit(1)
