#!/usr/bin/env python3
"""Read-only Method guide watch for Midnight Atlas. Standard library, Python 3.9+.

    python3 .github/monk/atlas.py
    python3 atlas-watch.py --snapshot . --output watch.json

Live input: atlas/assets/books/*.json and, when available, atlas/loadout-data.js.
Offline input: V10/{books,ref,index.json}, V10/../builds9/{method,builds.json}.
No HTML, scripts or import codes from the network are published or executed.
Only watch.json is atomically replaced. An earlier baseline stays fixed across
runs. After a human review, seed an updated reference from matching snapshots
into a new output file. Transient errors never erase a known-good reference.
"""
import argparse
import collections
import concurrent.futures
import datetime as dt
import hashlib
import json
import os
from pathlib import Path
import re
import tempfile
import threading
import time
import unicodedata
from html.parser import HTMLParser
from http.client import HTTPException
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, Request, build_opener

ORIGIN = "https://www.method.gg/guides/"
PARTS = {"rotation": "playstyle-and-rotation", "talents": "talents", "gear": "gearing"}
ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split()
LIMIT = 2_000_000
STOP = threading.Event()


def stamp(ts=None):
    value = dt.datetime.fromtimestamp(time.time() if ts is None else ts, dt.timezone.utc)
    return value.isoformat(timespec="seconds").replace("+00:00", "Z")


def require(ok, code):
    if not ok:
        raise ValueError(code)


def digest(value):
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def source(key, kind):
    cls, spec = key.split("/")
    slug = spec + "-" + cls
    # Method currently serves these two pages under the upper-case slug.
    if slug == "balance-druid" and kind != "talents":
        slug = slug.upper()
    return ORIGIN + slug + "/" + PARTS[kind]


def normalize(s):
    return " ".join(unicodedata.normalize("NFKC", s).split())


def date_of(text):
    match = re.fullmatch(r"Last Updated\s*:?\s*(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+),?\s+(\d{4})",
                         normalize(text), re.I)
    require(match is not None, "date")
    d, m, y = match.groups()
    try:
        return dt.date(int(y), MONTHS.index(m.lower()[:3]) + 1, int(d)).isoformat()
    except ValueError:
        raise ValueError("date") from None


def import_id(code, spec_id):
    # WoW packs the 8-bit serialization version and 16-bit specialization
    # into the first four base64 symbols, least-significant bits first.
    require(re.fullmatch(r"[a-zA-Z0-9+/]{30,2048}", code), "import-format")
    header = sum(ALPHABET.index(c) << (6 * n) for n, c in enumerate(code[:4]))
    require(header & 255 == 2, "import-version")
    require(header >> 8 == spec_id, "import-spec")
    return digest(code)


class Page(HTMLParser):
    """Fingerprint visible guide text, linked item/spell IDs and talent codes.
    Exclude navigation, generated advertising markup, scripts and analytics.
    """
    def __init__(self, kind):
        super().__init__(convert_charrefs=True)
        self.kind = kind
        self.canonicals, self.versions, self.dates = [], [], []
        self.body, self.codes = [], []
        self.blocked = None
        self.meta = None
        self.active = False
        self.articles = 0

    def handle_starttag(self, tag, attrs):
        if self.blocked:
            return
        if tag in ("script", "style", "noscript", "svg", "template"):
            self.blocked = tag
            return
        a = dict(attrs)
        cls = set((a.get("class") or "").split())
        if tag == "link" and "canonical" in (a.get("rel") or "").split():
            self.canonicals.append(a.get("href") or "")
        if tag == "span":
            if "guide-update-date" in cls:
                self.meta = []
                self.dates.append(self.meta)
            elif "guide-patch" in cls:
                self.meta = []
                self.versions.append(self.meta)
        if tag == "article" and "guide-main-content" in cls:
            require(PARTS[self.kind] + "-type" in cls, "section")
            self.active = True
            self.articles += 1
        if not self.active:
            return
        if self.kind == "talents" and "data-talent" in a:
            self.codes.append((a["data-talent"] or "").strip())
        # Preserve numeric targets when an article changes only a link.
        for attr in ("href", "data-wowhead"):
            for ref in re.findall(r"(?:spell|item|npc|enchant)=\d+", a.get(attr) or ""):
                self.body.append(ref)

    def handle_endtag(self, tag):
        if self.blocked:
            if tag == self.blocked:
                self.blocked = None
            return
        if tag == "span":
            self.meta = None
        if tag == "article":
            self.active = False

    def handle_data(self, text):
        if self.blocked:
            return
        if self.meta is not None:
            self.meta.append(text)
        if self.active:
            self.body.append(text)

    def result(self, url, sid):
        require(len(self.canonicals) == 1 and
                self.canonicals[0].rstrip("/").lower() == url.lower(), "canonical")
        require(self.articles == 1 and not self.active, "article")
        text = normalize(" ".join(self.body))
        require(len(text) >= 500, "incomplete")
        require(len(self.versions) == 1, "patch")
        patch = re.fullmatch(r"Patch\s+(\d+\.\d+(?:\.\d+)?)", normalize(" ".join(self.versions[0])))
        require(patch, "patch")
        require(len(self.dates) == 1, "date")
        out = {"patch": patch[1], "updated": date_of(" ".join(self.dates[0])),
               "digest": digest(text)}
        if self.kind == "talents":
            require(1 <= len(self.codes) <= 100, "imports")
            out["codes"] = sorted(import_id(code, sid) for code in self.codes)
        return out


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def fetch(url, timeout):
    opener = build_opener(NoRedirect)
    request = Request(url, headers={"Accept": "text/html", "User-Agent": "AtlasGuideWatch/1.0"})
    for attempt in range(2):
        require(not STOP.is_set(), "rate-limit")
        try:
            with opener.open(request, timeout=timeout) as response:
                require(response.status == 200 and response.geturl() == url, "response")
                require(response.headers.get_content_type() == "text/html", "content-type")
                return response.read(LIMIT + 1)
        except HTTPError as exc:
            with exc:
                if exc.code == 429:
                    STOP.set()
                if exc.code not in (500, 502, 503, 504) or attempt:
                    raise ValueError("http-" + str(exc.code)) from None
        except (URLError, OSError, HTTPException):
            if attempt:
                raise ValueError("network") from None
        time.sleep(0.6)
    raise ValueError("network")


