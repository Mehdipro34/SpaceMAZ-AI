#!/usr/bin/env python3
"""
SpaceMAZ local knowledge builder — official Wikimedia Content File Exports.

Downloads monthly current-page XML exports, verifies every archive with the
published SHA256SUMS manifest, parses pages incrementally and writes JSONL
shards for import into the SpaceMAZ browser database.

Examples:
  py -3 scripts/build_local_knowledge.py --wiki ruwiki,azwiki,enwiki
  py -3 scripts/build_local_knowledge.py --wiki ruwiki --max-pages 10000
  py -3 scripts/build_local_knowledge.py --wiki ruwiki,azwiki,trwiki,dewiki,frwiki
  py -3 scripts/build_local_knowledge.py --wiki enwikibooks,ruwikisource
  py -3 scripts/build_local_knowledge.py --wiki enwiki --date 2026-11-01 --keep-raw

Large source and result files stay on the local computer. They are never uploaded
to GitHub or Vercel by this script.
"""
from __future__ import annotations

import argparse
import bz2
import hashlib
import json
import re
import sys
import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
RAW_DIR = ROOT / "data" / "raw"
OUT_DIR = ROOT / "data" / "knowledge"
USER_AGENT = "SpaceMAZ-AI-KnowledgeBuilder/2.0 (local Wikimedia export processing)"
LICENSE_TEXT = (
    "Wikimedia text is generally available under CC BY-SA 4.0 and/or GFDL, "
    "but project-specific and per-page exceptions may apply. Preserve attribution "
    "and verify the exact source-page license before redistribution."
)
LICENSE_URL = "https://dumps.wikimedia.org/legal.html"
EXPORT_DOCS = "https://wikitech.wikimedia.org/wiki/MediaWiki_Content_File_Exports"
DOWNLOAD_BLOCK = 1024 * 1024


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Build a large local SpaceMAZ knowledge corpus from official Wikimedia exports."
    )
    parser.add_argument("--wiki", default="ruwiki,azwiki,enwiki", help="Comma-separated wiki IDs.")
    parser.add_argument("--date", default="", help="Export date YYYY-MM-DD; defaults to first day of this UTC month.")
    parser.add_argument("--max-pages", type=int, default=0, help="Maximum scanned pages per wiki; 0 means no application-imposed cap.")
    parser.add_argument("--shard-mb", type=int, default=32, help="Approximate JSONL shard size in MiB.")
    parser.add_argument("--min-chars", type=int, default=220, help="Ignore pages shorter than this after cleanup.")
    parser.add_argument("--max-chars", type=int, default=60000, help="Maximum extracted characters per page.")
    parser.add_argument("--keep-raw", action="store_true", help="Keep verified downloaded XML/BZ2 files after conversion.")
    parser.add_argument("--skip-download", action="store_true", help="Use only already downloaded, SHA-verified source files.")
    parser.add_argument("--pause", type=float, default=0.15, help="Pause between source files.")
    return parser.parse_args()


def current_export_date() -> str:
    now = datetime.now(timezone.utc)
    return f"{now.year:04d}-{now.month:02d}-01"


def request(url: str, headers: dict | None = None):
    request_headers = {"User-Agent": USER_AGENT, "Accept": "*/*"}
    if headers:
        request_headers.update(headers)
    req = urllib.request.Request(url, headers=request_headers)
    return urllib.request.urlopen(req, timeout=90)


