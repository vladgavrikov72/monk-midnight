#!/usr/bin/env python3
"""Refresh the Russian Atlas feed from Blizzard WoW EU news, without secrets.

Run from the site's repository root: python3 .github/monk/atlas-news.py
Only the target news.json changes. No HTML, full articles or image files are
republished. Dates are the publisher's UTC publication timestamps. New reports
without edited Russian copy get a topic-based Russian preview and an explicit
"rules" marker, never a guessed translation. Reviewed stories take precedence.
"""
import argparse
import concurrent.futures
from datetime import datetime, timezone, timedelta
from html import unescape
from http.client import HTTPException
import json
import os
from pathlib import Path
import re
import tempfile
import time
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlsplit
from urllib.request import build_opener, HTTPRedirectHandler, Request

BASE = "https://worldofwarcraft.blizzard.com"
PAGES = (BASE + "/en-gb/news", BASE + "/en-gb/news?page=2")
MAX_BYTES = 5 * 1024 * 1024
UTC = timezone.utc
SINCE = "2026-11-30"
MAX_STORIES = 80

# Key = Blizzard article ID. Use the UTC feed date to guard against reusing an
# old summary after Blizzard replaces a rolling article such as the hotfix log.
COPY = {
    24315749: ("2026-12-22", "retail", ["Исправления", "Награды"],
        "Недельный лимит ядер больше не помешает открыть тайники ворона",
        "Изменение вступит в силу после еженедельных работ. Если ты уже открыл проблемный тайник, замену пришлют по почте первому персонажу, за которого зайдёшь после сброса."),
    24315281: ("2026-12-19", "forever", ["Исправления"],
        "В Forever лагерное усиление больше не пропадает при замене",
        "Похожий эффект больше не удаляет лагерное усиление. Пока действует замена, старый бонус приостановлен. Когда она закончится, бонус снова начнёт работать."),
    24315290: ("2026-12-18", "retail", ["Магазин"],
        "В праздничный набор можно выбрать четырёх спутников",
        "До 5 января в игровом магазине можно собрать свой комплект из девяти предложенных питомцев и ездовых животных."),
    24319213: ("2026-12-18", "all", ["Обзор недели", "Сезон", "События"],
        "Финал сезона, планы на Eclipse и Зимний Покров в обзоре недели",
        "В одном выпуске Blizzard собрала напоминания о сезонных наградах Midnight, январские товары Торговой лавки и правила игры с одной жизнью в Forever."),
    24315650: ("2026-12-17", "retail", ["Магазин"],
        "Blizzard объявила праздничные скидки на Midnight",
        "Европейская акция продлится до 5 января. На отдельные издания дополнения скидка достигает 50%. В распродажу также вошли игровые услуги и коллекционные предметы."),
    24315651: ("2026-12-17", "retail", ["Сезон", "Награды", "Рейды", "Подземелья", "PvP"],
        "Что успеть до конца второго сезона Midnight",
        "Проверь достижения за Ула’тек на героической и эпохальной сложности. В ключах за рейтинг 1500 дают звание, а за 2000 и 3000 — по ездовому животному. В списке также есть награды PvP и вылазок."),
    24319210: ("2026-12-16", "forever", ["Hardcore", "Обновление"],
        "Режим с одной жизнью в Forever откроют в ночь на 5 февраля",
        "Старт назначен на 02:00 мск 5 февраля 2027 года. Воскрешение после смерти недоступно, но погибшего персонажа можно перенести в другой режим с учётом ограничений сервера."),
    24315750: ("2026-12-15", "retail", ["События", "Награды"],
        "Подарки Зимнего Покрова появятся под ёлками 25 декабря",
        "Праздник продлится до 2 января. Первые задания ждут в Оргриммаре и Стальгорне. У праздничных торговцев появились новые наряды за зачарованные снежинки."),
    24317870: ("2026-12-14", "retail", ["Разработка", "Обновление"],
        "Выход Eclipse перенесли на середину февраля",
        "Ион Хаззикостас объяснил, зачем команде дополнительное время для обновления 12.2. Середина февраля остаётся ориентиром. Окончательную дату ещё не утвердили."),
    24319212: ("2026-12-11", "all", ["Обзор недели", "Рейды", "Вылазки"],
        "Испытания Асталора и рейды Forever в обзоре недели",
        "Выпуск знакомит с дополнительными условиями вылазок третьего сезона Midnight. В части о Forever собраны ссылки на описание трёх рейдов, подкаст и новый рассказ."),
    24315649: ("2026-12-10", "forever", ["Разработка", "Сообщество"],
        "Как команда Forever принимает решения об устройстве игры",
        "В подкасте Countdown To Classic дизайнеры Джош Гринфилд и Крис Зирхут обсуждают подход к разработке вместе с ведущим инженером Норой Миллс."),
    24320506: ("2026-12-09", "forever", ["Рейды"],
        "В Forever открылись три рейда для персонажей 60-го уровня",
        "Для Barrow Deeps нужны 10 игроков, для Вершины Хиджала — 20, для Логова Ониксии — 40. В Европе все три рейда обновляются по средам в 07:00 мск."),
    24319209: ("2026-12-08", "retail", ["Награды", "События"],
        "К 30-летию Battle.net подготовили набор для путешественников",
        "До 5 января в продаже юбилейный комплект со скидкой за уже собранные предметы. За просмотр личной истории Battle.net предусмотрена отдельная награда для дома — плюшевый мурлок."),
    24316737: ("2026-12-08", "retail", ["Вылазки", "Сезон", "Награды"],
        "В третьем сезоне Midnight появятся испытания Асталора",
        "Когда ты достигнешь пятого ранга прогресса вылазок, Асталор появится в изобильной вылазке 11-го уровня. Среди добровольных условий — прохождение без смертей и ограничение уровня предметов."),
    24315648: ("2026-12-07", "forever", ["История"],
        "«Дорога в вечность» рассказывает о цене бессмертия в Forever",
        "В озвученном рассказе Джонатана Мэйберри действие разворачивается на горе Хиджал. Блэкторн обещает своим сторонникам свободу и вечную жизнь."),
    24316574: ("2026-12-04", "all", ["Обзор недели", "Обновление"],
        "Возвращение в Дорногал и первые шаги в Talebound в обзоре недели",
        "Blizzard собрала материалы о новой главе Midnight и подготовке к рейдам Forever. Для игроков Classic в выпуске есть анонс следующего обновления острова Кель’Данас."),
    24316572: ("2026-12-03", "classic", ["Обновление", "Рейды", "Подземелья"],
        "В Burning Crusade Classic Anniversary откроют остров Кель’Данас",
        "Обновление Fury of the Sunwell выйдет 15 января в 02:00 мск. Продвижение Армии Расколотого Солнца зависит от общего вклада игроков сервера в ежедневные задания."),
    24317679: ("2026-12-03", "retail", ["Обновление", "История"],
        "В Midnight вышло обновление Echoes of the Worldcore",
        "Продолжение кампании начинается в Дорногале. Ли Ли Буйный Портер проведёт игроков по историям Джайны, Тралла, титанов и Тира. Открыт и новый режим Talebound."),
    24317684: ("2026-12-03", "forever", ["Рейды", "Разработка"],
        "Разработчики Forever рассказали о подготовке рейдов",
        "Ведущий дизайнер сражений Майкл Наталс и старшие дизайнеры Джей Хартман и Роуэн Райдер обсуждают с гостями подкаста рейдовые бои."),
    24316569: ("2026-12-02", "retail", ["Обновление", "История"],
        "В Talebound можно пройти мрачные сказки в одиночку или с друзьями",
        "Игрокам предстоит исследовать главы с боссами, головоломками и реликвиями. На выбор есть три уровня сложности. Между приключениями герои возвращаются в деревню Квиллгрейв."),
    24316570: ("2026-12-01", "retail", ["Награды", "События"],
        "Четыре часа на Twitch принесут украшение для дома",
        "Свяжи Twitch с Battle.net и посмотри четыре часа стримов WoW с активными Drops до 21:00 мск 29 декабря. Награду забери в Twitch."),
    24315283: ("2026-12-01", "retail", ["События", "Подземелья", "Награды"],
        "Путешествия во времени пройдут в Европе до 27 января",
        "Четыре подземелья дают усиление на 30% к получаемому опыту. Чтобы открыть сезонное ездовое животное, заработай это усиление в любые четыре недели события."),
    24316984: ("2026-12-01", "retail", ["Сезон", "Награды", "Разработка"],
        "Blizzard показала новый тип предметов для третьего сезона Midnight",
        "По плану разработчиков, для создания вещей Fabled в катализаторе понадобятся угли из эпохальных рейдов и ключей от +16. Количество доступных углей ограничат по неделям."),
    24315285: ("2026-12-01", "retail", ["Обновление", "Рейды", "Подземелья"],
        "Что появится в Eclipse помимо финала кампании Midnight",
        "Анонсированы рейд The Worldcore, подземелье Thraegar’s Stand и легендарное оружие Midnight’s Edge. Паладинами смогут стать ночные эльфы, отрекшиеся и тролли Чёрного Копья."),
    24315284: ("2026-11-30", "all", ["Разработка"],
        "Ион Хаззикостас становится исполнительным продюсером WoW",
        "Холли Лонгдейл сообщила о переходе на новую должность в Blizzard. В совместном обращении руководители рассказали, как распределят ответственность за World of Warcraft."),
    24317868: ("2026-11-30", "retail", ["Обновление", "Награды"],
        "Подробный список изменений Echoes of the Worldcore",
        "В заметках к обновлению Blizzard собрала изменения профессий, домов и интерфейса. Отдельно разобраны задания в Дорногале и награды за валюту отряда в Talebound."),
}