def inputs(atlas, snapshot):
    root = snapshot if snapshot else atlas / "assets"
    specs = {}
    for path in sorted((root / "books").glob("*.json")):
        if not path.stem.isdigit():
            continue
        data = read(path)
        key, sid = data["key"], data["id"]
        require(re.fullmatch("[a-z-]+/[a-z-]+", key), "book-key")
        require(key not in specs and sid == int(path.stem), "book-id")
        specs[key] = sid
    require(len(specs) == 40 and len(set(specs.values())) == 40, "expected-40-books")
    fixtures, selected = {}, {}
    if snapshot:
        directory = snapshot.resolve().parent / "builds9"
        for rec in read(snapshot / "index.json"):
            key = rec["cls"] + "/" + rec["id"]
            require(key in specs and key not in fixtures, "index")
            slug = rec["id"] + "-" + rec["cls"]
            fixtures[key] = {k: snapshot / "ref" / (str(rec["i"]) + "-" + slug2 + ".html")
                             for k, slug2 in PARTS.items()}
            fixtures[key]["talents"] = directory / "method" / (slug + ".html")
        require(set(fixtures) == set(specs), "index-books")
        if (directory / "builds.json").exists():
            selected = read(directory / "builds.json")
    else:
        path = atlas / "loadout-data.js"
        if path.exists():
            # Parse a JSON literal only. Never evaluate the JS file.
            script = path.read_text(encoding="utf-8-sig")
            start = re.match(r"\s*window\.AtlasLoadouts\s*=\s*", script)
            if start:
                try:
                    selected = json.JSONDecoder().raw_decode(script, start.end())[0]
                except ValueError:
                    pass
    if not isinstance(selected, dict):
        selected = {}
    return specs, fixtures, selected


def match_imports(row, sid, codes):
    if not isinstance(row, dict) or not row:
        return "unknown"
    if row.get("source") and row["source"] != "Method":
        return "external"
    code = row.get("code")
    if row.get("specID") != sid or not isinstance(code, str):
        return "unknown"
    try:
        return "present" if import_id(code, sid) in codes else "missing"
    except ValueError:
        return "unknown"


