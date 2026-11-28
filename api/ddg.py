# SpaceMAZ AI web search endpoint. Vercel Python function, public and rate-limited.
import json
import time
import threading
from urllib.parse import urlparse, parse_qs
from http.server import BaseHTTPRequestHandler
from concurrent.futures import ThreadPoolExecutor, TimeoutError as FutureTimeout
from pathlib import Path

try:
    from ddgs import DDGS
except ImportError:
    from duckduckgo_search import DDGS

_LOCK = threading.Lock()
_BUCKETS = {}
_CACHE = {}
_LIMIT_WINDOW = 60
_LIMIT_REQUESTS = 8
_TIMEOUT_SECONDS = 10
_CACHE_SECONDS = 90
_TRUSTED_HIGH = {'who.int', 'un.org', 'reuters.com', 'apnews.com', 'bbc.com', 'nature.com', 'science.org', 'britannica.com', 'gov.az', 'president.az', 'e-qanun.az', 'stat.gov.az'}
_TRUSTED_MEDIUM = {'wikipedia.org', 'ourworldindata.org', 'worldbank.org', 'imf.org', 'oecd.org', 'ec.europa.eu'}
_BLOCKED = {'grokipedia.com'}
try:
    _domains = json.loads(Path('config/trusted_domains.json').read_text('utf-8'))
    _TRUSTED_HIGH.update(_domains.get('high', []))
    _TRUSTED_MEDIUM.update(_domains.get('medium', []))
except Exception:
    pass
try:
    _BLOCKED.update(json.loads(Path('config/blocked_domains.json').read_text('utf-8')))
except Exception:
    pass

def _domain_trust(host):
    host = host.lower().removeprefix('www.')
    if any(host == d or host.endswith('.' + d) for d in _BLOCKED):
        return 'blocked', 0
    if host.endswith(('.gov', '.gov.uk', '.edu', '.edu.au', '.int', '.ac.uk')):
        return 'high', 3
    if any(host == d or host.endswith('.' + d) for d in _TRUSTED_HIGH):
        return 'high', 3
    if any(host == d or host.endswith('.' + d) for d in _TRUSTED_MEDIUM):
        return 'medium', 2
    return 'not_assessed', 1

def _json_bytes(payload):
    return json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")

def _normalize(row):
    title = str(row.get("title") or "").strip()
    url = str(row.get("href") or row.get("url") or "").strip()
    snippet = str(row.get("body") or row.get("snippet") or row.get("description") or "").strip()
    parsed = urlparse(url)
    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        return None
    if not title and not snippet:
        return None
    reliability, rank = _domain_trust(parsed.hostname or parsed.netloc)
    if reliability == "blocked":
        return None
    return {
        "title": title[:300] or parsed.netloc,
        "url": url[:1800],
        "snippet": snippet[:1200],
        "publishedDate": row.get("date") or row.get("published") or None,
        "source": str(row.get("source") or parsed.netloc)[:180],
        "domain": (parsed.hostname or parsed.netloc).lower().removeprefix("www."),
        "reliability": reliability,
        "_rank": rank,
    }

def _search(query, mode, region, timelimit, maximum):
    pool = ThreadPoolExecutor(max_workers=1)
    if mode == "news":
        future = pool.submit(lambda: DDGS().news(
            query, region=region, safesearch="on",
            timelimit=timelimit, max_results=maximum
        ))
    else:
        future = pool.submit(lambda: DDGS().text(
            query, region=region, safesearch="on",
            timelimit=timelimit, max_results=maximum
        ))
    try:
        raw = future.result(timeout=_TIMEOUT_SECONDS)
    except FutureTimeout:
        future.cancel()
        raise TimeoutError("Поисковый сервис не ответил вовремя")
    finally:
        pool.shutdown(wait=False, cancel_futures=True)
    results = []
    seen = set()
    for item in raw or []:
        normalized = _normalize(item)
        if not normalized:
            continue
        key = normalized["url"].split("#", 1)[0].rstrip("/").lower()
        if key in seen:
            continue
        seen.add(key)
        results.append(normalized)
        if len(results) >= maximum:
            break
    results.sort(key=lambda item: item.get('_rank', 1), reverse=True)
    for item in results:
        item.pop('_rank', None)
    return results

