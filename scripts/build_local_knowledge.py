#!/usr/bin/env python3
"""
SpaceMAZ local knowledge builder.

Downloads a public Wikimedia pages-articles dump for one wiki, parses it
incrementally and writes UTF-8 JSONL shards that the SpaceMAZ PWA can import
into IndexedDB. One connection is used at a time. No dataset is uploaded to
GitHub or Vercel by this script.

Examples:
  python scripts/build_local_knowledge.py --wiki ruwiki
  python scripts/build_local_knowledge.py --wiki azwiki
  python scripts/build_local_knowledge.py --wiki enwiki
  python scripts/build_local_knowledge.py --wiki enwiki --max-pages 100000
  python scripts/build_local_knowledge.py --wiki ruwiki,azwiki,trwiki,enwiki
"""
from __future__ import annotations

import argparse
import bz2
import json
import re
import sys
import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path
from typing import Iterator
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
RAW_DIR = ROOT / "data" / "raw"
OUT_DIR = ROOT / "data" / "knowledge"
USER_AGENT = "SpaceMAZ-AI-KnowledgeBuilder/1.0 (https://github.com/Mehdipro34/SpaceMAZ-AI)"
LICENSE_TEXT = "Original text is generally available under GNU Free Documentation License (GFDL) and Creative Commons Attribution-ShareAlike 4.0; project-specific and per-page exceptions may apply. Preserve attribution and verify before redistribution."
LICENSE_URL = "https://dumps.wikimedia.org/legal.html"
ARTICLE_URL = "https://{lang}.wikipedia.org/wiki/{title}"
DOWNLOAD_BLOCK = 1024 * 1024


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Build large, local SpaceMAZ knowledge packs from Wikimedia dumps.")
    parser.add_argument("--wiki", default="ruwiki", help="Wiki database name, e.g. ruwiki, azwiki, enwiki, dewikisource.")
    parser.add_argument("--max-pages", type=int, default=0, help="Maximum pages per wiki; 0 means no application-imposed page cap.")
    parser.add_argument("--shard-mb", type=int, default=32, help="Approximate uncompressed JSONL shard size in MiB.")
    parser.add_argument("--min-chars", type=int, default=220, help="Ignore very short pages.")
    parser.add_argument("--max-chars", type=int, default=60000, help="Maximum extracted text stored per page.")
    parser.add_argument("--keep-raw", action="store_true", help="Keep downloaded compressed XML after conversion.")
    parser.add_argument("--skip-download", action="store_true", help="Parse an already-downloaded .bz2 file.")
    parser.add_argument("--pause", type=float, default=0.2, help="Pause between completed wiki dumps.")
    return parser.parse_args()


def request(url: str, method: str = "GET", headers: dict | None = None):
    request_headers = {"User-Agent": USER_AGENT, "Accept": "*/*"}
    if headers:
        request_headers.update(headers)
    req = urllib.request.Request(url, headers=request_headers, method=method)
    return urllib.request.urlopen(req, timeout=60)


def download_resumable(url: str, destination: Path) -> None:
    destination.parent.mkdir(parents=True, exist_ok=True)
    partial = destination.with_suffix(destination.suffix + ".part")
    existing = partial.stat().st_size if partial.exists() else 0
    headers = {"Range": f"bytes={existing}-"} if existing else {}
    try:
        response = request(url, headers=headers)
    except urllib.error.HTTPError as exc:
        if exc.code in (429, 503):
            delay = int(exc.headers.get("Retry-After", "30"))
            raise RuntimeError(f"Источник ограничил загрузку. Повтори позже; сервер попросил подождать {delay} сек.") from exc
        raise
    status = getattr(response, "status", 200)
    if existing and status != 206:
        response.close()
        partial.unlink(missing_ok=True)
        response = request(url)
        existing = 0
    length = response.headers.get("Content-Length")
    total = (existing + int(length)) if length and length.isdigit() else None
    mode = "ab" if existing else "wb"
    downloaded = existing
    started = time.monotonic()
    try:
        with response, partial.open(mode) as output:
            while True:
                block = response.read(DOWNLOAD_BLOCK)
                if not block:
                    break
                output.write(block)
                downloaded += len(block)
                elapsed = max(0.1, time.monotonic() - started)
                speed = downloaded / elapsed / (1024 * 1024)
                if total:
                    percent = downloaded * 100 / total
                    print(f"\rDownload {percent:5.1f}% · {downloaded/1e9:.2f}/{total/1e9:.2f} GB · {speed:.1f} MB/s", end="", flush=True)
                else:
                    print(f"\rDownload {downloaded/1e9:.2f} GB · {speed:.1f} MB/s", end="", flush=True)
        print()
        partial.replace(destination)
    except Exception:
        print("\nЗагрузка прервана. Частичный файл сохранён; следующий запуск попробует продолжить.")
        raise