def observe(key, sid, part, builds, previous, path, timeout):
    url = source(key, part)
    baseline = previous.get("baseline")
    at = stamp()
    try:
        # The canonical URL can be correct even if the CDN serves another guide body.
        expected = ''.join(reversed(key.split('/'))).replace('-', '')
        candidates = [url] if path or url == url.lower() else [url, url.lower()]
        for candidate in candidates:
            try:
                raw = path.read_bytes() if path else fetch(candidate, timeout)
                at = stamp(path.stat().st_mtime) if path else stamp()
                require(len(raw) <= LIMIT, "oversize")
                html = raw.decode("utf-8")
                title = re.search(r'<h1\b[^>]*>(.*?)</h1>', html, re.I | re.S)
                require(title is not None, "headline")
                key_text = re.sub('[^a-z]', '', re.sub('<[^>]*>', '', title[1]).lower())
                require(key_text.startswith(expected), "wrong-specialization")
                parser = Page(part)
                parser.feed(html)
                parser.close()
                sample = parser.result(candidate, sid)
                url = candidate
                break
            except (OSError, UnicodeError, ValueError, AssertionError, EOFError):
                if candidate == candidates[-1]:
                    raise
    except (OSError, UnicodeError, ValueError, AssertionError, EOFError) as err:
        code = str(err) if type(err) is ValueError and re.fullmatch(r"[a-z0-9-]+", str(err)) else "read"
        # Expose freshness and failure separately. Reuse last good data only as
        # explicitly stale, even if it already had differences from baseline.
        failed = {**previous, "url": url, "status": "unavailable", "checkedAt": at,
                  "error": code, "lastOkAt": previous.get("lastOkAt")}
        for field in ("patch", "updated", "baseline"):
            failed.setdefault(field, None)
        failed.setdefault("changes", [])
        if part == "talents" and "imports" not in failed:
            failed["imports"] = dict(raid="unknown", keys="unknown", count=None, added=None, removed=None)
        return failed

    baseline = baseline or sample
    changes = [label for field, label in (("patch", "patch"), ("updated", "date"), ("digest", "content"))
               if baseline.get(field) != sample[field]]
    out = {"url": url, "checkedAt": at, "lastOkAt": at, "patch": sample["patch"],
           "updated": sample["updated"], "digest": sample["digest"], "baseline": baseline,
           "changes": changes, "error": None}
    if part == "talents":
        # Duplicates are legitimate when identical builds carry different labels.
        old = collections.Counter(baseline["codes"])
        new = collections.Counter(sample["codes"])
        if old != new:
            changes.append("imports")
        info = {"count": len(sample["codes"]), "unique": len(new),
                "added": sum((new - old).values()), "removed": sum((old - new).values())}
        for mode in ("raid", "keys"):
            info[mode] = match_imports(builds.get(mode), sid, new)
            if info[mode] == "missing":
                changes.append(mode)
        out["imports"] = info
    out["status"] = "changed" if changes else "ok"
    return out


def report(atlas, output, snapshot, workers, timeout):
    specs, fixtures, imports = inputs(atlas, snapshot)
    earlier = {}
    if output.exists():
        prev = read(output)
        require(prev.get("schema") == 1 and prev.get("source") == "Method", "previous-schema")
        earlier = prev["specs"]
    rows = {k: {"id": sid, "pages": {}} for k, sid in sorted(specs.items())}
    tasks = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as pool:
        for key, row in rows.items():
            prior = earlier.get(key, {})
            require(not prior or prior.get("id") == row["id"], "previous-spec")
            for part in PARTS:
                old = prior.get("pages", {}).get(part, {})
                tasks[key, part] = pool.submit(observe, key, row["id"], part, imports.get(key, {}),
                                               old, fixtures.get(key, {}).get(part), timeout)
        for (key, part), task in tasks.items():
            rows[key]["pages"][part] = task.result()
    pages = [p for row in rows.values() for p in row["pages"].values()]
    for row in rows.values():
        states = {p["status"] for p in row["pages"].values()}
        row["status"] = next(s for s in ("unavailable", "changed", "ok") if s in states)
    cnt = collections.Counter(p["status"] for p in pages)
    codes = [p["imports"] for p in pages if "imports" in p and p["status"] != "unavailable"]
    stats = collections.Counter(r[m] for r in codes for m in ("raid", "keys"))
    totals = {"specs": len(rows), "pages": len(pages), "ok": cnt["ok"], "changed": cnt["changed"],
              "unavailable": cnt["unavailable"], "imports": sum(c["count"] for c in codes),
              "present": stats["present"], "external": stats["external"], "missing": stats["missing"],
              "unknown": stats["unknown"] + 2 * (len(rows) - len(codes))}
    return {"schema": 1, "source": "Method", "mode": "snapshot" if snapshot else "live",
            "checkedAt": stamp(), "summary": totals, "specs": rows}


def publish(path, payload):
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=path.parent, prefix=".atlas-watch-")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as file:
            json.dump(payload, file, ensure_ascii=False, separators=(",", ":"), sort_keys=True)
            file.write("\n")
        os.chmod(tmp, 0o644)
        os.replace(tmp, path)
    finally:
        if os.path.exists(tmp):
            os.unlink(tmp)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--atlas", type=Path, default=Path("atlas"))
    parser.add_argument("--snapshot", type=Path, help="Local V10 directory. Never fetch over the network.")
    parser.add_argument("--output", type=Path)
    parser.add_argument("--workers", type=int, default=4, choices=range(1, 7))
    parser.add_argument("--timeout", type=int, default=6)
    args = parser.parse_args()
    require(1 <= args.timeout <= 30, "timeout")
    path = args.output or ((args.snapshot or args.atlas / "assets") / "watch.json")
    value = report(args.atlas, path, args.snapshot, args.workers, args.timeout)
    publish(path, value)
    totals = value["summary"]
    print("Atlas Method", value["mode"], json.dumps(totals, sort_keys=True))
    for k, row in value["specs"].items():
        for part, page in row["pages"].items():
            if page["status"] != "ok":
                print("::warning::Atlas", k, part, page["status"], page["error"] or ",".join(page["changes"]))


if __name__ == "__main__":
    main()
