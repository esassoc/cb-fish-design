#!/usr/bin/env python3
"""Post a feature's new stories to GitHub issues, and read the issues back.

  export.py plan      <out>   check sizes and numbers, read GitHub, say what push would create; writes nothing
  export.py fetch     <out>   read the issues into the working copy (epic.md, stories/), adopting stories made
                              on GitHub under the epic, and report what changed there since it was last read
  export.py pull      <out>   the same as fetch
  export.py push      <out>   fetch, then create the epic if there is none and every story not yet posted
  export.py decisions <out>   list the build team's new decisions from the epic's plan section,
                              behaviour ones first; --mark-seen records them as read

Options: --repo owner/name, --include-unvalidated (push stories still built on unvalidated proposals),
         --mark-seen (decisions only).

<out> is the feature's requirements directory (the one holding manifest.json). The issues are the
record: once a story is posted it is changed on GitHub (in triage), and this repo's spec and prototype
are brought up to date from it. <out>/stories/ holds drafts not yet posted and, for posted stories, a copy
of the issue as last read. manifest.json keeps each story's issue number and each requirement's story,
issue and hash as last read (export.requirements), so fetch can say what changed on GitHub.
Needs the `gh` CLI, signed in with access to the tracker repo. Run from the repo root.

Rules this script holds (see ../SKILL.md for why):
  - An export only adds. It creates the epic if there is none and stories not yet posted, and never
    writes to an issue that exists: not its body, title, labels or milestone. A change to a posted story
    goes out as a new story that opens with '**Amends:** story <n> (#<issue>)'.
  - It writes only the spec section of a new issue, with empty plan markers.
  - Build size, order and blockers are the build team's: no Blocked by is ever written.
  - A story with a requirement still tagged inferred or proposed is not posted.
  - A new story may not reuse a requirement number already used on GitHub, retired ones included.
  - push refuses to run unless the design files the epic links to are committed and pushed.
  - Each new issue's number is saved at once, so a run that stops half way does not duplicate.
"""
import collections, difflib, hashlib, json, os, re, subprocess, sys, tempfile, time, urllib.parse
from pathlib import Path

DEFAULT_REPO = "esassoc/projectfirma2"
LIMIT = 60000                      # GitHub refuses 65,536; stop well short and report
STATUS_LABELS = ["needs-triage", "needs-info", "ready-for-agent", "ready-for-human", "in-progress"]
FILE_STATUSES = ["needs-triage", "needs-info", "ready-for-agent", "ready-for-human"]   # the ones a file may set
MILESTONES = {"first": "First release", "later": "Later"}
SPEC_A, SPEC_B, PLAN_A, PLAN_B = "<!-- spec:start -->", "<!-- spec:end -->", "<!-- plan:start -->", "<!-- plan:end -->"



def sh(*a, inp=None, check=True):
    r = subprocess.run(a, input=inp, capture_output=True, text=True)
    if check and r.returncode:
        sys.exit(f"FAILED: {' '.join(a[:6])} …\n{r.stderr.strip()}")
    return r


def api(method, path, payload=None, check=True):
    a = ["gh", "api", "-X", method, path, "-H", "X-GitHub-Api-Version: 2022-11-28"]
    r = sh(*a, "--input", "-", inp=json.dumps(payload), check=check) if payload is not None else sh(*a, check=check)
    if r.returncode:
        return None
    return json.loads(r.stdout) if r.stdout.strip() else {}


def api_list(path):
    out, page = [], 1
    while True:
        got = api("GET", f"{path}{'&' if '?' in path else '?'}per_page=100&page={page}")
        out += got
        if len(got) < 100:
            return out
        page += 1


def norm(text):
    """Text as compared and hashed: line endings, trailing space, blank runs and ticked boxes do not count."""
    t = text.replace("\r\n", "\n").replace("\r", "\n")
    t = re.sub(r"^(\s*)- \[[xX]\]", r"\1- [ ]", t, flags=re.M)
    t = re.sub(r"/(blob|tree)/(?:main|[0-9a-f]{40})/", r"/\1/SHA/", t)
    t = re.sub(r"^(- Exported from: .*?commit `)[0-9a-f]{7,40}`", r"\1SHA`", t, flags=re.M)
    t = "\n".join(l.rstrip() for l in t.split("\n"))
    return re.sub(r"\n{3,}", "\n\n", t).strip()