def download_resumable(url: str, destination: Path) -> None:
    destination.parent.mkdir(parents=True, exist_ok=True)
    partial = destination.with_suffix(destination.suffix + ".part")
    existing = partial.stat().st_size if partial.exists() else 0
    headers = {"Range": f"bytes={existing}-"} if existing else {}

    try:
        response = request(url, headers=headers)
    except urllib.error.HTTPError as exc:
        if exc.code in (429, 503):
            retry_after = exc.headers.get("Retry-After", "unknown")
            raise RuntimeError(
                f"Source rate-limited the download (HTTP {exc.code}); "
                f"Retry-After={retry_after}. The partial file is preserved; retry later."
            ) from exc
        raise

    status = getattr(response, "status", 200)
    if existing and status != 206:
        response.close()
        partial.unlink(missing_ok=True)
        response = request(url)
        existing = 0

    length = response.headers.get("Content-Length")
    total = (existing + int(length)) if length and length.isdigit() else None
    downloaded = existing
    started = time.monotonic()

    try:
        mode = "ab" if existing else "wb"
        with response, partial.open(mode) as output:
            while True:
                block = response.read(DOWNLOAD_BLOCK)
                if not block:
                    break
                output.write(block)
                downloaded += len(block)
                speed = downloaded / max(0.1, time.monotonic() - started) / (1024 * 1024)
                if total:
                    percent = min(100.0, downloaded * 100 / total)
                    print(
                        f"\r  Download {percent:5.1f}% · "
                        f"{downloaded/1e9:.2f}/{total/1e9:.2f} GB · {speed:.1f} MB/s",
                        end="", flush=True
                    )
                else:
                    print(f"\r  Download {downloaded/1e9:.2f} GB · {speed:.1f} MB/s", end="", flush=True)
        print()
        partial.replace(destination)
    except Exception:
        print("\nDownload interrupted. Partial data has been kept for a later retry.")
        raise


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as source:
        while True:
            block = source.read(DOWNLOAD_BLOCK)
            if not block:
                break
            digest.update(block)
    return digest.hexdigest()


def fetch_manifest(base_url: str) -> list[tuple[str, str]]:
    sums_url = base_url + "SHA256SUMS"
    try:
        with request(sums_url) as response:
            content = response.read(16 * 1024 * 1024).decode("utf-8", errors="replace")
    except urllib.error.HTTPError as exc:
        if exc.code == 404:
            raise RuntimeError(
                "Official SHA256SUMS has not been published for this wiki/date yet. "
                "The monthly export may still be processing. Check the date and try again later. "
                f"Instructions: {EXPORT_DOCS}"
            ) from exc
        raise

    files: list[tuple[str, str]] = []
    for line in content.splitlines():
        line = line.strip()
        if not line:
            continue
        match = re.match(r"^([0-9a-fA-F]{64})\s+\*?(.+?)\s*$", line)
        if not match:
            continue
        checksum, relative_path = match.groups()
        relative_path = relative_path.lstrip("./")
        if relative_path.startswith("/") or ".." in Path(relative_path).parts:
            raise ValueError(f"Unsafe path in SHA256SUMS: {relative_path}")
        if not relative_path.lower().endswith(".xml.bz2"):
            continue
        files.append((checksum.lower(), relative_path))
    if not files:
        raise RuntimeError("No .xml.bz2 export files were listed in SHA256SUMS.")
    return files


def get_export_manifest(wiki: str, export_date: str) -> tuple[str, list[tuple[str, str]]]:
    base_url = (
        "https://dumps.wikimedia.org/other/mediawiki_content_current/"
        f"{wiki}/{export_date}/xml/bzip2/"
    )
    return base_url, fetch_manifest(base_url)


def get_verified_file(
    base_url: str,
    raw_dir: Path,
    item: tuple[str, str],
    number: int,
    total: int,
    skip_download: bool,
) -> tuple[Path, str]:
    expected_hash, relative_path = item
    safe_relative = Path(relative_path)
    if not safe_relative.parts or any(part in ("", ".", "..") for part in safe_relative.parts):
        raise ValueError(f"Invalid filename in SHA256SUMS: {relative_path}")
    destination = raw_dir / safe_relative
    destination.parent.mkdir(parents=True, exist_ok=True)
    url = base_url + quote(relative_path, safe="/-_.")
    if destination.exists():
        if sha256_file(destination) == expected_hash:
            print(f"  [{number}/{total}] SHA-256 verified: {filename}")
            return destination, expected_hash
        destination.unlink(missing_ok=True)

    if skip_download:
        raise FileNotFoundError(f"Source file is missing or has an invalid hash: {destination}")

    print(f"  [{number}/{total}] Downloading {filename}")
    download_resumable(url, destination)
    actual = sha256_file(destination)
    if actual != expected_hash:
        destination.unlink(missing_ok=True)
        raise RuntimeError(f"SHA-256 mismatch for {filename}; file was removed.")
    print("  SHA-256: OK")
    return destination, expected_hash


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


