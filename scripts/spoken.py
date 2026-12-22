"""Turns a narration as it is written into what the voice should say. The scripts can keep the written forms
("Cosimo I", "siglo XVI", "a. C.") and the voice reads "Cosimo primero", "siglo dieciséis", "antes de Cristo".
- Regnal numbers after a name: es primero … décimo, then once, doce … (Luis catorce); it primo, secondo …
  (Clemente dodicesimo); en the First, the Second … (Pope Clement the Twelfth).
- Centuries: es "siglo V" → siglo quinto, "siglo XVI" → siglo dieciséis (also "siglos XV y XVI", "del XIV");
  it "XVI secolo" → sedicesimo secolo; en "XVI century" → sixteenth century.
- Era abbreviations: es a. C. / d. C., it a.C. / d.C., en BC / AD.
- Year ranges with a dash: es 1495 a 1498, it 1495 al 1498, en 1495 to 1498.
Anything it cannot read (a Roman numeral elsewhere) stays, and check_narrations.py reports it."""
import re

ES_ORD = ["", "primero", "segundo", "tercero", "cuarto", "quinto", "sexto", "séptimo", "octavo", "noveno", "décimo"]
ES_CARD = ["", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce", "trece",
           "catorce", "quince", "dieciséis", "diecisiete", "dieciocho", "diecinueve", "veinte", "veintiuno", "veintidós",
           "veintitrés", "veinticuatro", "veinticinco", "veintiséis", "veintisiete", "veintiocho", "veintinueve", "treinta"]
IT_ORD = ["", "primo", "secondo", "terzo", "quarto", "quinto", "sesto", "settimo", "ottavo", "nono", "decimo",
          "undicesimo", "dodicesimo", "tredicesimo", "quattordicesimo", "quindicesimo", "sedicesimo", "diciassettesimo",
          "diciottesimo", "diciannovesimo", "ventesimo", "ventunesimo", "ventiduesimo", "ventitreesimo",
          "ventiquattresimo", "venticinquesimo", "ventiseiesimo", "ventisettesimo", "ventottesimo", "ventinovesimo",
          "trentesimo"]
EN_ORD = ["", "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh",
          "twelfth", "thirteenth", "fourteenth", "fifteenth", "sixteenth", "seventeenth", "eighteenth", "nineteenth",
          "twentieth", "twenty-first", "twenty-second", "twenty-third", "twenty-fourth", "twenty-fifth", "twenty-sixth",
          "twenty-seventh", "twenty-eighth", "twenty-ninth", "thirtieth"]
VALUES = {"I": 1, "V": 5, "X": 10, "L": 50, "C": 100, "D": 500, "M": 1000}
ROMAN = r"(?:X{0,3})(?:IX|IV|V?I{0,3})"          # 1 to 39: centuries and regnal numbers
WORD = r"[A-ZÀ-Ý][a-zà-ÿ'’]+"                    # a capitalised name before a regnal number


def value(roman):
    total = 0
    for a, b in zip(roman, roman[1:] + " "):
        v = VALUES[a]
        total += -v if b != " " and VALUES[b] > v else v
    return total


def lone_i(m, text):
    """A lone "I" after the first word of a sentence is the English pronoun or the Italian article."""
    return m.group("r") == "I" and re.search(r"(?:^|[.!?:;]\s+)$", text[:m.start("n")]) is not None


def era(text, pattern, words):
    """An era abbreviation in words; when its full stop also ended the sentence, the sentence still ends."""
    text = re.sub(r"\b" + pattern + r"(?=\s+[A-ZÀ-Ý¿¡])", words + ".", text)
    return re.sub(r"\b" + pattern + r"(?![\w])", words, text)


def es_number(n):
    return ES_ORD[n] if n <= 10 else ES_CARD[n]


def spoken(text, lang):
    def num(m, group="r"):
        return value(m.group(group))

    if lang == "es":
        # siglo V, siglos XV y XVI, del siglo XIII y principios del XIV
        def century(m):
            words = re.sub(rf"\b({ROMAN})\b", lambda r: es_number(value(r.group(1))) if r.group(1) else r.group(0), m.group(0))
            return words
        text = re.sub(rf"\bsiglos?\s+(?:{ROMAN})\b(?:\s*(?:,|y|al|a|o)\s+(?:(?:el|del|principios del|finales del|mediados del)\s+)?(?:{ROMAN})\b)*",
                      century, text)
        text = re.sub(rf"\b(principios|finales|mediados|comienzos)\s+del\s+(?P<r>{ROMAN})\b(?=[\s,.;])",
                      lambda m: f"{m.group(1)} del {es_number(num(m))}" if m.group('r') else m.group(0), text)
        text = re.sub(rf"(?<=\b)(?P<n>{WORD})\s+(?P<r>{ROMAN})(?![\w'’])",
                      lambda m: f"{m.group('n')} {es_number(num(m))}" if m.group('r') else m.group(0), text)
        text = era(text, r"a\.\s?C\.", "antes de Cristo")
        text = era(text, r"d\.\s?C\.", "después de Cristo")
        text = re.sub(r"\b(\d{3,4})\s*[-–]\s*(\d{2,4})\b", r"\1 a \2", text)
    elif lang == "it":
        text = re.sub(rf"\b(?P<r>{ROMAN})\s+(?=secol[oi]\b)", lambda m: IT_ORD[num(m)] + " " if m.group('r') else m.group(0), text)
        text = re.sub(rf"(?P<n>{WORD})\s+(?P<r>{ROMAN})(?![\w'’])",
                      lambda m: f"{m.group('n')} {IT_ORD[num(m)]}" if m.group('r') and not lone_i(m, text) else m.group(0), text)
        text = era(text, r"a\.\s?C\.", "avanti Cristo")
        text = era(text, r"d\.\s?C\.", "dopo Cristo")
        text = re.sub(r"\b(\d{3,4})\s*[-–]\s*(\d{2,4})\b", r"\1 al \2", text)
    elif lang == "en":
        text = re.sub(rf"\b(?P<r>{ROMAN})\s+(?=centur(?:y|ies)\b)", lambda m: EN_ORD[num(m)] + " " if m.group('r') else m.group(0), text)
        text = re.sub(rf"(?P<n>{WORD})\s+(?P<r>{ROMAN})(?![\w'’])",
                      lambda m: f"{m.group('n')} the {EN_ORD[num(m)].capitalize()}" if m.group('r') and not lone_i(m, text) else m.group(0), text)
        text = era(text, r"B\.?C\.?E?\.?", "before Christ")
        text = re.sub(r"\bA\.?D\.?\s+(\d+)", r"\1 after Christ", text)
        text = re.sub(r"\b(\d+(?:st|nd|rd|th)? centur(?:y|ies))\s+A\.?D\.?(?![\w])", r"\1 after Christ", text)
        text = re.sub(r"(?<![\w.])A\.?D\.?(?![\w])", "after Christ", text)
        text = re.sub(r"\b(\d{3,4})\s*[-–]\s*(\d{2,4})\b", r"\1 to \2", text)
    return text