def sha(text):
    return hashlib.sha256(norm(text).encode()).hexdigest()[:16]


def spec_of(body):
    m = re.search(re.escape(SPEC_A) + r"(.*?)" + re.escape(SPEC_B), body or "", re.S)
    return m.group(1) if m else None


def with_spec(body, spec):
    """Swap the spec section into an existing body, or build a new body with empty plan markers."""
    block = f"{SPEC_A}\n\n{spec.strip()}\n\n{SPEC_B}"
    if body and spec_of(body) is not None:
        return re.sub(re.escape(SPEC_A) + r".*?" + re.escape(SPEC_B), lambda _: block, body, count=1, flags=re.S)
    if body and body.strip():
        return f"{block}\n\n{body.strip()}\n"      # a hand-made issue with no markers: keep what is there, below
    return f"{block}\n\n{PLAN_A}\n{PLAN_B}\n"


# ---------- reading the files ----------

def header(text):
    lines, fields = text.split("\n"), {}
    for l in lines[1:]:
        if l.startswith("## "):
            break
        m = re.match(r"^([A-Z][A-Za-z ]+?): (.*)$", l)
        if m:
            fields.setdefault(m.group(1), m.group(2).strip())
    return fields


def read_story(path, rec=None):
    """A story file is a few header lines, then the issue's spec section word for word between the markers."""
    text = path.read_text()
    m = re.match(r"^# (\d\d) — (.*)$", text.split("\n", 1)[0])
    if not m:
        sys.exit(f"{path.name}: first line is not '# NN — title'")
    spec = spec_of(text)
    if spec is None:
        sys.exit(f"{path.name}: no spec markers. Story files hold the issue body between {SPEC_A} and {SPEC_B}.")
    h = header(text[:text.index(SPEC_A)])
    issue = re.search(r"#(\d+)\s*$", h.get("Issue", ""))
    return {"path": path, "n": m.group(1), "headline": m.group(2).strip(), "h": h, "spec": spec.strip(),
            "issue": int(issue.group(1)) if issue else ((rec or {}).get(m.group(1)) or {}).get("issue"),
            "status": h.get("Status", "needs-triage").split()[0], "release": h.get("Release", "undecided").split()[0]}


LINKS = {}      # set by main(): the commit being exported, this repo on GitHub, the deployed prototype


def site_url():
    """The deployed prototype's address, from the adapter's `- Deployed prototype: <url>` line."""
    p = Path("docs/agents/requirements.md")
    m = re.search(r"^- Deployed prototype: (https?://\S+)", p.read_text(), re.M) if p.exists() else None
    return m.group(1).rstrip("/") if m else None


def link_prototype(spec, commit=None, source_repo=None, site=None):
    """Make the prototype one click away. A route in backticks (`/prototypes/x/`) links to the deployed
    prototype; a route with a placeholder (`<classification>`) stays text. A file path in backticks
    (`src/x.astro`, `src/x.ts:40-52`) that exists here links to that file at the exported commit, so
    the code a reader opens is the code the requirements were written from. Already-linked text is left
    alone, so a fetched body can be rendered again."""
    if site:
        spec = re.sub(r"(?<!\[)`(/prototypes/[^`\s<>\[\]]*)`(?!\])", lambda m: f"[`{m.group(1)}`]({site}{m.group(1)})", spec)
    if commit and source_repo:
        def file_link(m):
            path, a, b = m.group(1), m.group(2), m.group(3)
            if not Path(path).is_file():
                return m.group(0)
            anchor = (f"#L{a}" + (f"-L{b}" if b else "")) if a else ""
            return f"[{m.group(0)}](https://github.com/{source_repo}/blob/{commit}/{urllib.parse.quote(path)}{anchor})"
        spec = re.sub(r"(?<!\[)`(src/[^`\s:]+)(?::(\d+)(?:-(\d+))?)?`(?!\])", file_link, spec)
    return spec