def source_host(wiki: str) -> tuple[str, str]:
    suffixes = (
        ("wikibooks", "wikibooks.org"),
        ("wikisource", "wikisource.org"),
        ("wiktionary", "wiktionary.org"),
        ("wiki", "wikipedia.org"),
    )
    suffix, host = next(((suffix, host) for suffix, host in suffixes if wiki.endswith(suffix)), ("wiki", "wikipedia.org"))
    return wiki[:-len(suffix)], host


CATEGORY_PREFIXES = [
    "Category", "Категория", "Категорія", "Kateqoriya", "Kategori", "Kategorie",
    "Catégorie", "Categoría", "Categoria", "فئة", "تصنيف", "श्रेणी", "分类", "カテゴリ", "분류"
]

TOPIC_RULES = [
    ("history", ["history", "historical", "истори", "тарих", "tarix", "tarih", "historia", "histoire", "geschichte", "storia", "歴史", "역사", "历史"]),
    ("mathematics", ["mathematics", "math", "математ", "riyaziyyat", "matematik", "matemáticas", "mathématiques", "mathematik", "数学", "수학"]),
    ("physics", ["physics", "физик", "fizika", "fizik", "física", "physique", "physik", "物理", "물리"]),
    ("chemistry", ["chemistry", "хими", "kimya", "química", "chimie", "chemie", "化学", "화학"]),
    ("biology", ["biology", "биолог", "biologiya", "biyoloji", "biología", "biologie", "biologia", "生物", "생물"]),
    ("geography", ["geography", "географ", "coğraf", "geografía", "géographie", "geographie", "地理", "지리"]),
    ("economics", ["econom", "economy", "эконом", "iqtisad", "ekonomi", "economía", "économie", "wirtschaft", "経済", "경제"]),
    ("computer_science", ["computer science", "informatics", "программ", "информат", "kompüter", "bilgisayar", "informática", "informatique", "informatik", "计算机", "컴퓨터"]),
    ("education", ["education", "pedagog", "образован", "педагог", "təhsil", "eğitim", "educación", "éducation", "bildung", "教育", "교육"]),
    ("psychology", ["psychology", "психолог", "psixolog", "psikoloji", "psicología", "psychologie", "心理", "심리"]),
    ("language", ["language", "linguistic", "язык", "dil", "lingüística", "langue", "sprache", "linguaggio", "言語", "언어"]),
    ("literature", ["literature", "novel", "poetry", "литератур", "ədəbiyyat", "edebiyat", "literatura", "littérature", "literatur", "文学", "문학"]),
    ("medicine", ["medicine", "medical", "health", "медицин", "здоров", "səhiyyə", "sağlık", "medicina", "médecine", "medizin", "医学", "의학"]),
]

def classify_topic(title: str, categories: list[str]) -> tuple[str, str]:
    text = " ".join([title, *categories]).casefold()
    for department, needles in TOPIC_RULES:
        for needle in needles:
            if needle.casefold() in text:
                return department, department
    if categories:
        first = re.sub(r"[_\s]+", "_", categories[0].strip().casefold())
        return "general", first[:80] or "general"
    return "general", "general"