TOPICS = [
    (r"hot[ -]?fix|bug fix|known issues", "Исправления"),
    (r"patch notes|update notes|content update|now live|pre.patch|goes live|release|overview", "Обновление"),
    (r"season\s*\d|seasonal", "Сезон"),
    (r"mythic\s*\+|keystone|dungeon|timewalking|timeways", "Подземелья"),
    (r"delve", "Вылазки"),
    (r"\braid|world first", "Рейды"),
    (r"trading post|winter veil|event|festival|timewalking|twitch|anniversary celebration", "События"),
    (r"rewards?|trading post|drops?|earn|loot|vault|gear|mounts?", "Награды"),
    (r"\bshop\b|\bsale\b|% off|purchase|savings|bundle", "Магазин"),
    (r"developer|development|\bptr\b|\bbeta\b|preview|a note from|road ahead|looking ahead|roadmap", "Разработка"),
    (r"wow weekly|this week in", "Обзор недели"),
    (r"short story|\bcomic\b|lorewalking|cinematic|audio drama", "История"),
    (r"\bpvp\b|arena|battleground", "PvP"),
    (r"\bhardcore\b", "Hardcore"),
    (r"podcast|blizzcon|community|esports", "Сообщество"),
]
PREVIEWS = [
    (r"hot[ -]?fix", "Оперативные исправления", "В журнале правок Blizzard изменения сгруппированы по датам. Для части из них может потребоваться перезапуск игровых миров."),
    (r"wow weekly|this week in", "Итоги недели", "Blizzard объединила анонсы недели в одном выпуске. В нём собраны ссылки на отдельные материалы."),
    (r"trading post", "Новости Торговой лавки", "Blizzard опубликовала материал о Торговой лавке. Подборку предметов и сроки смотри в официальном анонсе."),
    (r"twitch", "Новости WoW на Twitch", "Проверь, какие трансляции участвуют в событии и до какого времени можно забрать награды."),
    (r"patch notes|update notes", "Список изменений", "Blizzard опубликовала заметки об обновлении. Проверь разделы, которые относятся к твоей версии игры."),
    (r"development notes|public test|\bptr\b|\bbeta\b", "Новости тестирования", "Публикация касается тестовой версии. До выхода обновления механики и сроки могут измениться."),
    (r"\bpodcast", "Новый выпуск подкаста", "На странице Blizzard можно посмотреть выпуск и узнать, кто участвовал в разговоре."),
    (r"short story|\bcomic\b|cinematic", "Истории Азерота", "Blizzard выпустила новый сюжетный материал о мире Warcraft."),
    (r"season.*(?:end|before|last chance)", "Завершение сезона", "Проверь список сезонных целей и сроки получения наград в своём регионе."),
    (r"\bseason", "Сезонные новости", "Blizzard опубликовала подробности о сезоне. Сверь доступность контента и сроки для своего региона."),
    (r"\bshop\b|\bsale\b|% off|purchase|savings|bundle", "Предложения магазина", "В официальном анонсе собраны условия предложения. Цены и доступность могут различаться по регионам."),
    (r"mythic\s*\+|dungeons?|keystone", "Новости подземелий", "Blizzard опубликовала подробности о подземельях. Перед сбором группы сверь версию игры и условия участия."),
    (r"\bdelves?", "Новости вылазок", "Blizzard рассказала о вылазках. В первоисточнике можно проверить детали для текущего этапа игры."),
    (r"\braid", "Новости рейдов", "На странице Blizzard собраны подробности о рейдовом контенте для указанной версии игры."),
    (r"\bpvp\b|arena|battleground", "Новости PvP", "Blizzard опубликовала материал о сражениях между игроками."),
    (r"\bdevelopers?|roadmap|development|a note from|road ahead", "Комментарий разработчиков", "Команда World of Warcraft рассказала о своих планах. Детали могут измениться до выхода обновлений."),
    (r"\bevent|festival|winter veil|timewalking", "События Азерота", "В официальном анонсе можно сверить сроки и условия участия в событии."),
    (r"\bupdate|goes live|now live|release|pre.patch", "Обновление игры", "В официальной публикации Blizzard собраны подробности обновления. Перед входом в игру сверь время запуска для своего региона."),
]
REGIONS = {"retail": "WoW", "forever": "WoW Forever", "classic": "WoW Classic", "all": "WoW"}
MONTHS = "января февраля марта апреля мая июня июля августа сентября октября ноября декабря".split()


