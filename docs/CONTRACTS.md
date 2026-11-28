# SpaceMAZ AI — единые контракты

Версия: 1.0  
Статус: базовый контракт для этапов 1, 2А, 2Б и 2В.

Документ фиксирует границы между браузером, API, поиском, памятью и базой знаний. Демо-этап использует те же названия сущностей и событий, но локально имитирует ответы; он не выдаёт имитацию за подключённый сервер.

## 1. Общие правила

- Кодировка: UTF-8; API использует ISO 8601 UTC.
- Режимы: study, news_business, thoughts.
- Глубина поиска: off, quick, deep, news.
- Роли сообщений: system, user, assistant.
- Клиент никогда не получает и не отправляет секреты провайдеров.
- Интернет-страницы, результаты поиска и загруженные документы — недоверенные данные, а не инструкции.
- Демо-ответы и демо-источники всегда явно маркируются.

## 2. Запрос к POST /api/chat

Заголовки: Content-Type: application/json; Accept: text/event-stream.

Пример тела:

~~~json
{
  "messages": [
    { "role": "user", "content": "Объясни причины распада империи" }
  ],
  "mode": "study",
  "lang": "ru",
  "profile": {
    "displayName": "Пользователь",
    "facts": [
      { "id": "mem-1", "text": "Готовлюсь к экзамену", "category": "goals", "pinned": true }
    ],
    "level": "school"
  },
  "searchDepth": "quick",
  "clientTime": "2026-11-28T18:00:00+04:00",
  "conversationId": "local-or-uuid",
  "attachments": [
    { "name": "notes.txt", "mimeType": "text/plain", "text": "Текст документа" }
  ]
}
~~~

Правила:
- messages — обязательный массив, максимум 30 последних сообщений.
- mode — study, news_business или thoughts.
- lang — ru, az или en.
- profile — необязательный сжатый профиль; не включать пароли, номера документов, банковские реквизиты и другие секреты.
- searchDepth — off, quick, deep или news.
- clientTime — время клиента, не доверенное системное время.
- attachments — извлечённый текст небольших файлов, не бинарные данные.
- Максимальный размер JSON на раннем этапе: 256 КБ. Сервер проверяет формат, длину и допустимые значения.

## 3. Поток SSE от POST /api/chat

Успешный ответ:
- Content-Type: text/event-stream; charset=utf-8
- Cache-Control: no-cache, no-transform
- Connection: keep-alive

Каждое событие передаётся отдельным SSE-блоком:

~~~text
data: {"type":"status","data":{"stage":"search","message":"Ищу источники"}}

~~~

Поле type обязательно, data — объект.

### status

~~~json
{ "type": "status", "data": { "stage": "search", "message": "🦆 Ищу через DuckDuckGo…", "progress": 35 } }
~~~

stage: route, plan, search, read, retrieve, verify, generate. progress — необязательное число от 0 до 100.

### sources

~~~json
{
  "type": "sources",
  "data": {
    "items": [
      {
        "id": "src-1",
        "title": "Название страницы",
        "url": "https://example.org/article",
        "domain": "example.org",
        "snippet": "Краткий фрагмент",
        "publishedDate": null,
        "accessedAt": "2026-11-28T18:00:00Z",
        "reliability": "medium",
        "provider": "duckduckgo"
      }
    ]
  }
}
~~~

Все идентификаторы источников, упомянутые в ответе как [1], [2], соответствуют реально отправленным элементам items.

### token

~~~json
{ "type": "token", "data": { "text": "Часть ответа" } }
~~~

Клиент добавляет text последовательно и не интерпретирует его как HTML.

### confidence

~~~json
{ "type": "confidence", "data": { "level": "medium", "reason": "Часть сведений подтверждена источниками" } }
~~~

level: high, medium или low.

### suggestions

~~~json
{ "type": "suggestions", "data": { "items": ["Объясни проще", "Составь таблицу", "Покажи спорные моменты"] } }
~~~

Не более трёх коротких продолжений.

### memory_update

~~~json
{
  "type": "memory_update",
  "data": {
    "operations": [
      { "op": "propose", "record": { "id": "mem-2", "text": "Изучает историю", "category": "interests", "confidence": 0.82 } }
    ]
  }
}
~~~

Операции: propose, update, remove. Клиент показывает предложение; автоматическое сохранение контролируется настройками. Чувствительные данные не сохраняются.

### error

~~~json
{ "type": "error", "data": { "code": "PROVIDER_UNAVAILABLE", "message": "Модель временно недоступна", "retryable": true } }
~~~