def extract_categories(wikitext: str) -> list[str]:
    categories = []
    for prefix in CATEGORY_PREFIXES:
        pattern = r"\[\[" + re.escape(prefix) + r"\s*:\s*([^\]|]+)"
        categories.extend(re.findall(pattern, wikitext, flags=re.I))
    normalized = []
    for item in categories:
        value = re.sub(r"\s+", " ", item.replace("_", " ")).strip()
        if value and value not in normalized:
            normalized.append(value)
    return normalized[:20]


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

    categories = extract_categories(wikitext)
    department, subdepartment = classify_topic(title, categories)
    text = clean_wikitext(wikitext, max_chars)
    if len(text) < min_chars:
        return None

    lang, host = source_host(wiki)
    url = f"https://{lang}.{host}/wiki/{quote(title.replace(' ', '_'), safe='()_,-')}"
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
        "dept": department,
        "subdept": subdepartment,
        "type": "encyclopedia_article" if wiki.endswith("wiki") else "reference_text",
        "source": "wikimedia_content_file_export",
        "source_id": page_id,
        "isbn": None,
        "summary": text,
        "key_ideas": [],
        "use_in_ai": "Retrieved reference text. Check the linked page, date, context and independent sources before treating claims as verified.",
        "modes": ["study", "news_business", "thoughts"],
        "related": [],
        "tags": [wiki, *categories[:12], *tags],
        "verified": False,
        "source_url": url,
        "license": LICENSE_TEXT,
        "license_url": LICENSE_URL,
        "license_review_required": True,
        "attribution": f"{title} — Wikimedia contributors; see the source page for revision history."
    }


def close_shard(writer_state: dict) -> None:
    output = writer_state.get("output")
    if output:
        output.flush()
        output.close()
        writer_state["shards"].append({
            "file": writer_state["shard_path"].name,
            "bytes": writer_state["shard_bytes"],
        })
        writer_state["output"] = None


def parse_xml_file(xml_file: Path, wiki: str, args: argparse.Namespace, writer_state: dict) -> None:
    with bz2.open(xml_file, "rb") as source:
        iterator = ET.iterparse(source, events=("start", "end"))
        _, root = next(iterator)
        for event, page in iterator:
            if event != "end" or local_name(page.tag) != "page":
                continue
            writer_state["scanned"] += 1
            record = extract_page(page, wiki, args.max_chars, args.min_chars)
            page.clear()
            root.clear()
            if record:
                encoded = (json.dumps(record, ensure_ascii=False, separators=(",", ":")) + "\n").encode("utf-8")
                if writer_state["output"] is None or writer_state["shard_bytes"] + len(encoded) > writer_state["target_size"]:
                    close_shard(writer_state)
                    shard_no = writer_state["shard_no"]
                    path = writer_state["output_dir"] / f"{wiki}-{shard_no:05d}.jsonl"
                    writer_state["output"] = path.open("ab")
                    writer_state["shard_path"] = path
                    writer_state["shard_no"] += 1
                    writer_state["shard_bytes"] = path.stat().st_size if path.exists() else 0
                writer_state["output"].write(encoded)
                writer_state["shard_bytes"] += len(encoded)
                writer_state["records"] += 1
                if writer_state["records"] % 10000 == 0:
                    print(
                        f"  {wiki}: {writer_state['records']:,} records · "
                        f"scanned {writer_state['scanned']:,} pages"
                    )
            if args.max_pages and writer_state["scanned"] >= args.max_pages:
                break


