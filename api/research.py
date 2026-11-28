# Search and read a few public web pages for local, extractive answering.
# No hosted language model is used. Page content is treated as untrusted input.
import json
import ipaddress
import socket
import threading
import time
from concurrent.futures import ThreadPoolExecutor, wait, FIRST_COMPLETED, TimeoutError as FutureTimeout
from html.parser import HTMLParser
from http.server import BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs
from urllib.request import Request, build_opener, HTTPRedirectHandler

try:
    from ddgs import DDGS
except ImportError:
    from duckduckgo_search import DDGS

USER_AGENT = "SpaceMAZ-AI-Research/1.0 (+https://github.com/Mehdipro34/SpaceMAZ-AI)"
MAX_BODY = 350_000
MAX_TEXT = 10_000
PAGE_COUNT = 4
_LOCK = threading.Lock()
_BUCKETS = {}
_CACHE = {}
WINDOW_SECONDS = 60
MAX_REQUESTS = 5
CACHE_SECONDS = 90

HIGH_DOMAINS = {"who.int", "un.org", "reuters.com", "apnews.com", "bbc.com", "nature.com", "science.org", "britannica.com"}
MEDIUM_DOMAINS = {"wikipedia.org", "ourworldindata.org", "worldbank.org", "imf.org", "oecd.org", "ec.europa.eu"}


def domain_trust(host):
    host = (host or "").lower().removeprefix("www.")
    if host.endswith((".gov", ".gov.uk", ".edu", ".edu.au", ".int", ".ac.uk")):
        return "high"
    if any(host == domain or host.endswith("." + domain) for domain in HIGH_DOMAINS):
        return "high"
    if any(host == domain or host.endswith("." + domain) for domain in MEDIUM_DOMAINS):
        return "medium"
    return "not_assessed"


def validate_public_url(url):
    parsed = urlparse(url)
    if parsed.scheme not in ("http", "https") or not parsed.hostname:
        raise ValueError("Only public HTTP(S) pages are allowed.")
    if parsed.username or parsed.password:
        raise ValueError("Credentials in URLs are not allowed.")
    if parsed.port not in (None, 80, 443):
        raise ValueError("Non-standard URL ports are not allowed.")
    host = parsed.hostname.lower().rstrip(".")
    if host in ("localhost",) or host.endswith((".localhost", ".local", ".internal")):
        raise ValueError("Local hostnames are not allowed.")
    try:
        addresses = socket.getaddrinfo(host, parsed.port or (443 if parsed.scheme == "https" else 80), type=socket.SOCK_STREAM)
    except OSError as exc:
        raise ValueError("Could not resolve public website host.") from exc
    if not addresses:
        raise ValueError("Website host did not resolve.")
    for address in addresses:
        ip = ipaddress.ip_address(address[4][0])
        if not ip.is_global:
            raise ValueError("Private or reserved network addresses are not allowed.")
    return parsed