def render_story(s, issues=None):
    # the file's spec section is the issue's, word for word, with the prototype's routes and files linked
    return link_prototype(s["spec"], **LINKS)


def read_epic(out):
    """epic.md is a title line, then the epic issue's spec section word for word between the markers."""
    p = out / "epic.md"
    if not p.exists():
        return None
    text = p.read_text()
    spec = spec_of(text)
    if spec is None or not text.startswith("# "):
        sys.exit(f"{p}: needs a '# <Feature name>' first line and the body between {SPEC_A} and {SPEC_B}.")
    return {"title": text.split("\n", 1)[0][2:].strip(), "spec": spec.strip()}


def pin(spec, commit, source_repo):
    """Links into the design repo are written against main in the file and pinned to a commit on the issue."""
    return re.sub(rf"(github\.com/{re.escape(source_repo)}/(?:blob|tree)/)(?:main|[0-9a-f]{{40}})/", lambda m: f"{m.group(1)}{commit}/", spec)


def stamp(spec, commit, source_repo):
    """Name the exported commit in the epic's Source section, so an agent with a local clone can read
    that exact version (`git show <commit>:<path>`). Replaces the line if there is one; otherwise adds it
    as the first entry under ## Source. Hashes ignore the commit, as they do for pinned links."""
    line = f"- Exported from: `{source_repo}` at commit `{commit}`"
    if re.search(r"^- Exported from: .*$", spec, re.M):
        return re.sub(r"^- Exported from: .*$", lambda _: line, spec, count=1, flags=re.M)
    return re.sub(r"^(## Source[^\n]*\n(?:\s*\n)*(?:<!--.*?-->\s*\n(?:\s*\n)*)?)", lambda m: m.group(1) + line + "\n", spec, count=1, flags=re.M | re.S)


def waiting(spec):
    """Q-ids of proposals the user has not validated yet. Such a story is not posted."""
    m = re.search(r"^\*\*Built on proposals awaiting validation:\*\*(.*)$", spec, re.M)
    return re.findall(r"Q-\d+", m.group(1)) if m else []


def open_questions(spec):
    m = re.search(r"^## Open questions\s*\n(.*?)(?=^## |^<details|\Z)", spec, re.M | re.S)
    return bool(m) and not m.group(1).strip().lower().startswith("none")


def unvalidated(spec):
    """Requirements whose Trace row is still tagged inferred or proposed: guesses nobody has validated."""
    return [m.group(1) for m in re.finditer(r"^\| (R\d+) \| ([^|]*) \|", spec, re.M)
            if re.search(r"\b(inferred|proposed)\b", m.group(2)) and "validated" not in m.group(2)]


REQ_LINE = re.compile(r"^- \[[ xX]\] \*\*(R\d+)\.\*\*")


def req_blocks(spec):
    """{Rn: text} for the Requirements section: each checkbox line with the indented lines under it."""
    sec = re.search(r"^## Requirements[^\n]*\n(.*?)(?=^## |\Z)", spec or "", re.M | re.S)
    out, cur = collections.OrderedDict(), None
    for line in (sec.group(1) if sec else "").replace("\r\n", "\n").split("\n"):
        m = REQ_LINE.match(line)
        if m:
            cur = m.group(1); out[cur] = [line]
        elif cur and line.strip() and line[:1] in (" ", "\t"):
            out[cur].append(line)
        elif line.strip():
            cur = None
    return collections.OrderedDict((k, "\n".join(v).rstrip()) for k, v in out.items())


def rest_of(spec):
    """The spec section without its requirement lines: what is not a requirement. Adding, removing or
    editing a requirement leaves it unchanged; an edit anywhere else changes it."""
    t = norm(spec or "")
    for block in req_blocks(t).values():
        t = t.replace(block, "", 1)
    return norm(t)