def time_utc(raw):
    if not isinstance(raw, str) or len(raw) > 40:
        raise ValueError("date")
    dt = datetime.fromisoformat(raw.replace("Z", "+00:00"))
    if dt.tzinfo is None:
        raise ValueError("zone")
    return dt.astimezone(UTC)


def iso(value):
    return value.isoformat(timespec="seconds").replace("+00:00", "Z")


def clean(value, cap=400):
    if not isinstance(value, str) or len(value) > cap:
        return ""
    text = " ".join(unescape(value).split())
    if not text or re.search(r"[<>\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]", text):
        return ""
    return text


def picture(data):
    if not isinstance(data, dict):
        return None
    url = data.get("url")
    if not isinstance(url, str):
        return None
    if url.startswith("//"):
        url = "https:" + url
    pattern = r"https://bnetcmsus-a\.akamaihd\.net/cms/blog_thumbnail/[A-Za-z0-9_-]{1,10}/[A-Za-z0-9_-]{3,160}\.(?:jpg|jpeg|png|webp)"
    return url if re.fullmatch(pattern, url, re.I) else None


def canonical(ident, path):
    if not isinstance(path, str) or not re.fullmatch(
            r"/news/" + str(ident) + r"/[\w\-™®’']{1,440}", path):
        return None
    return BASE + "/en-gb" + quote(path, safe="/-")