class SafeRedirectHandler(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        validate_public_url(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


class PageTextParser(HTMLParser):
    SKIP = {"script", "style", "noscript", "svg", "canvas", "nav", "footer", "header", "aside", "form", "button"}
    BLOCK = {"p", "div", "article", "main", "section", "h1", "h2", "h3", "h4", "li", "br", "tr"}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.skip_depth = 0
        self.parts = []
        self.title_parts = []
        self.in_title = False
        self.meta_description = ""

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag in self.SKIP:
            self.skip_depth += 1
            return
        if tag == "title":
            self.in_title = True
        if tag == "meta":
            key = (attrs.get("name") or attrs.get("property") or "").lower()
            if key in ("description", "og:description"):
                self.meta_description = attrs.get("content", "")[:1200]
        if not self.skip_depth and tag in self.BLOCK:
            self.parts.append("\n")

    def handle_endtag(self, tag):
        if tag in self.SKIP and self.skip_depth:
            self.skip_depth -= 1
        elif tag == "title":
            self.in_title = False
        elif not self.skip_depth and tag in self.BLOCK:
            self.parts.append("\n")

    def handle_data(self, data):
        clean = " ".join(data.split())
        if not clean:
            return
        if self.in_title:
            self.title_parts.append(clean)
        if not self.skip_depth:
            self.parts.append(clean)

    def result(self):
        import re
        text = re.sub(r"[ \t]+", " ", " ".join(self.parts))
        text = re.sub(r"\n\s*\n+", "\n", text)
        text = re.sub(r" +\n", "\n", text)
        text = re.sub(r"\n+", "\n", text).strip()
        title = " ".join(self.title_parts).strip()
        return title[:300], (self.meta_description + "\n" + text).strip()[:MAX_TEXT]


def read_page(url):
    try:
        validate_public_url(url)
        request = Request(url, headers={
            "User-Agent": USER_AGENT,
            "Accept": "text/html,text/plain;q=0.9,*/*;q=0.2",
            "Accept-Encoding": "identity",
        })
        opener = build_opener(SafeRedirectHandler())
        with opener.open(request, timeout=5) as response:
            final_url = response.geturl()
            validate_public_url(final_url)
            content_type = (response.headers.get("Content-Type") or "").lower()
            if not any(kind in content_type for kind in ("text/html", "text/plain", "application/xhtml")):
                return {"content": "", "read_error": "unsupported_content_type"}
            raw = response.read(MAX_BODY + 1)
            if len(raw) > MAX_BODY:
                raw = raw[:MAX_BODY]
            charset = response.headers.get_content_charset() or "utf-8"
            text = raw.decode(charset, errors="replace")
            if "html" in content_type or "<html" in text[:1000].lower():
                parser = PageTextParser()
                parser.feed(text)
                title, content = parser.result()
            else:
                title, content = "", text[:MAX_TEXT]
            return {
                "page_title": title[:300],
                "content": content[:MAX_TEXT],
                "final_url": final_url[:1800],
                "read_error": None if content else "empty_page",
            }
    except Exception as exc:
        return {"content": "", "read_error": type(exc).__name__}


def normalize_result(row):
    title = str(row.get("title") or "").strip()
    url = str(row.get("href") or row.get("url") or "").strip()
    snippet = str(row.get("body") or row.get("snippet") or row.get("description") or "").strip()
    parsed = urlparse(url)
    if parsed.scheme not in ("http", "https") or not parsed.hostname:
        return None
    if not title and not snippet:
        return None
    return {
        "title": title[:300] or parsed.netloc,
        "url": url[:1800],
        "snippet": snippet[:1200],
        "publishedDate": row.get("date") or row.get("published") or None,
        "domain": parsed.hostname.lower().removeprefix("www."),
        "reliability": domain_trust(parsed.hostname),
        "content": "",
    }


def search_and_read(query, mode, region, period, maximum):
    pool = ThreadPoolExecutor(max_workers=1)
    if mode == "news":
        future = pool.submit(lambda: DDGS().news(
            query, region=region, safesearch="on", timelimit=period, max_results=maximum
        ))
    else:
        future = pool.submit(lambda: DDGS().text(
            query, region=region, safesearch="on", timelimit=period, max_results=maximum
        ))
    try:
        raw = future.result(timeout=8)
    except FutureTimeout:
        future.cancel()
        raise
    finally:
        pool.shutdown(wait=False, cancel_futures=True)

    results = []
    seen = set()
    for row in raw or []:
        item = normalize_result(row)
        if not item:
            continue
        key = item["url"].split("#", 1)[0].rstrip("/").lower()
        if key in seen:
            continue
        seen.add(key)
        results.append(item)
        if len(results) >= maximum:
            break

    with ThreadPoolExecutor(max_workers=3) as pool:
        futures = {pool.submit(read_page, item["url"]): item for item in results[:3]}
        completed, pending = wait(futures, timeout=6, return_when=FIRST_COMPLETED)
        # Read any additional pages that completed during a short second window.
        if pending:
            more_done, still_pending = wait(pending, timeout=2)
            completed.update(more_done)
            pending = still_pending
        for future in completed:
            item = futures[future]
            try:
                page = future.result()
                item["content"] = page.get("content", "")
                item["page_title"] = page.get("page_title", "")
                item["final_url"] = page.get("final_url") or item["url"]
                item["read_error"] = page.get("read_error")
            except Exception:
                item["read_error"] = "read_failed"
        for future in pending:
            futures[future]["read_error"] = "read_timeout"
            future.cancel()
    for item in results:
        item["content"] = item["content"][:MAX_TEXT]
    return results


class handler(BaseHTTPRequestHandler):
    def send_json(self, status, payload):
        body = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "public, max-age=20, stale-while-revalidate=40")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        started = time.monotonic()
        params = parse_qs(urlparse(self.path).query)
        query = (params.get("q") or [""])[0].strip()
        mode = (params.get("mode") or ["text"])[0].lower()
        region = (params.get("region") or ["wt-wt"])[0].lower()
        period = (params.get("timelimit") or [""])[0].lower()
        try:
            maximum = max(1, min(PAGE_COUNT, int((params.get("max") or ["4"])[0])))
        except ValueError:
            maximum = PAGE_COUNT
        regions = {"wt-wt", "az-az", "ru-ru", "us-en", "en-us", "tr-tr", "de-de", "fr-fr"}
        if len(query) < 2 or len(query) > 350 or mode not in ("text", "news") or region not in regions or (period and period not in ("d", "w", "m", "y")):
            self.send_json(400, {"ok": False, "error": "Проверь параметры поискового запроса."})
            return
        client_ip = (self.headers.get("x-forwarded-for") or self.client_address[0] or "unknown").split(",")[0].strip()
        now = time.monotonic()
        key = f"{client_ip}:{mode}:{region}:{period}:{maximum}:{query.casefold()}"
        with _LOCK:
            bucket = [stamp for stamp in _BUCKETS.get(client_ip, []) if now - stamp < WINDOW_SECONDS]
            if len(bucket) >= MAX_REQUESTS:
                _BUCKETS[client_ip] = bucket
                self.send_json(429, {"ok": False, "error": "Слишком частые запросы. Попробуй позже."})
                return
            bucket.append(now)
            _BUCKETS[client_ip] = bucket
            cached = _CACHE.get(key)
            if cached and now - cached[0] < CACHE_SECONDS:
                self.send_json(200, cached[1])
                return
        try:
            results = search_and_read(query, mode, region, period or None, maximum)
            payload = {
                "ok": True,
                "provider": "DuckDuckGo + public page excerpts",
                "query": query,
                "results": results,
                "took_ms": int((time.monotonic() - started) * 1000),
                "error": None,
            }
            with _LOCK:
                _CACHE[key] = (time.monotonic(), payload)
                if len(_CACHE) > 100:
                    _CACHE.pop(next(iter(_CACHE)))
            self.send_json(200, payload)
        except FutureTimeout:
            self.send_json(504, {"ok": False, "error": "Источники отвечали слишком долго."})
        except Exception:
            self.send_json(502, {"ok": False, "error": "Поиск или чтение источников временно недоступны."})