def local_name(tag: str) -> str:
    return tag.rsplit("}", 1)[-1]


def clean_wikitext(source: str, max_chars: int) -> str:
    text = source.replace("\r", "\n")
    text = re.sub(r"<!--.*?-->", " ", text, flags=re.S)
    text = re.sub(r"<(ref|gallery|math|timeline|score|nowiki)[^>]*>.*?</\1\s*>", " ", text, flags=re.I | re.S)
    text = re.sub(r"<ref\b[^>]*/\s*>", " ", text, flags=re.I)
    text = re.sub(r"<references\b[^>]*/?\s*>", " ", text, flags=re.I)
    for _ in range(8):
        reduced = re.sub(r"\{\{[^{}]*\}\}", " ", text, flags=re.S)
        if reduced == text:
            break
        text = reduced
    text = re.sub(r"\[\[(?:[^\]|]*\|)?([^\]]+)\]\]", r"\1", text)
    text = re.sub(r"\[(?:https?://\S+)\s+([^\]]+)\]", r"\1", text)
    text = re.sub(r"\[https?://[^\]]+\]", " ", text)
    text = re.sub(r"^\s*\|.*$", " ", text, flags=re.M)
    text = re.sub(r"^\s*[=]{2,}.*?[=]{2,}\s*$", " ", text, flags=re.M)
    text = re.sub(r"'{2,}", "", text)
    text = re.sub(r"<[^>]+>", " ", text)
    text = re.sub(r"(?m)^\s*[*#;:]+\s*", "", text)
    text = re.sub(r"&nbsp;|&#160;", " ", text, flags=re.I)
    text = re.sub(r"&amp;", "&", text)
    text = re.sub(r"&lt;", "<", text)
    text = re.sub(r"&gt;", ">", text)
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    text = re.sub(r"https?://\S+", " ", text)
    return text.strip()[:max_chars]


def extract_page(page: ET.Element, wiki: str, max_chars: int, min_chars: int) -> dict | None:
    values: dict[str, str] = {}
    for child in page:
        tag = local_name(child.tag)
        if tag == "title":
            values["title"] = child.text or ""
        elif tag == "ns":
            values["ns"] = child.text or ""
        elif tag == "id" and "page_id" not in values:
            values["page_id"] = child.text or ""
        elif tag == "redirect":
            values["redirect"] = "1"
        elif tag == "revision":
            for item in child.iter():
                if local_name(item.tag) == "text":
                    values["wikitext"] = item.text or ""
                    break

    if values.get("ns") != "0" or values.get("redirect") == "1":
        return None
    title = values.get("title", "").strip()
    page_id = values.get("page_id", "").strip()
    wikitext = values.get("wikitext", "")
    if not title or not page_id or not wikitext:
        return None
    text = clean_wikitext(wikitext, max_chars)
    if len(text) < min_chars:
        return None

    lang = wiki.removesuffix("wiki").removesuffix("wikibooks").removesuffix("wikisource").removesuffix("wiktionary")
    slug = quote(title.replace(" ", "_"), safe="()_-,")
    url = ARTICLE_URL.format(lang=lang, title=slug)
    terms = re.findall(r"[\w\u0400-\u04ff]{4,}", text.lower(), flags=re.UNICODE)
    frequencies: dict[str, int] = {}
    for term in terms:
        if len(term) <= 24:
            frequencies[term] = frequencies.get(term, 0) + 1
    tags = [term for term, _ in sorted(frequencies.items(), key=lambda item: (-item[1], item[0]))[:16]]
    return {
        "id": f"{wiki}:{page_id}",
        "title": title,
        "title_ru": title if lang == "ru" else None,
        "author": ["Wikimedia contributors"],
        "year": None,
        "lang": lang,
        "dept": "general",
        "subdept": wiki,
        "type": "encyclopedia_article" if wiki.endswith("wiki") else "reference_text",
        "source": "wikimedia_dump",
        "source_id": page_id,
        "isbn": None,
        "summary": text,
        "key_ideas": [],
        "use_in_ai": "Retrieved reference text. Check the linked page, date, context and independent sources before treating claims as verified.",
        "modes": ["study", "news_business", "thoughts"],
        "related": [],
        "tags": [wiki, *tags],
        "verified": False,
        "source_url": url,
        "license": LICENSE_TEXT,
        "license_url": LICENSE_URL,
        "license_review_required": True,
        "attribution": f"{title} — Wikimedia contributors; see the source page for revision history."
    }