def stories(blob):
    if not blob or len(blob) > MAX_BYTES:
        raise ValueError("size")
    body = blob.decode("utf-8")
    mark = re.search(r'<script\s+id=["\x27]model["\x27]\s*>\s*model\s*=\s*', body)
    if not mark:
        raise ValueError("missing model")
    # Decode Blizzard's JSON value. Never run embedded page JavaScript.
    data = json.JSONDecoder().raw_decode(body, mark.end())[0]
    entries = data["blogList"]["blogs"]
    if not isinstance(entries, list) or not 1 <= len(entries) <= 100:
        raise ValueError("missing blogs")
    return entries


def tags_and_edition(title, row):
    t = title.lower()
    weekly = "wow weekly" in t or "this week in" in t
    if weekly:
        ed = "all"
    elif "forever" in t:
        ed = "forever"
    elif re.search(r"\b(?:classic|bcca|mop classic|season of discovery)\b", t):
        ed = "classic"
    elif re.search(r"midnight|eclipse|retail|modern wow|mythic\s*\+|delves?|talebound", t):
        ed = "retail"
    else:
        ed = "all"
    extra = clean(row.get("description"), 1500)
    # Boilerplate hotfix summaries often list several game versions.
    details = t if re.search(r"hot[ -]?fix", t) else t + " " + extra.lower()
    tags = [label for rule, label in TOPICS if re.search(rule, details)]
    return ed, (tags[:5] or ["Сообщество"])