def record(ex, n, issue, spec):
    """Remember each requirement as posted: which story and issue hold it, and its hash."""
    reqs = ex.setdefault("requirements", {})
    for r, block in req_blocks(spec).items():
        reqs[r] = {"story": n, "issue": issue, "sha": sha(block)}
    ex["stories"][n]["rest_sha"] = sha(rest_of(spec))


def plan_of(body):
    m = re.search(re.escape(PLAN_A) + r"(.*?)" + re.escape(PLAN_B), body or "", re.S)
    return m.group(1) if m else ""


def decision_items(plan):
    """The entries of the Decisions list in a plan section, each with its indented lines."""
    m = re.search(r"^(?:#{2,4}\s*Decisions\b[^\n]*|\*\*Decisions:?\*\*[^\n]*)\n(.*?)(?=^#{1,4} |^\*\*[A-Z][^*\n]*:?\*\*\s*$|\Z)", plan, re.M | re.S)
    items, cur = [], None
    for line in (m.group(1) if m else "").split("\n"):
        if re.match(r"^(?:[-*]|\d+\.)\s+\S", line):
            cur = [line]; items.append(cur)
        elif cur is not None and line.strip() and line[:1] in (" ", "\t"):
            cur.append(line)
        elif line.strip():
            cur = None
    return ["\n".join(i).strip() for i in items]


# ---------- GitHub ----------

def labels_of(issue):
    return [l["name"] for l in issue.get("labels", [])]


def set_header(path, key, value, after="Status"):
    t = path.read_text()
    if re.search(rf"^{key}: .*$", t, re.M):
        t = re.sub(rf"^{key}: .*$", lambda _: f"{key}: {value}", t, count=1, flags=re.M)
    else:
        t = re.sub(rf"^({after}: .*)$", lambda m: f"{m.group(1)}\n{key}: {value}", t, count=1, flags=re.M)
    path.write_text(t)


def save(out, man):
    new = json.dumps({k: v for k, v in man.items() if k != "export" or v.get("stories") or v.get("epic") or v.get("summary")}, indent=2) + "\n"
    if (out / "manifest.json").read_text() != new:      # a run that changes nothing leaves the tree clean
        (out / "manifest.json").write_text(new)



def build_dir(out):
    d = Path(tempfile.gettempdir()) / "story-export" / out.parent.name
    d.mkdir(parents=True, exist_ok=True)
    return d


def render_epic(epic):
    commit, source_repo = LINKS.get("commit"), LINKS.get("source_repo")
    return link_prototype(stamp(pin(epic["spec"], commit, source_repo), commit, source_repo), **LINKS)


def story_path(out, n, headline):
    old = next(iter(sorted((out / "stories").glob(f"{n}-*.md"))), None)
    return old or out / "stories" / f"{n}-{re.sub(r'[^a-z0-9]+', '-', headline.lower()).strip('-')[:48].strip('-')}.md"


def preflight(out):
    """The epic links to the design files (spec, inventory, terms, fixtures), so those must be on the remote."""
    paths = [str(out.parent), ".scratch/open-questions.md", f":(exclude){out}/stories", f":(exclude){out}/epic.md"]
    dirty = sh("git", "status", "--porcelain", "--", *paths).stdout.strip()
    if dirty:
        sys.exit("push stopped: uncommitted changes in files the epic links to. Commit and push first.\n" + dirty)
    if not sh("git", "branch", "-r", "--contains", "HEAD").stdout.strip():
        sys.exit("push stopped: HEAD is not on the remote, so pinned links would lead nowhere. Push first.")


def status_of(it):
    if it["state"] == "closed":
        return "withdrawn" if it.get("state_reason") == "not_planned" else "done"
    return next((l for l in STATUS_LABELS if l in labels_of(it)), "needs-triage")


def changes(n, spec, ex):
    """How a story on GitHub differs from what was last read or posted here: requirement IDs added,
    edited and removed, and whether anything outside the requirements changed."""
    was = {k: p for k, p in (ex.get("requirements") or {}).items() if p.get("story") == n and not p.get("retired")}
    now = req_blocks(spec)
    added = [k for k in now if k not in was]
    edited = [k for k in now if k in was and sha(now[k]) != was[k]["sha"]]
    removed = [k for k in was if k not in now]
    rest = (ex["stories"].get(n) or {}).get("rest_sha")
    return added, edited, removed, bool(rest) and sha(rest_of(spec)) != rest


