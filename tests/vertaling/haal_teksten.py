# Haalt zichtbare tekstfragmenten uit de JS/HTML van de app (template-literals en strings), los van tags en ${...}.
import json, os, re, sys
WEB = sys.argv[1]
NL = set("""aan uit het een de van voor met niet geen je jij wordt naar op bij als ook nog dan maar kies klik zet staat lamp lampen
kleur kleuren kanaal kanalen licht muziek nummer geluid alleen eerst hier zelf nu of dat die zijn wat waar hoe mee laden opslaan verwijderen
toevoegen instellen wacht hoort speler invoer uitvoer apparaat leren koppeling standaard nieuwe nieuw scène scènes alle keer seconden tijd snel
langzaam rustig druk knop knoppen deze dit er heb hebt kan kun kunt moet moeten worden komt gaat even vanzelf steeds elke welke waarom omdat
terwijl zonder tussen boven onder links rechts midden laag lagen groep groepen naam opnieuw verbonden verbinding luisteren afspelen vooruit
gekozen gebruik gebruikt verder klaar fout bezig zoeken gevonden telefoon computer""".split())
def fragmenten(bron):
    uit = []
    i, n = 0, len(bron)
    while i < n:
        c = bron[i]
        if bron.startswith("//", i):
            j = bron.find("\n", i); i = n if j < 0 else j; continue
        if bron.startswith("/*", i):
            j = bron.find("*/", i + 2); i = n if j < 0 else j + 2; continue
        if c in "'\"":
            j = i + 1
            while j < n and bron[j] != c:
                j += 2 if bron[j] == "\\" else 1
            uit.append(bron[i + 1:j]); i = j + 1; continue
        if c == "`":
            j, buf, diepte = i + 1, "", 0
            while j < n and bron[j] != "`":
                if bron.startswith("${", j):
                    buf += "\x00"; d = 1; j += 2
                    while j < n and d:
                        if bron[j] == "{": d += 1
                        elif bron[j] == "}": d -= 1
                        elif bron[j] == "`":     # geneste template: overslaan
                            k = j + 1
                            while k < n and bron[k] != "`": k += 1
                            j = k
                        j += 1
                    continue
                buf += bron[j]; j += 1
            uit.append(buf); i = j + 1; continue
        i += 1
    res = []
    for f in uit:
        for stuk in re.split(r"<[^>]*>|^[^<]*?\"?>(?=[^>]*$)|^[^<>]*\">", f):
            if stuk is None: continue
            stuk = re.sub(r"\s+", " ", stuk.replace("\\n", " ")).strip()
            stuk = re.sub(r'^"?>\s*', "", stuk)
            k = iter(range(10)); stuk = re.sub("\x00", lambda m: "{%d}" % next(k, 9), stuk)
            woorden = set(re.findall(r"[a-zà-ÿ]+", stuk.lower()))
            if len(stuk) > 1 and woorden & NL and not re.search(r"[};=]|=>|\.js$|^/api|^[\w.#\[\]-]+$", re.sub(r"\{\d\}", "", stuk)):
                res.append(stuk)
    return res
alle = {}
for wortel, _, bestanden in os.walk(WEB):
    for b in bestanden:
        if b.endswith((".js", ".html")) and b != "taal-en.js":
            p = os.path.join(wortel, b)
            for f in fragmenten(open(p, encoding="utf-8").read()):
                alle.setdefault(f, os.path.relpath(p, WEB))
json.dump(alle, open(sys.argv[2], "w"), ensure_ascii=False, indent=0)
print(len(alle))