def auto_copy(title, row, dt, official_ru):
    ed, tags = tags_and_edition(title, row)
    t = title.casefold()
    caption = ""
    summary = ""
    for rule, headline, note in PREVIEWS:
        if re.search(rule, t, re.I):
            caption, summary = headline, note
            break
    if not caption:
        caption = "Новости от Blizzard"
        summary = "Новая публикация в официальной ленте World of Warcraft. Подробности доступны на странице Blizzard."
    header = REGIONS[ed]
    for pattern, label in ((r"\bmidnight\b", "Midnight"), (r"\beclipse\b", "Eclipse"),
                           (r"\btalebound\b", "Talebound"), (r"\bblizzcon\b", "BlizzCon")):
        if re.search(pattern, t):
            header = label
            break
    version = re.search(r"\b\d{1,2}\.\d{1,2}(?:\.\d{1,2})?\b", t)
    season = re.search(r"\bseason\s+(\d{1,2})\b", t)
    if version:
        header += " " + version[0]
    elif season and header != "WoW":
        header += ", сезон " + season[1]
    result = caption + " · " + header + " · " + str(dt.day) + " " + MONTHS[dt.month - 1]
    if "hardcore" in t and "Hardcore" not in result:
        result += " Hardcore"
    # Preserve the original English headline separately for topics outside the
    # vocabulary. Never infer a change to an ability, release date or reward.
    return ed, tags, official_ru or result, summary


def build(row, now, russian):
    if not isinstance(row, dict) or row.get("status") != "live" or row.get("draft") or row.get("pending"):
        return None
    ident = row.get("id")
    if type(ident) is not int or not 1_000_000 <= ident < 1_000_000_000:
        return None
    title = clean(row.get("title"))
    url = canonical(ident, row.get("url"))
    if not title or not url:
        return None
    published = time_utc(row.get("published"))
    if published > now or published.date().isoformat() < SINCE:
        return None
    try:
        updated = time_utc(row.get("updated"))
    except (ValueError, OverflowError):
        updated = published
    date = published.date().isoformat()
    known = COPY.get(ident)
    if known and known[0] == date:
        _, edition, tags, ru_title, note = known
        editorial = "manual"
    else:
        edition, tags, ru_title, note = auto_copy(title, row, published, russian.get(ident))
        editorial = "localized" if ident in russian else "rules"
    return {"id": "blizzard-" + str(ident), "title": ru_title, "summary": note, "date": date,
            "edition": edition, "tags": tags, "url": url, "source": "Blizzard", "language": "ru",
            "image": None, "imageUrl": picture(row.get("thumbnail")), "publishedAt": iso(published),
            "updatedAt": iso(updated), "editorial": editorial, "sourceLanguage": "en",
            "sourceTitle": title}