def epic_sub_issues(repo, ex):
    return api_list(f"repos/{repo}/issues/{ex['epic']}/sub_issues") if ex.get("epic") else []


def fetch(out, man, repo):
    """GitHub to the working copy. The issues are the record: whatever an issue says replaces the file.
    Adopts stories made on GitHub under the epic (by hand or another process), and reports what changed
    on GitHub since it was last read here, so the spec and the prototype can be brought up to date."""
    ex = man.setdefault("export", {}); rec = ex.setdefault("stories", {})
    if not ex.get("epic") and not rec:
        sys.exit("fetch: nothing has been posted for this feature yet.")
    (out / "stories").mkdir(exist_ok=True)
    build = build_dir(out)
    report, kept = [], []

    if ex.get("epic"):
        e = api("GET", f"repos/{repo}/issues/{ex['epic']}")
        spec = spec_of(e.get("body"))
        p = out / "epic.md"
        if spec is None:
            report.append(f"epic #{e['number']}: no spec markers on GitHub; left alone")
        else:
            if p.exists() and ex.get("epic_spec_sha") and sha(render_epic(read_epic(out))) != ex["epic_spec_sha"]:
                (build / "local-epic.md").write_text(p.read_text()); kept.append(f"epic.md -> {build / 'local-epic.md'}")
            if ex.get("epic_spec_sha") and sha(spec) != ex["epic_spec_sha"]:
                report.append(f"epic #{e['number']}: changed on GitHub")
            p.write_text(f"# {e['title']}\n\n{SPEC_A}\n\n{spec.strip()}\n\n{SPEC_B}\n")
            ex["epic_spec_sha"] = sha(spec)

    # stories made under the epic without this export: adopt them, numbered from their title when it has one
    # and that number is free (not posted, not a draft here), otherwise the next free number
    known = {r["issue"] for r in rec.values()}
    for it in epic_sub_issues(repo, ex):
        if it["number"] in known or "story" not in labels_of(it) or spec_of(it.get("body")) is None:
            continue
        used = set(rec) | {p.name[:2] for p in (out / "stories").glob("[0-9][0-9]-*.md")}
        m = re.search(r"\b(\d\d): ", it["title"])
        n = m.group(1) if m and m.group(1) not in used else f"{max([int(k) for k in used] + [0]) + 1:02d}"
        rec[n] = {"issue": it["number"], "id": it["id"]}
        report.append(f"story {n}: #{it['number']} was made on GitHub, not by this export; adopted")

    seen_now = set()
    for n, r in sorted(rec.items()):
        it = api("GET", f"repos/{repo}/issues/{r['issue']}")
        spec = spec_of(it.get("body"))
        if spec is None:
            seen_now |= {k for k, p in (ex.get("requirements") or {}).items() if p.get("story") == n}   # unread, so not retired
            report.append(f"story {n}: #{it['number']} has no spec markers on GitHub; left alone"); continue
        m = re.match(r"^.*? \d\d: (.*)$", it["title"])
        headline = m.group(1) if m else it["title"]
        path = story_path(out, n, headline)
        old_spec = spec_of(path.read_text()) if path.exists() else None
        if old_spec is not None and r.get("spec_sha") and sha(render_story({"spec": old_spec.strip()})) != r["spec_sha"]:
            (build / f"local-{n}.md").write_text(path.read_text()); kept.append(f"story {n} -> {build / f'local-{n}.md'}")
        if r.get("spec_sha") and sha(spec) != r["spec_sha"]:
            added, edited, removed, other = changes(n, spec, ex)
            what = [f"{', '.join(v)} {k}" for k, v in (("added", added), ("edited", edited), ("removed", removed)) if v]
            what += ["text outside the requirements changed"] if other else []
            if old_spec is not None:
                d = "\n".join(difflib.unified_diff(norm(old_spec).split("\n"), norm(spec).split("\n"), "last read here", f"#{it['number']} now", lineterm="", n=1))
                (build / f"changes-{n}.diff").write_text(d + "\n")
                what.append(f"diff: {build / f'changes-{n}.diff'}")
            report.append(f"story {n}: #{it['number']} changed on GitHub: " + "; ".join(what or ["changed"]))
        release = next((k for k, v in MILESTONES.items() if v == (it.get("milestone") or {}).get("title")), "undecided")
        fields = {"Release": release, "Status": status_of(it), "Issue": f"{repo}#{it['number']}"}
        keep = []
        if path.exists():
            head = path.read_text().split(SPEC_A)[0].rstrip("\n").split("\n")[1:]
            keep = [l for l in head if l.strip() and l.split(":")[0] not in fields and l.split(":")[0] not in ("Type", "Blocked by")]
        lines = [f"# {n} — {headline}", ""] + [f"{k}: {v}" for k, v in fields.items()] + keep
        path.write_text("\n".join(lines) + f"\n\n{SPEC_A}\n\n{spec.strip()}\n\n{SPEC_B}\n")
        r["id"], r["spec_sha"] = it["id"], sha(spec)
        record(ex, n, it["number"], spec)
        seen_now |= set(req_blocks(spec))

    # a requirement in no story any more is retired: its number is never used again
    for k, p in (ex.get("requirements") or {}).items():
        if k not in seen_now and not p.get("retired"):
            p["retired"] = True
    save(out, man)

    print("\n".join(report) if report else "fetch: nothing changed on GitHub since it was last read here")
    if any("changed on GitHub" in l or "adopted" in l for l in report):
        print("\nThe issues are the record. Bring these changes into the spec and the prototype "
              "(prototype-to-stories, sync stage), and record behaviour changes with decision-log.")
    if kept:
        print("\nThese files had changes here that are not on GitHub. A posted story is never rewritten from here, so "
              "they were replaced by the issue's text; a copy of each is kept. To send such a change, write it as a "
              "new story that opens with '**Amends:** story <n> (#<issue>)':\n  " + "\n  ".join(kept))


