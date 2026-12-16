"""Keep searchable source material locally. Only director-authored structured lessons can specify operations."""
import hashlib
import json
import re
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

from vm_atlas import local_recipe_db


class Article(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []
        self.hidden = 0

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style", "template", "noscript"):
            self.hidden += 1
        if tag in ("p", "div", "br", "li", "h1", "h2", "h3", "section"):
            self.parts.append("\n")

    def handle_endtag(self, tag):
        if tag in ("script", "style", "template", "noscript"):
            self.hidden = max(0, self.hidden-1)

    def handle_data(self, text):
        if not self.hidden:
            self.parts.append(text)


def database():
    db = local_recipe_db()
    db.execute("CREATE TABLE IF NOT EXISTS readings (id INTEGER PRIMARY KEY, source TEXT UNIQUE, digest TEXT)")
    db.execute("CREATE VIRTUAL TABLE IF NOT EXISTS passages USING fts5(source UNINDEXED, text)")
    return db


def study(location, provenance):
    if urlsplit(location).scheme in ("http", "https"):
        with urlopen(Request(location, headers={"User-Agent": "VideoMania-Atlas/1.0"}), timeout=30) as response:
            payload = response.read(8_000_001)
            mime = response.headers.get_content_type()
            encoding = response.headers.get_content_charset() or "utf-8"
            if not mime.startswith("text/") and mime != "application/json":
                raise ValueError("Study a text article, or use vm dissect for video")
        source = provenance or location
    else:
        path = Path(location).resolve()
        if path.stat().st_size > 8_000_000:
            raise ValueError("Split readings larger than 8 MB")
        payload = path.read_bytes()
        source = provenance or str(path)
        mime = "text/html" if path.suffix.lower() in (".html",".htm") else "text/plain"
        encoding = "utf-8-sig"
    if len(payload) > 8_000_000:
        raise ValueError("Split readings larger than 8 MB")
    text = payload.decode(encoding)
    if "\x00" in text:
        raise ValueError("Expected a text document")
    if mime == "text/html":
        parser = Article()
        parser.feed(text)
        text = " ".join(parser.parts)
    passages = []
    for line in text.splitlines():
        line = " ".join(line.split())
        if line:
            passages.extend(line[i:i+1600] for i in range(0,len(line),1600))
    if not passages:
        raise ValueError("No readable source text")
    digest = hashlib.sha256(payload).hexdigest()
    db = database()
    try:
        with db:
            db.execute("INSERT INTO readings(source,digest) VALUES(?,?) ON CONFLICT(source) DO UPDATE SET digest=excluded.digest",
                       (source,digest))
            db.execute("DELETE FROM passages WHERE source=?", (source,))
            db.executemany("INSERT INTO passages VALUES(?,?)", [(source,p) for p in passages])
    finally:
        db.close()
    return {"source":source, "sha256":digest, "passages":len(passages)}


def recall(query, limit=4):
    import pocket
    expr = pocket.fts_query(query[:800])
    if not expr:
        return []
    db = database()
    try:
        return [{"source":src, "sha256":digest, "passage":p} for src,digest,p in db.execute(
            "SELECT readings.source, digest, passages.text FROM passages JOIN readings ON readings.source=passages.source "
            "WHERE passages MATCH ? ORDER BY bm25(passages) LIMIT ?", (expr,limit))]
    finally:
        db.close()