def write_wiki(
    wiki: str,
    export_date: str,
    base_url: str,
    manifest_files: list[tuple[str, str]],
    raw_dir: Path,
    out_dir: Path,
    args: argparse.Namespace
) -> dict:
    output_dir = out_dir / wiki / export_date
    output_dir.mkdir(parents=True, exist_ok=True)
    # A restarted conversion starts from clean output shards to avoid duplicate lines.
    for previous in output_dir.glob(f"{wiki}-*.jsonl"):
        previous.unlink(missing_ok=True)
    (output_dir / "manifest.json").unlink(missing_ok=True)

    writer_state = {
        "output_dir": output_dir,
        "target_size": max(1, args.shard_mb) * 1024 * 1024,
        "shard_no": 1,
        "shard_bytes": 0,
        "output": None,
        "shard_path": None,
        "records": 0,
        "scanned": 0,
        "shards": [],
    }

    try:
        for number, item in enumerate(manifest_files, start=1):
            print(f"  Preparing source file {number}/{len(manifest_files)}")
            xml_file, _ = get_verified_file(
                base_url, raw_dir, item, number, len(manifest_files), args.skip_download
            )
            print(f"  Parsing: {xml_file.name}")
            parse_xml_file(xml_file, wiki, args, writer_state)
            close_shard(writer_state)
            if not args.keep_raw:
                xml_file.unlink(missing_ok=True)
            if args.max_pages and writer_state["scanned"] >= args.max_pages:
                break
    except Exception:
        close_shard(writer_state)
        raise

    manifest = {
        "wiki": wiki,
        "export_date": export_date,
        "source": base_url,
        "source_documentation": EXPORT_DOCS,
        "license_note": LICENSE_TEXT,
        "license_reference": LICENSE_URL,
        "records": writer_state["records"],
        "pages_scanned": writer_state["scanned"],
        "bytes": sum(item["bytes"] for item in writer_state["shards"]),
        "shards": writer_state["shards"],
        "generated_at": datetime.now(timezone.utc).isoformat(),
    }
    (output_dir / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(
        f"{wiki}: {manifest['records']:,} records, "
        f"{manifest['bytes']/1e9:.2f} GB JSONL, {len(manifest['shards'])} shards."
    )
    return manifest


def main() -> int:
    args = parse_args()
    wikis = [item.strip().lower() for item in args.wiki.split(",") if item.strip()]
    if not wikis:
        raise ValueError("Specify at least one wiki ID, e.g. ruwiki.")
    if args.shard_mb < 1:
        raise ValueError("--shard-mb must be at least 1.")
    if args.max_pages < 0:
        raise ValueError("--max-pages cannot be negative.")

    export_date = args.date.strip() or current_export_date()
    if not re.fullmatch(r"\d{4}-\d{2}-01", export_date):
        raise ValueError("--date must use YYYY-MM-01.")

    RAW_DIR.mkdir(parents=True, exist_ok=True)
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    manifests = []

    for index, wiki in enumerate(wikis):
        if not re.fullmatch(r"[a-z0-9_]+", wiki):
            raise ValueError(f"Invalid wiki ID: {wiki}")
        raw_dir = RAW_DIR / wiki / export_date
        base_url = (
            "https://dumps.wikimedia.org/other/mediawiki_content_current/"
            f"{wiki}/{export_date}/xml/bzip2/"
        )
        print(f"\n[{index + 1}/{len(wikis)}] {wiki} · {export_date}")
        print("Official export:", base_url)
        manifest_files = fetch_manifest(base_url)
        print(f"SHA256SUMS lists {len(manifest_files)} XML files; they are processed one at a time.")
        manifest = write_wiki(wiki, export_date, base_url, manifest_files, raw_dir, OUT_DIR, args)
        manifests.append(manifest)
        if not args.keep_raw:
            print("Verified source archives were deleted one by one after conversion. JSONL shards remain.")
        if index < len(wikis) - 1:
            time.sleep(max(0, args.pause))

    master = {
        "project": "SpaceMAZ AI",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "export_date": export_date,
        "wikis": manifests,
        "notes": [
            "Large JSONL knowledge shards remain on the local computer; do not commit them to GitHub or deploy them to Vercel.",
            "Each downloaded XML archive was SHA-256 verified against the official export manifest before parsing.",
            "Wikimedia content can have project-specific or per-page reuse conditions. Preserve attribution and verify licenses before redistribution.",
            "This is a retrieval knowledge corpus, not a pretrained or fine-tuned generative language model."
        ]
    }
    (OUT_DIR / "manifest.json").write_text(json.dumps(master, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except KeyboardInterrupt:
        print("\nStopped. Verified source files remain on disk; rerun to continue.", file=sys.stderr)
        raise SystemExit(130)