def taken_numbers(repo, ex, rec):
    """Every requirement number already used on GitHub: in the manifest (retired ones included) and in the
    posted issues as they read now, so a number added there in triage is not handed out again here."""
    taken = {k: f"story {p.get('story')}" for k, p in (ex.get("requirements") or {}).items()}
    issues = {r["issue"] for r in rec.values()} | {it["number"] for it in epic_sub_issues(repo, ex)}
    for num in sorted(issues):
        it = api("GET", f"repos/{repo}/issues/{num}")
        for k in req_blocks(spec_of(it.get("body")) or ""):
            taken.setdefault(k, f"#{num}")
    return taken


def send(cmd, out, man, repo, flags):
    """plan and push. An export only adds: it creates the epic if there is none and the stories not yet
    posted. It never writes to an issue that exists, so nothing decided or changed on GitHub is undone."""
    ex = man.setdefault("export", {}); rec = ex.setdefault("stories", {})
    if cmd == "push":
        preflight(out)
        if (ex.get("epic") or rec):
            fetch(out, man, repo); print()
    stories = [read_story(p, rec) for p in sorted((out / "stories").glob("[0-9][0-9]-*.md"))]
    epic = read_epic(out)
    if not stories and not epic:
        sys.exit(f"nothing to send: no epic.md and no stories in {out}.")
    if cmd == "push" and not epic and not ex.get("epic"):
        sys.exit("push stopped: no epic.md, and no epic issue yet for the stories to sit under.")
    build = build_dir(out)
    if not LINKS["site"]:
        print("no '- Deployed prototype: <url>' line in docs/agents/requirements.md: routes go out as text, not links")

    drafts = [s for s in stories if not s["issue"] and s["status"] != "withdrawn"]
    posted = [s for s in stories if s["issue"]]
    title = epic["title"] if epic else None
    new_epic = bool(epic) and not ex.get("epic")
    epic_spec = render_epic(epic) if epic else None

    # what changed here after posting is not sent: a posted issue is never written from here
    edited_here = [s["n"] for s in posted if (rec.get(s["n"]) or {}).get("spec_sha") and sha(render_story(s)) != rec[s["n"]]["spec_sha"]]
    epic_edited = bool(epic) and not new_epic and ex.get("epic_spec_sha") and sha(epic_spec) != ex["epic_spec_sha"]

    # check everything before writing anything
    specs = {s["n"]: render_story(s) for s in drafts}
    bodies = dict({f"story {n}": sp for n, sp in specs.items()}, **({"epic": epic_spec} if new_epic else {}))
    for k, sp in bodies.items():
        (build / (k.replace(" ", "-") + ".md")).write_text(with_spec("", sp))
    too_big = [(k, len(with_spec("", sp))) for k, sp in bodies.items() if len(with_spec("", sp)) > LIMIT]
    left = [k for k, sp in bodies.items() if re.search(r"`\.\.?/[^`]*\.md`|\]\(\.\.?/", sp)]
    taken = taken_numbers(repo, ex, rec)
    mine, clash = {}, []
    for s in drafts:
        for k in req_blocks(s["spec"]):
            if k in taken or k in mine:
                clash.append(f"{k} in story {s['n']} (already used by {taken.get(k) or 'story ' + mine[k]})")
            mine.setdefault(k, s["n"])
    if bodies:
        print(f"checked {len(specs)} new stories{' and the new epic' if new_epic else ''}; largest {max(len(v) for v in bodies.values()):,} chars; limit {LIMIT:,}")
    if left:
        print("relative paths that will not work on GitHub, in: " + ", ".join(left))
    with_q = [s["n"] for s in drafts if open_questions(s["spec"])]
    if with_q:
        print(f"{len(with_q)} new stories still carry an open question (they go out as needs-info): " + ", ".join(with_q))

    todo = []
    for s in drafts:
        w = waiting(s["spec"]) + unvalidated(s["spec"])
        todo.append((f"wait (not validated: {', '.join(w)})" if w and "--include-unvalidated" not in flags else "create", s))
    if cmd == "plan":
        print(f"epic: {'create' if new_epic else ('#' + str(ex['epic']) + ', not written' if ex.get('epic') else 'none')}" + (f'  "{title}"' if new_epic else ""))
        for what, s in todo:
            rs = list(req_blocks(s["spec"]))
            print(f"  {s['n']}: {what}  [{len(rs)} requirements{': ' + rs[0] + ' … ' + rs[-1] if rs else ''}; {s['release']}]")
        print(f"  {len(posted)} posted stories: not written (the issues are the record)")
        if edited_here or epic_edited:
            print("\nChanged here after posting, so NOT sent (push reads the issues back first and keeps a copy of these). "
                  "Send a change as a new story that opens with '**Amends:** story <n> (#<issue>)', or, while the story "
                  "is still in triage, edit the issue itself:\n  " + ", ".join((["epic"] if epic_edited else []) + [f"story {n}" for n in edited_here]))
        if clash:
            print("\nRequirement numbers already used on GitHub; push will stop until they are renumbered:\n  " + "\n  ".join(clash))
        counts = collections.Counter(w.split(" (")[0] for w, _ in todo)
        print("totals: " + (", ".join(f"{v} {k}" for k, v in counts.items()) or "nothing new to post"))
        return

    if too_big:
        sys.exit("stopped: over the size limit, nothing written: " + ", ".join(f"{k} ({v:,})" for k, v in too_big))
    if clash:
        sys.exit("stopped: requirement numbers already used on GitHub, nothing written. Renumber them from the next "
                 "free number:\n  " + "\n  ".join(clash))

    # 1. the epic, only if there is none
    if new_epic:
        e = api("POST", f"repos/{repo}/issues", {"title": title, "body": with_spec("", epic_spec), "labels": ["epic"]})
        ex["epic"], ex["epic_spec_sha"] = e["number"], sha(epic_spec); save(out, man)
        print(f"epic #{e['number']}: created"); time.sleep(1)
    else:
        title = api("GET", f"repos/{repo}/issues/{ex['epic']}")["title"]
    ms = {m["title"]: m["number"] for m in api_list(f"repos/{repo}/milestones?state=all")}

    # 2. new stories, each saved at once so a stopped run does not duplicate
    created = []
    for what, s in todo:
        n = s["n"]
        if what != "create":
            print(f"  {n}: {what}"); continue
        sp = specs[n]
        status = "needs-info" if open_questions(sp) else (s["status"] if s["status"] in FILE_STATUSES else "needs-triage")
        it = api("POST", f"repos/{repo}/issues", {"title": f"{title} {n}: {s['headline']}", "body": with_spec("", sp),
                                                   "milestone": ms.get(MILESTONES.get(s["release"], "")),
                                                   "labels": ["story", status]})
        rec[n] = {"issue": it["number"], "id": it["id"], "spec_sha": sha(sp)}; record(ex, n, it["number"], sp); save(out, man)
        set_header(s["path"], "Issue", f"{repo}#{it['number']}")
        created.append(it)
        print(f"  {n}: created #{it['number']}"); time.sleep(1)

    # 3. new stories become sub-issues of the epic
    for it in created:
        ok = api("POST", f"repos/{repo}/issues/{ex['epic']}/sub_issues", {"sub_issue_id": it["id"]}, check=False)
        if ok is None:
            print(f"  #{it['number']}: COULD NOT attach to the epic (it may have another parent)")
    ex["commit"], ex["repo"] = LINKS["commit"], repo; save(out, man)
    print(f"\ndone: {len(created)} created{', the epic created' if new_epic else ''}. Commit manifest.json. "
          f"Epic: https://github.com/{repo}/issues/{ex['epic']}")