class handler(BaseHTTPRequestHandler):
    def _send(self, status, payload, origin=None):
        body = _json_bytes(payload)
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "public, max-age=30, stale-while-revalidate=60")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Length", str(len(body)))
        if origin:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Allow", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def _handle(self):
        started = time.monotonic()
        parsed = urlparse(self.path)
        params = parse_qs(parsed.query)
        if self.command == "POST":
            if int(self.headers.get("Content-Length", "0") or "0") > 4096:
                return 413, {"ok": False, "provider": "duckduckgo", "query": "", "results": [], "took_ms": 0, "error": {"code": "BODY_TOO_LARGE", "message": "Слишком большой запрос"}}, None
            raw = self.rfile.read(int(self.headers.get("Content-Length", "0") or "0"))
            try:
                data = json.loads(raw.decode("utf-8") or "{}")
                params = {k: [str(v)] for k, v in data.items()}
            except Exception:
                return 400, {"ok": False, "provider": "duckduckgo", "query": "", "results": [], "took_ms": 0, "error": {"code": "INVALID_JSON", "message": "Некорректный JSON"}}, None

        def one(key, default=""):
            values = params.get(key)
            return str(values[0]) if values else default

        query = one("q").strip()
        mode = one("mode", "text").lower()
        region = one("region", "wt-wt").lower()
        timelimit = one("timelimit", "") or None
        try:
            maximum = max(1, min(10, int(one("max", "8"))))
        except ValueError:
            maximum = 8
        allowed_regions = {"wt-wt", "az-az", "ru-ru", "us-en", "en-us", "tr-tr", "de-de", "fr-fr"}
        if len(query) < 2 or len(query) > 500 or mode not in ("text", "news") or region not in allowed_regions or (timelimit and timelimit not in ("d", "w", "m", "y")):
            return 400, {"ok": False, "provider": "duckduckgo", "query": query[:500], "results": [], "took_ms": 0, "error": {"code": "INVALID_REQUEST", "message": "Проверь поисковый запрос и параметры"}}, None

        host = self.headers.get("Host", "").split(":", 1)[0].lower()
        origin = self.headers.get("Origin")
        if origin:
            origin_host = urlparse(origin).hostname
            if not origin_host or origin_host.lower() != host:
                return 403, {"ok": False, "provider": "duckduckgo", "query": query, "results": [], "took_ms": 0, "error": {"code": "ORIGIN_DENIED", "message": "Запрос с этого сайта не разрешён"}}, None

        client_ip = (self.headers.get("x-forwarded-for") or self.client_address[0] or "unknown").split(",")[0].strip()
        now = time.monotonic()
        key = client_ip + ":" + mode + ":" + region + ":" + (timelimit or "all") + ":" + str(maximum) + ":" + query.casefold()
        with _LOCK:
            bucket = _BUCKETS.get(client_ip, [])
            bucket = [stamp for stamp in bucket if now - stamp < _LIMIT_WINDOW]
            if len(bucket) >= _LIMIT_REQUESTS:
                _BUCKETS[client_ip] = bucket
                return 429, {"ok": False, "provider": "duckduckgo", "query": query, "results": [], "took_ms": 0, "error": {"code": "RATE_LIMITED", "message": "Слишком частые запросы. Попробуй через минуту."}}, origin
            bucket.append(now)
            _BUCKETS[client_ip] = bucket
            cached = _CACHE.get(key)
            if cached and now - cached[0] < _CACHE_SECONDS:
                return 200, cached[1], origin

        try:
            results = _search(query, mode, region, timelimit, maximum)
            payload = {"ok": True, "provider": "duckduckgo", "query": query, "results": results, "took_ms": int((time.monotonic() - started) * 1000), "error": None}
            with _LOCK:
                _CACHE[key] = (time.monotonic(), payload)
                if len(_CACHE) > 300:
                    _CACHE.pop(next(iter(_CACHE)))
            return 200, payload, origin
        except TimeoutError as exc:
            return 504, {"ok": False, "provider": "duckduckgo", "query": query, "results": [], "took_ms": int((time.monotonic() - started) * 1000), "error": {"code": "SEARCH_TIMEOUT", "message": str(exc)}}, origin
        except Exception as exc:
            message = str(exc).lower()
            code = "SEARCH_BLOCKED" if ("ratelimit" in message or "202" in message or "403" in message) else "SEARCH_UNAVAILABLE"
            return 502, {"ok": False, "provider": "duckduckgo", "query": query, "results": [], "took_ms": int((time.monotonic() - started) * 1000), "error": {"code": code, "message": "Поиск временно недоступен. Повтори запрос позже."}}, origin

    def do_GET(self):
        status, payload, origin = self._handle()
        self._send(status, payload, origin)

    def do_POST(self):
        status, payload, origin = self._handle()
        self._send(status, payload, origin)