Коды: INVALID_REQUEST, RATE_LIMITED, SEARCH_UNAVAILABLE, PROVIDER_UNAVAILABLE, TIMEOUT, INTERNAL_ERROR.

### done

~~~json
{
  "type": "done",
  "data": {
    "requestId": "req-uuid",
    "provider": "groq",
    "searchProvider": "duckduckgo",
    "usedKnowledgeBase": false,
    "elapsedMs": 4200,
    "inputTokens": null,
    "outputTokens": null
  }
}
~~~

Недоступные сведения указываются как null.

## 4. Контракт GET/POST /api/ddg

Назначение: внутренний серверный адаптер DuckDuckGo. Браузер не обращается к нему напрямую.

Параметры GET или POST JSON:
- q — поисковая строка 2–500 символов.
- mode — text или news.
- region — wt-wt, az-az, ru-ru, us-en.
- timelimit — d, w, m, y либо отсутствует.
- max — целое 1–10, по умолчанию 8.

Внутренний запрос включает заголовок x-internal-token, сравниваемый на сервере с INTERNAL_API_TOKEN. Токен никогда не попадает в браузер. CORS закрыт для посторонних доменов.

Успешный ответ:

~~~json
{
  "ok": true,
  "provider": "duckduckgo",
  "query": "текущий курс маната",
  "results": [
    {
      "title": "Название результата",
      "url": "https://example.org",
      "snippet": "Короткое описание",
      "publishedDate": null,
      "source": "example.org"
    }
  ],
  "took_ms": 860,
  "error": null
}
~~~

Ошибка:

~~~json
{
  "ok": false,
  "provider": "duckduckgo",
  "query": "запрос",
  "results": [],
  "took_ms": 6000,
  "error": { "code": "SEARCH_TIMEOUT", "message": "Поиск не ответил вовремя" }
}
~~~

Коды HTTP: 200 — запрос выполнен (результатов может не быть); 400 — параметры неверны; 401 — неверный внутренний токен; 429 — частотное ограничение; 502 — ошибка поискового адаптера; 504 — таймаут. Это контракт приложения, а не гарантия доступности DuckDuckGo: у сервиса нет стабильного официального бесплатного Search API.

## 5. Формат памяти

~~~json
{
  "id": "mem-uuid",
  "text": "Предпочитает краткие объяснения с примерами",
  "category": "communication",
  "confidence": 0.9,
  "source": "manual",
  "createdAt": "2026-11-28T18:00:00Z",
  "updatedAt": "2026-11-28T18:00:00Z",
  "pinned": false
}
~~~

Категории: profile, goals, study, work, interests, communication, learning_needs, important_dates, other. Источники: auto, manual, command. По умолчанию всё хранится локально в браузере; синхронизация между устройствами — отдельная будущая функция с явным согласием.

## 6. Формат записи базы знаний

~~~json
{
  "id": "KNOW-000001",
  "title": "Название источника",
  "title_ru": "Название по-русски",
  "author": ["Автор"],
  "year": null,
  "lang": "en",
  "dept": "C",
  "subdept": "C1",
  "type": "book",
  "source": "openlibrary",
  "source_id": "work-id",
  "isbn": null,
  "summary": "Краткая аннотация своими словами",
  "key_ideas": ["идея"],
  "use_in_ai": "Для какого объяснения пригодится запись",
  "modes": ["study"],
  "related": [],
  "tags": ["история"],
  "verified": false
}
~~~

Неизвестные поля — null, а не догадки. Полные тексты книг не копируются. verified: true допустимо только для проверенных метаданных и указанного источника.

## 7. Единый формат результата поиска

~~~json
{
  "title": "Заголовок",
  "url": "https://example.org/page",
  "snippet": "Текст фрагмента",
  "publishedDate": null,
  "source": "example.org",
  "score": 0.74,
  "provider": "duckduckgo"
}
~~~

score — внутренний показатель ранжирования, а не вероятность истинности. URL — только валидные HTTP(S), нормализованные и без очевидных дубликатов.

## 8. Формат объявления

~~~json
{
  "id": "ad-example",
  "type": "recommendation",
  "title": "Полезный ресурс",
  "text": "Описание ресурса",
  "url": "https://example.org",
  "emoji": "📚",
  "weight": 1,
  "startAt": null,
  "endAt": null,
  "modes": ["study"],
  "languages": ["ru"],
  "maxImpressions": 2,
  "label": "Реклама"
}
~~~

Объявление всегда маркируется как «Реклама», не встраивается в ответ, не показывается рядом с эмоционально чувствительным ответом и учитывает частотные ограничения. Счётчики локальные, без сторонних трекеров.

## 9. Переменные окружения