def decisions(out, man, repo, mark):
    """The build team's decisions, from the Decisions list in the epic's plan section. Entries marked
    **behaviour** change what a user sees; sync records them in the feature's spec before comparing."""
    ex = man.setdefault("export", {})
    if not ex.get("epic"):
        sys.exit("decisions: this feature has no epic issue yet.")
    e = api("GET", f"repos/{repo}/issues/{ex['epic']}")
    items = decision_items(plan_of(e.get("body")))
    seen = set(ex.get("decisions_seen", []))
    new = [(sha(t), t) for t in items if sha(t) not in seen]
    beh = [t for _, t in new if re.search(r"\*\*behaviou?r\*\*", t, re.I)]
    other = [t for _, t in new if t not in beh]
    print(f"epic #{e['number']}: {len(items)} decisions, {len(new)} not yet read here, {len(beh)} of them marked behaviour")
    for t in beh:
        print(f"\nBEHAVIOUR (record in the spec with decision-log, citing {repo}#{e['number']}):\n{t}")
    for t in other:
        print(f"\nbuild only (nothing to record):\n{t}")
    if mark and new:
        ex["decisions_seen"] = sorted(seen | {h for h, _ in new}); save(out, man)
        print(f"\nmarked {len(new)} as read")


def main():
    flags = [a for a in sys.argv[1:] if a.startswith("--")]
    args = [a for i, a in enumerate(sys.argv[1:], 1) if not a.startswith("--") and sys.argv[i - 1] != "--repo"]
    if len(args) != 2 or args[0] not in ("plan", "pull", "fetch", "push", "decisions"):
        sys.exit(__doc__)
    cmd, out = args[0], Path(args[1])
    repo = sys.argv[sys.argv.index("--repo") + 1] if "--repo" in sys.argv else DEFAULT_REPO
    man = json.loads((out / "manifest.json").read_text())
    origin = sh("git", "remote", "get-url", "origin").stdout.strip()
    LINKS.update(commit=sh("git", "rev-parse", "HEAD").stdout.strip(),
                 source_repo=re.sub(r"^.*github\.com[:/]|\.git$", "", origin), site=site_url())
    if cmd in ("fetch", "pull"):
        return fetch(out, man, repo)
    if cmd == "decisions":
        return decisions(out, man, repo, "--mark-seen" in flags)
    return send(cmd, out, man, repo, flags)


if __name__ == "__main__":
    main()