class Direct(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


RU = BASE + "/ru-ru/news"


def fetch(url, cache):
    if url not in PAGES + (RU,):
        raise ValueError("unexpected URL")
    headers = {"Accept": "text/html", "User-Agent": "AtlasWoWNews/1.0"}
    for header, field in (("If-None-Match", "etag"), ("If-Modified-Since", "lastModified")):
        cached = cache.get(field, "")
        if isinstance(cached, str) and re.fullmatch(r"[ -~]{1,250}", cached):
            headers[header] = cached
    for attempt in range(2):
        try:
            request = Request(url, headers=headers)
            with build_opener(Direct()).open(request, timeout=12) as res:
                if res.geturl() != url or res.status != 200 or res.headers.get_content_type() != "text/html":
                    raise ValueError("content type")
                blob = res.read(MAX_BYTES + 1)
                info = {}
                for header, field in (("ETag", "etag"), ("Last-Modified", "lastModified")):
                    value = res.headers.get(header, "")
                    if re.fullmatch(r"[ -~]{1,250}", value):
                        info[field] = value
                return blob, info
        except HTTPError as exc:
            with exc:
                if exc.code == 304 and (cache.get("etag") or cache.get("lastModified")):
                    return None, cache
                if attempt or exc.code not in (500, 502, 503, 504):
                    raise
        except (URLError, OSError, HTTPException):
            if attempt:
                raise
        time.sleep(0.7)
    raise RuntimeError("no response")


ERRORS = (ValueError, LookupError, TypeError, RecursionError, OverflowError, OSError, HTTPException)


def snapshot(output):
    if not output.exists():
        return {}
    saved = json.loads(output.read_text(encoding="utf-8"))
    if (saved.get("schema") != 1 or saved.get("source") != "Blizzard" or
            not isinstance(saved.get("items"), list)):
        raise ValueError("Unexpected existing news.json format")
    for item in saved["items"]:
        key = item["id"]
        url = urlsplit(item["url"])
        if (not re.fullmatch(r"blizzard-\d{7,9}", key) or url.netloc != "worldofwarcraft.blizzard.com" or
                url.scheme != "https" or not url.path.startswith("/en-gb/news/" + key[9:] + "/")):
            raise ValueError("Unrecognized cached news URL")
    return saved


def collect(before, now, download=fetch):
    checked = iso(now)
    old = {r["url"]: r for r in before.get("sources", [])}
    merged = {item["id"]: item for item in before.get("items", [])}
    reports = []
    successful = 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        tasks = {url: pool.submit(download, url, old.get(url, {}) if merged else {}) for url in PAGES}
        # A Russian mirror is optional. Old stories from it never enter the feed.
        ru = pool.submit(download, RU, {})
        rus = {}
        try:
            for article in stories(ru.result()[0]):
                if not isinstance(article, dict) or article.get("status") != "live":
                    continue
                title = clean(article.get("title"))
                if re.search("[А-Яа-яЁё]", title) and article.get("id"):
                    rus[article["id"]] = title
        except ERRORS:
            pass
        for url, task in tasks.items():
            state = dict(old.get(url, {}))
            state.update(url=url, status="error")
            state.setdefault("lastOkAt", None)
            try:
                raw, cache = task.result()
                if raw is not None:
                    rows = []
                    for rec in stories(raw):
                        try:
                            entry = build(rec, now, rus)
                        except ERRORS:
                            continue
                        if entry:
                            rows.append(entry)
                    if not rows:
                        raise ValueError("empty or outdated news")
                    for item in rows:
                        current = merged.get(item["id"])
                        if current and (current["publishedAt"], current["updatedAt"]) > (item["publishedAt"], item["updatedAt"]):
                            continue
                        merged[item["id"]] = item
                    state = {"url": url, "count": len(rows), **cache}
                state.update(status="ok", lastOkAt=checked)
                successful += 1
            except ERRORS as exc:
                print("::warning::Blizzard feed unavailable", url, type(exc).__name__)
            reports.append(state)
    if not merged:
        raise RuntimeError("No current or cached WoW news. No file was written.")
    items = sorted(merged.values(), key=lambda item: (item["publishedAt"], item["id"]), reverse=True)
    return {"schema": 1, "checkedAt": checked, "lastOkAt": checked if successful else before.get("lastOkAt"),
            "status": "ok" if successful == len(PAGES) else "partial" if successful else "cached",
            "source": "Blizzard", "sources": reports, "items": items[:MAX_STORIES]}


def save(data, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    descriptor, temp = tempfile.mkstemp(dir=path.parent, prefix=".atlas-news-")
    try:
        with os.fdopen(descriptor, "w", encoding="utf-8") as file:
            json.dump(data, file, ensure_ascii=False, indent=1)
            file.write("\n")
        os.chmod(temp, 0o644)
        os.replace(temp, path)
    finally:
        if os.path.exists(temp):
            os.unlink(temp)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=Path("atlas/assets/news.json"))
    args = parser.parse_args()
    data = collect(snapshot(args.output), datetime.now(UTC))
    save(data, args.output)
    print("Atlas news", data["status"], len(data["items"]), "articles through", data["items"][0]["date"])


if __name__ == "__main__":
    main()
