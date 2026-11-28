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

## 2. Локальный контракт контекста (без облачного endpoint)

Текущая версия не отправляет запросы к внешнему ИИ-серверу. Запрос, история и профиль собираются в браузере, а генерация выполняется локальной WebLLM-моделью на устройстве. JSON ниже описывает внутренний объект контекста для локального движка и не является развёрнутым HTTP endpoint.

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

## 3. Потоковые события интерфейса

В текущей реализации текстовый поток получает браузер непосредственно от WebLLM. Серверный endpoint /api/chat не развёрнут. События ниже описывают совместимый формат будущего локального Worker/agent pipeline; не считай их действующим серверным API.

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

## 4. Реальный поиск GET/POST /api/ddg

Текущая реализация находится в api/ddg.py и работает как Python Serverless Function Vercel. Она использует пакет ddgs и методы DDGS().text(...) и DDGS().news(...).

Параметры:
- q: поисковый запрос, 2–500 символов.
- mode: text или news.
- region: wt-wt, az-az, ru-ru, us-en, en-us, tr-tr, de-de, fr-fr.
- timelimit: d, w, m, y либо отсутствует.
- max: целое 1–10, значение по умолчанию 8.

Пример:
~~~text
/api/ddg?q=history%20of%20Azerbaijan&mode=text&region=az-az&max=5
~~~

Успешный ответ:
~~~json
{
  "ok": true,
  "provider": "duckduckgo",
  "query": "history of Azerbaijan",
  "results": [
    {
      "title": "Заголовок",
      "url": "https://example.org/article",
      "snippet": "Фрагмент результата",
      "publishedDate": null,
      "source": "example.org"
    }
  ],
  "took_ms": 860,
  "error": null
}
~~~

Защита и ограничения:
- Если браузер присылает Origin, сервер разрешает только origin с тем же hostname, что и текущий Vercel host.
- Ограничение — 8 поисков в минуту на один IP в памяти конкретного экземпляра функции.
- Кэш одинаковых запросов — 90 секунд на экземпляр.
- Таймаут ожидания результата — 10 секунд; максимум 10 карточек.
- Это best-effort ограничение: бессерверные экземпляры могут перезапускаться и масштабироваться, поэтому внутрипроцессный счётчик не является глобальной защитой от злоупотреблений.
- DuckDuckGo и ddgs могут ограничивать автоматические запросы и блокировать IP дата-центров. Нельзя обещать, что поиск всегда доступен.
- Ключи и секреты для поиска не требуются. Не добавляй секретные токены в браузер.

Документация: https://vercel.com/docs/functions/runtimes/python и https://pypi.org/project/ddgs/.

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

Для текущей локальной модели и поиска ключи ИИ-провайдеров не нужны.

| Переменная | Назначение | Обязательна | Поведение без неё |
|---|---|---:|---|
| DDGS_PROXY | Необязательный адрес разрешённого прокси; текущая функция не подключает его автоматически | Нет | Используется прямой поиск |
| DDG_REGION_DEFAULT | Регион поиска; сейчас регион передаётся клиентом в параметре region | Нет | Клиент выбирает регион по языку |
| GEMINI_API_KEY, GROQ_API_KEY, OPENROUTER_API_KEY | Не используются в локальной архитектуре | Нет | Ничего не меняется |
| TAVILY_API_KEY, BRAVE_API_KEY, SERPER_API_KEY | Возможные будущие резервные поисковые провайдеры | Нет | DDGS остаётся активным поисковым адаптером |

Модель загружается в браузерное хранилище из WebLLM/Hugging Face при первом запуске. Веса не упаковываются в Git и не загружаются на Vercel. После кэширования генерация выполняется локально. Для первого запуска нужен интернет; для свежего веб-поиска интернет необходим каждый раз.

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