def write_wiki(wiki: str, raw_file: Path, out_dir: Path, args: argparse.Namespace) -> dict:
    output = out_dir / wiki
    output.mkdir(parents=True, exist_ok=True)
    target_size = max(1, args.shard_mb) * 1024 * 1024
    shard_no = 1
    shard_bytes = 0
    count = 0
    scanned = 0
    output_file = None
    manifest = {
        "wiki": wiki,
        "dump_file": raw_file.name,
        "source": f"https://dumps.wikimedia.org/{wiki}/latest/",
        "license_note": LICENSE_TEXT,
        "license_reference": LICENSE_URL,
        "shard_mebibytes_target": args.shard_mb,
        "generated_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "records": 0,
        "bytes": 0,
        "shards": []
    }

    def open_shard(number: int):
        path = output / f"{wiki}-{number:05d}.jsonl"
        return path, path.open("wb")

    with bz2.open(raw_file, "rb") as source:
        iterator = ET.iterparse(source, events=("start", "end"))
        _, root = next(iterator)
        for event, page in iterator:
            if event != "end" or local_name(page.tag) != "page":
                continue
            scanned += 1
            record = extract_page(page, wiki, args.max_chars, args.min_chars)
            page.clear()
            root.clear()
            if record:
                encoded = (json.dumps(record, ensure_ascii=False, separators=(",", ":")) + "\n").encode("utf-8")
                if output_file is None or shard_bytes + len(encoded) > target_size:
                    if output_file:
                        output_file.close()
                        manifest["shards"].append({"file": shard_path.name, "bytes": shard_bytes})
                    shard_path, output_file = open_shard(shard_no)
                    shard_no += 1
                    shard_bytes = 0
                output_file.write(encoded)
                shard_bytes += len(encoded)
                count += 1
                if count % 10000 == 0:
                    print(f"{wiki}: {count:,} записей · просмотрено {scanned:,} страниц · текущий файл {shard_path.name}")
            if args.max_pages and scanned >= args.max_pages:
                break

    if output_file:
        output_file.close()
        manifest["shards"].append({"file": shard_path.name, "bytes": shard_bytes})
    manifest["records"] = count
    manifest["pages_scanned"] = scanned
    manifest["bytes"] = sum(x["bytes"] for x in manifest["shards"])
    (output / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{wiki}: создано {count:,} записей, {manifest['bytes']/1e9:.2f} GB в {len(manifest['shards'])} файлах.")
    return manifest


def main() -> int:
    args = parse_args()
    wikis = [item.strip().lower() for item in args.wiki.split(",") if item.strip()]
    if not wikis:
        print("Укажи хотя бы один wiki, например ruwiki.", file=sys.stderr)
        return 2
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    manifests = []
    for index, wiki in enumerate(wikis):
        if not re.fullmatch(r"[a-z0-9_]+", wiki):
            raise ValueError(f"Недопустимый идентификатор wiki: {wiki}")
        raw_file = RAW_DIR / f"{wiki}-latest-pages-articles-multistream.xml.bz2"
        url = f"https://dumps.wikimedia.org/{wiki}/latest/{raw_file.name}"
        print(f"\n[{index + 1}/{len(wikis)}] {wiki}")
        print("Источник:", url)
        if not args.skip_download and not raw_file.exists():
            print("Загружается официальный сжатый дамп. Он может занимать много гигабайт.")
            download_resumable(url, raw_file)
        if not raw_file.exists():
            raise FileNotFoundError(f"Не найден {raw_file}. Скачай официальный дамп или убери --skip-download.")
        manifests.append(write_wiki(wiki, raw_file, OUT_DIR, args))
        if not args.keep_raw:
            raw_file.unlink(missing_ok=True)
            print("Сжатый оригинал удалён после успешного преобразования, чтобы освободить место на диске.")
        if index < len(wikis) - 1:
            time.sleep(max(0, args.pause))
    master = {
        "project": "SpaceMAZ AI",
        "created_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "wikis": manifests,
        "notes": [
            "These files stay on the local computer; do not commit multi-gigabyte packs to GitHub or deploy them to Vercel.",
            "Wikimedia text is reused under the relevant project license. Preserve attribution and check local jurisdiction and the source project's current terms.",
            "This is a retrieval knowledge corpus, not a pretrained or fine-tuned generative language model."
        ]
    }
    (OUT_DIR / "manifest.json").write_text(json.dumps(master, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except KeyboardInterrupt:
        print("\nОстановлено пользователем. Скачанный файл сохранён; преобразование можно запустить повторно.", file=sys.stderr)
        raise SystemExit(130)
