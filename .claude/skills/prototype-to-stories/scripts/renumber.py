#!/usr/bin/env python3
"""Give a feature's drafts requirement numbers that are unique across the feature. Run once.

usage: renumber.py <out> [--write]

Drafts written before requirement numbers became feature-wide start at R1 in every story. This
numbers them once, in story order (story 01 keeps R1…Rk, story 02 continues from k+1), and rewrites
every place a number appears in <out>/stories/NN-*.md:
  - the requirement lines `- [ ] **Rn.**`, `(proves …)`, the Trace table, and other `Rn` in the same draft;
  - a pointer into another draft, `story NN … Rn` or `story NN (Rn)`, through that draft's own table.
Then it sets manifest.json's last_requirement. A pointer it cannot read as one (`R4 of story 03`) is listed for
checking by hand: it would otherwise be read as this draft's own R4.

It refuses when any requirement has been posted (manifest.json `export.requirements` or `export.stories`):
a posted number is never changed. Without --write it prints the table and changes nothing.
"""
import json, re, sys, pathlib, collections

args = [a for a in sys.argv[1:] if not a.startswith("--")]
WRITE = "--write" in sys.argv
if len(args) != 1:
    sys.exit(__doc__)
OUT = pathlib.Path(args[0])
man_path = OUT / "manifest.json"
man = json.loads(man_path.read_text()) if man_path.exists() else {}
ex = man.get("export") or {}
if ex.get("requirements") or ex.get("stories"):
    sys.exit("renumber stopped: this feature has posted stories, and a posted requirement number never changes.")

files = sorted((OUT / "stories").glob("[0-9][0-9]-*.md"))
REQ = re.compile(r"^(- \[[ xX]\] \*\*)?R(\d+)\.(\*\*)? ", re.M)
own = collections.OrderedDict()           # story -> [old numbers in order]
lettered = [f"{p.name}: {m.group(0).strip()}" for p in files
            for m in re.finditer(r"^(?:- \[[ xX]\] \*\*)?R\d+[a-z]\.(?:\*\*)? ", p.read_text(), re.M)]
if lettered:
    sys.exit("renumber stopped: a requirement with a lettered number (R12a) would be skipped. Give each a plain\n"
             "number in its draft first (any number not used in that draft), then run again:\n  " + "\n  ".join(lettered))
for p in files:
    own[p.name[:2]] = [int(m.group(2)) for m in REQ.finditer(p.read_text())]
seen = [n for ns in own.values() for n in ns]
if len(seen) == len(set(seen)):
    sys.exit("nothing to do: requirement numbers are already unique across the feature.")

table, nxt = {}, 1                         # (story, old) -> new
for st, ns in own.items():
    for o in ns:
        if (st, o) in table:
            sys.exit(f"story {st}: R{o} appears twice in the same draft; fix that first.")
        table[(st, o)] = nxt; nxt += 1
last = nxt - 1

NUM = re.compile(r"(?<![\w-])R(\d+)\b")
# a pointer into another draft: "story 03 R4", "story 03, R4 and R5", "story 03 (R4)", "story 03's R4 to R6"
CROSS = re.compile(r"(\b(?:story|stories|enabler)\s+)(\d\d)((?:,|'s)?\s*\(?)((?:R\d+)(?:(?:, | and | to |, and |–)R\d+)*)")


def rewrite(st, text):
    def cross(m):
        other = m.group(2)
        if other not in own:
            return m.group(0)
        body = NUM.sub(lambda k: f"R{table.get((other, int(k.group(1))), int(k.group(1)))}", m.group(4))
        return m.group(1) + other + m.group(3) + "\x00" + body + "\x01"
    text = CROSS.sub(cross, text)
    parts = re.split(r"(\x00[^\x01]*\x01)", text)        # protected spans are already in the other draft's numbers
    out = []
    for part in parts:
        if part.startswith("\x00"):
            out.append(part[1:-1])
        else:
            out.append(NUM.sub(lambda k: f"R{table[(st, int(k.group(1)))]}" if (st, int(k.group(1))) in table else k.group(0), part))
    return "".join(out)


print("story: old -> new")
for st, ns in own.items():
    if ns:
        print(f"  {st}: R{ns[0]}…R{ns[-1]} -> R{table[(st, ns[0])]}…R{table[(st, ns[-1])]}")
print(f"last_requirement: {last}")
if not WRITE:
    print("\ndry run: nothing written. Run again with --write.")
    sys.exit(0)
for p in files:
    t = p.read_text()
    for m in re.finditer(r"[^\n]{0,40}R\d+ (?:of|in|from) (?:story|stories|enabler) \d\d[^\n]{0,40}", t):
        print(f"  check by hand, {p.name}: …{m.group(0).strip()}…")
    p.write_text(rewrite(p.name[:2], t))
man["last_requirement"] = max(last, int(man.get("last_requirement") or 0))
man_path.write_text(json.dumps(man, indent=2) + "\n")
print(f"\nrewrote {len(files)} drafts. Run coverage.py to check every pointer.")
