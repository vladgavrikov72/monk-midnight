#!/usr/bin/env python3
"""Read only publisher-provided RSS. Emit dated PvE headlines for editorial review."""
import argparse
import concurrent.futures
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
import html
import json
import os
from pathlib import Path
import re
import sys
import tempfile
from urllib.parse import urlsplit
from urllib.request import build_opener, HTTPRedirectHandler, Request
import xml.etree.ElementTree as ET

UTC = timezone.utc
SOURCES = {
    "Wowhead": "https://www.wowhead.com/news/rss/retail",
    "Icy Veins": "https://wp-prod.icy-veins.com/custom-rss/?category=wow",
}
MAX_BYTES = 3 * 1024 * 1024
SPECS = ("mistweaver", "brewmaster", "windwalker")
# An editorial cutoff for the pre-release period, not an automatic release date.
PRE_ECLIPSE = datetime(2027, 2, 1, tzinfo=UTC)


class DirectOnly(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def fetch(url):
    """No login, cookies, HTML fallback, redirects or requests for linked articles."""
    if url not in SOURCES.values():
        raise ValueError("unknown RSS source")
    headers = {
        "Accept": "application/rss+xml, application/xml, text/xml",
        "User-Agent": "MonkMidnightRSS/1.0 (+https://monk-midnight.vladgavrikov72.chatgpt.site)",
    }
    request = Request(url, headers=headers)
    with build_opener(DirectOnly()).open(request, timeout=16) as response:
        if response.headers.get_content_type() not in ("application/rss+xml", "text/xml", "application/xml"):
            raise ValueError("unexpected response type")
        return response.read(MAX_BYTES + 1)


def headline(value):
    text = " ".join(html.unescape(value or "").split())
    if not text or len(text) > 400 or re.search(r"[<>\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]", text):
        return ""
    return text


def article_url(source, value):
    """Only keep direct HTTPS article links on the corresponding publication."""
    text = (value or "").strip()
    if not text or len(text) > 1024 or re.search(r"""[\s\x00-\x1f\x7f<>"'\\]""", text):
        return ""
    try:
        parts = urlsplit(text)
    except ValueError:
        return ""
    if parts.scheme != "https" or not re.fullmatch(r"/[a-zA-Z0-9_=/~-]+", parts.path):
        return ""
    if source == "Wowhead":
        if parts.netloc != "www.wowhead.com" or not re.fullmatch(r"/(?:wow/retail/)?news(?:=\d+/[\w~-]+|/[\w~-]+-\d+)/?", parts.path):
            return ""
    elif source == "Icy Veins":
        if parts.netloc != "www.icy-veins.com" or not re.fullmatch(r"/wow/news/[\w~-]+/?", parts.path):
            return ""
    else:
        return ""
    return "https://" + parts.netloc + parts.path


def classify(title, published):
    """Use only the headline. A class mention is not a claim about a buff or nerf."""
    text = title.casefold().replace("’", "'")
    has = lambda pattern: bool(re.search(pattern, text))
    if has(r"\b(classic|cataclysm|anniversary realms?|season of discovery|hardcore|wow:? forever|talebound only|diablo|hearthstone|overwatch|sponsored|giveaway|hiring)\b"):
        return None
    if has(r"\b(pvp|arenas?|battlegrounds?|gladiator|conquest)\b") and not has(r"\b(pve|class tuning|raids?|dungeons?|monks?)\b"):
        return None
    if has(r"\b(mounts?|transmog\w*|shop|sale|trading post|cosmetics?|decor|pets?|movie|television|tv series|story trailer|podcast|concept art|wallpaper|character customization)\b"):
        return None
    specs = [s for s in SPECS if re.search(r"\b" + s + r"s?\b", text)]
    monk = bool(specs) or has(r"\bmonks?\b")
    if monk and has(r"\b(pvp|arena|battleground)\b") and not has(r"\bpve\b|mythic\+|\braid\b"):
        return None
    raid = has(r"\b(raids?|raiding|lair boss|world boss(?:es)?|raidwide|worldcore raid|venomous abyss|race to world first)\b")
    mythic = has(r"mythic\s*\+|\bm\+|\b(mythic plus|keystones?|dungeons?|great vault)\b")
    tier = has(r"\b(tier sets?|tier bonuses|set bonuses|[24][- ](?:sets?|piece))\b")
    all_classes = has(r"\b(all (?:\w+ ){0,4}class(?:es)?|every class|all specs?|class sets?)\b")
    other_class = has(r"\b(warriors?|druids?|paladins?|death knights?|demon hunters?|hunters?|mages?|priests?|warlocks?|shamans?|rogues?|evokers?|vengeance|survival|subtlety|discipline|assassination)\b")
    if not monk and not all_classes and ((other_class and not (raid or mythic)) or (tier and has(r"\breview\b"))):
        return None
    gear = tier or has(r"\b(gear|equipment|item levels?|ilvl|trinkets?|loot|upgrades?|crests?|catalyst|crafting|enchants?|gems?|flasks?|potions?|vantus|augment runes?|reusable augment|weapons?|omnium folio|folio rune|dps rune|venomstones?|voidcache|bonus rolls?|great vault)\b")
    balance = has(r"\b(class (?:changes?|tuning|balance|updates?)|buff(?:ed|s)?|nerf(?:ed|s)?|adjustments?|balancing|tuning|reworked|reworks?)\b")
    talents = has(r"\b(talents?|talent trees?|class trees?|hero trees?|builds?)\b")
    hotfix = has(r"\b(hot[ -]?fix(?:es)?|known issues|bug fixes)\b")
    season = has(r"\b(midnight season [0-9]+|season [0-9]+ (?:rewards|changes|ends?|starts?|launch|schedule)|seasonal rewards)\b")
    patch = has(r"\b(?:patch|development notes|update notes|[1-9]\d\.\d+(?:\.\d+)?)\b")
    ptr = has(r"\b(ptr|public test realm|beta|development notes)\b")
    if published < PRE_ECLIPSE and has(r"\b(12\.2(?:\.\d+)?|midnight season 3|worldcore raid|eclipse)\b"):
        ptr = True
    pve = has(r"\b(pve|boss(?:es)?|delves?|damage and healing|healer tuning|tank tuning|dps tuning|combat changes|keybind\w*|macros?|class balance)\b")
    release = patch and has(r"\b(patch notes|development notes|content overview|release date|launch date|patch cadence|delayed|update notes|goes live)\b")
    if has(r"\b(talebound|housing|decor|lorewalking)\b") and not (raid or mythic or monk or pve or has(r"class tuning|omnium folio|folio rune|dps rune|venomstone|voidcache|bonus rolls?")):
        return None
    if not any((monk, pve, raid, mythic, gear, talents, hotfix, balance, season, release)):
        return None
    flags = (("monk", monk), ("raid", raid), ("mythic", mythic), ("gear", gear),
             ("talents", talents), ("balance", balance), ("hotfix", hotfix),
             ("season", season), ("patch", patch), ("ptr", ptr))
    return ["pve"] + [key for key, active in flags if active], specs


def parse_feed(source, data, now, days=30):
    if len(data) > MAX_BYTES or b"\0" in data or re.search(br"<!\s*(?:DOCTYPE|ENTITY)\b", data, re.I):
        raise ValueError("RSS rejected by size or XML policy")
    root = ET.fromstring(data)
    items = root.findall("./channel/item")
    if root.tag != "rss" or not items or len(items) > 1000:
        raise ValueError("expected a non-empty RSS channel")
    valid, result = 0, []
    for item in items:
        title = headline(item.findtext("title"))
        url = article_url(source, item.findtext("link"))
        raw_date = (item.findtext("pubDate") or "").strip()
        if not title or not url or not raw_date or len(raw_date) > 100:
            continue
        try:
            published = parsedate_to_datetime(raw_date)
            if published.tzinfo is None:
                continue
            published = published.astimezone(UTC)
        except (ValueError, TypeError, IndexError, OverflowError):
            continue
        valid += 1
        if not now - timedelta(days=days) <= published <= now:
            continue
        flags = classify(title, published)
        if flags is None:
            continue
        topics, specs = flags
        result.append(dict(title=title, url=url, publishedAt=published.isoformat().replace("+00:00", "Z"),
                           source=source, topics=topics, specs=specs))
    if not valid:
        raise ValueError("no dated article URLs")
    return result


def collect(days=30, strict=False, now=None):
    """Independent sources. Leave the last file intact on a complete failure."""
    now = now or datetime.now(UTC)
    results, failed = [], []
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
        jobs = {k: pool.submit(fetch, url) for k, url in SOURCES.items()}
        for name, response in jobs.items():
            try:
                rows = parse_feed(name, response.result(), now, days)
                results.extend(rows)
                print("%s: %d" % (name, len(rows)), file=sys.stderr)
            except (OSError, ValueError, ET.ParseError, LookupError) as error:
                failed.append(name)
                print("%s: %s" % (name, error), file=sys.stderr)
    if failed and (strict or len(failed) == len(SOURCES)):
        raise RuntimeError("RSS failed: " + ", ".join(failed))
    unique = {}
    for row in sorted(results, key=lambda x: (x["publishedAt"], x["url"]), reverse=True):
        url = row["url"].rstrip("/")
        key = re.search(r"/news=(\d+)", url)
        unique.setdefault("wowhead-" + key[1] if key else url, row)
    return list(unique.values())


def write_json(rows, target):
    text = json.dumps(rows, ensure_ascii=False, indent=2) + "\n"
    if not target or target == "-":
        sys.stdout.write(text)
        return
    path = Path(target)
    with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=path.parent,
                                     prefix="." + path.name + "-", delete=False) as f:
        temp = Path(f.name)
        try:
            f.write(text)
            f.flush()
            os.fsync(f.fileno())
            f.close()
            temp.chmod(0o644)
            os.replace(temp, path)
        finally:
            if temp.exists():
                temp.unlink()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", nargs="?", help="JSON file to replace atomically, or - for stdout")
    parser.add_argument("--days", type=int, default=30, help="rolling age window, default 30 days")
    parser.add_argument("--strict", action="store_true", help="do not replace output on a partial RSS failure")
    args = parser.parse_args()
    if not (1 <= args.days <= 90):
        parser.error("--days must be 1..90")
    try:
        write_json(collect(args.days, strict=args.strict), args.output)
        return 0
    except (RuntimeError, OSError) as exc:
        print(str(exc), file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