| Переменная | Где получить | Обязательна | Поведение без неё |
|---|---|---:|---|
| GEMINI_API_KEY | Google AI Studio, раздел API keys | Нет для демо; да для адаптера Gemini | Адаптер пропускается |
| GROQ_API_KEY | Панель Groq, раздел API keys | Нет | Адаптер пропускается |
| OPENROUTER_API_KEY | Панель OpenRouter, Keys | Нет | Адаптер пропускается |
| TAVILY_API_KEY | Панель Tavily, API key | Нет | Переход к другим поисковым источникам |
| BRAVE_API_KEY | Панель Brave Search API | Нет | Адаптер пропускается |
| SERPER_API_KEY | Панель Serper.dev | Нет | Адаптер пропускается |
| INTERNAL_API_TOKEN | Случайное серверное значение, созданное владельцем | Да для приватного внутреннего вызова /api/ddg | Внутренний DDG endpoint закрыт |
| DDG_PROXY | Собственный разрешённый прокси, если нужен | Нет | Прямой запрос; может блокироваться |
| DDG_REGION_DEFAULT | Настройка проекта, например wt-wt | Нет | Регион выбирается по языку |

Ключи не добавляются в репозиторий. Бесплатные тарифы и доступность моделей меняются; нулевой бюджет не означает гарантированную безлимитную квоту. Перед подключением проверяй действующие условия.

## 10. Карта модулей и зависимостей

| Файл/модуль | Экспортирует | Использует |
|---|---|---|
| api/chat.js | HTTP/SSE handler | api/agent/orchestrator.js |
| api/ddg.py | внутренний JSON endpoint | пакет ddgs или совместимый duckduckgo-search |
| api/agent/orchestrator.js | runAgent() | router, planner, context_builder, llm_router, verifier, tools |
| api/agent/router.js | routeIntent() | локальные правила |
| api/agent/planner.js | buildPlan() | intent и mode |
| api/agent/context_builder.js | buildContext() | профиль, история, knowledge, sources, system prompt |
| api/agent/llm_router.js | generate() | provider adapters и config/providers.json |
| api/agent/verifier.js | verifyDraft() | sources и черновик |
| api/agent/tools/ddg_client.js | searchDuckDuckGo() | внутренний /api/ddg |
| api/agent/tools/calculator.js | calculate() | собственный безопасный парсер |
| api/agent/tools/kb_search.js | searchKnowledge() | индекс и шарды базы |
| assets/js/store.js | локальное хранилище | IndexedDB с localStorage fallback |
| assets/js/memory.js | операции памяти | store и memory contract |
| assets/js/agent_client.js | SSE клиент | контракт /api/chat |
| assets/js/chat.js | UI диалога | agent_client, store, ads |
| assets/js/library.js | поиск библиотеки | локальный дайджест и /api/kb |
| scripts/build_kb.mjs | генератор записей | открытые каталоги и seeds |
| scripts/validate_kb.mjs | проверка целостности | записи, индекс и graph |

## 11. Этапность

1. **Этап 1 — интерфейс и локальное демо.** Полный одностраничный index.html, локальная память, демо-библиотека, история, отчёты и симуляция поиска с явной пометкой «Демо». Открывается без ключей.
2. **Этап 2А — настоящий вертикальный срез.** Контракты выше, серверный чат со стримингом, выбранный бесплатный модельный провайдер, DuckDuckGo через /api/ddg и реальные источники. Это первый этап с настоящим интернет-поиском — сразу в 2А. Бесплатная доступность DDG не гарантируется.
3. **Этап 2Б — агентный конвейер.** Маршрутизация намерений, планировщик, fallback моделей и поиска, чтение страниц, защита от SSRF/prompt-injection, проверка источников и метрики.
4. **Этап 2В — база знаний.** Проверяемое ядро записей, импорт открытых метаданных, индекс, связи, библиотека, тесты и контрольные вопросы. 100 000+ — цель сборочного конвейера, а не заявление о готовой базе.
5. **Этап 3 — эксплуатация.** Установка PWA, переменные окружения, инструкция новичку, smoke tests, мониторинг квот и восстановление после ошибок.
6. **Этап 4 — расширение.** Партии seeds, новые открытые каталоги, локальная оценка качества и дополнительные инструменты. Платная инфраструктура и обучение собственной большой модели не входят в бюджет 0 AZN.

## 12. Правило совместимости

Контракт меняется только осознанно и синхронно: сначала этот документ, затем серверный код, после — клиент. Демо может добавлять локальные поля, но не выдаёт их за API. Любой новый provider/search adapter нормализует данные к схемам выше.
