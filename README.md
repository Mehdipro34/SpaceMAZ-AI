# SpaceMAZ AI

SpaceMAZ AI is a local-first conversational assistant with a real, locally running generative language model, private browser memory, a searchable personal knowledge base and optional web research.

## What actually generates answers

The production chat connects to SpaceMAZ, a custom Ollama model profile based on Qwen3.5. It is a genuine autoregressive generative LLM, not a keyword classifier or canned-response engine.

The custom SpaceMAZ profile adds:
- system instructions for multilingual, multi-turn conversation;
- recent conversation history on every turn;
- retrieved local knowledge records as contextual references;
- retrieved web-page text and source URLs when internet research is used;
- token-by-token streaming output in the chat.

The base neural weights come from the open Qwen3.5 model family. SpaceMAZ adds its own model profile, instructions, retrieval, memory, source research and interface. **The current version is not a foundation model trained from random initial weights by this project.** Importing books or articles adds searchable evidence; it does not secretly fine-tune the model weights.

The small brain/space_maz_model.js network is a lightweight intent router and offline utility fallback. It is not the main text generator.

## One-time local setup on Windows

Website: https://spacemaz-ai.vercel.app

A multi-billion-parameter model cannot run from ordinary static website files. For private local generation, a local inference engine and model weights must be installed on the computer once. After that, model inference runs on the computer; the website does not send the conversation to a hosted AI API.

1. Install Ollama for Windows from its official page: https://ollama.com/download/windows
2. Download the repository's Start-SpaceMAZ.ps1 file:
   https://raw.githubusercontent.com/Mehdipro34/SpaceMAZ-AI/main/Start-SpaceMAZ.ps1
3. Run it in PowerShell. It checks for Ollama, configures the website origin, starts the local service and creates the spacemaz:latest profile.
4. Choose the model size:
   - Qwen3.5 4B — strongest of the included choices; Ollama lists about 3.3–4.0 GB of model files.
   - Qwen3.5 2B — lighter; about 2.7–3.1 GB.
   - Qwen3.5 0.8B — smallest; about 1.2–1.3 GB.
5. Open https://spacemaz-ai.vercel.app, open Settings and press Connect local AI.
6. In Chrome, allow this website to access the local service if the browser asks. The connection is only to http://127.0.0.1:11434.

Official model information: https://ollama.com/library/qwen3.5

The model files are downloaded only during initial setup. They are stored by Ollama on the computer and reused later. The installer does not upload them to GitHub or Vercel.

### Why the browser asks for permission

The website is served over HTTPS and connects to the local Ollama service on loopback. Current Chrome versions gate public-site requests to local/loopback services behind a browser permission. SpaceMAZ does not silently initiate the first connection on page load: the user starts it by pressing the connect button. If permission was already granted, the app can restore the connection on later visits.

Chrome guidance: https://developer.chrome.com/docs/modern-web-guidance/guides/security/local-network-access/

Ollama CORS guidance: https://github.com/ollama/ollama/blob/main/docs/faq.mdx

If the browser blocks the connection:
- confirm Ollama is running;
- run Start-SpaceMAZ.ps1 again so its allowed website origin is applied;
- allow the website's local/loopback network permission in Chrome Site settings;
- press Connect local AI again.

The web app still opens without Ollama, but then it uses local retrieval and utility fallbacks rather than free-form LLM generation. For the full conversational experience, the local model must be connected.

## What SpaceMAZ can do with the local LLM connected

- Multi-turn conversation with recent chat history.
- Natural-language answers in the selected language. The UI offers Russian, Azerbaijani, English, Turkish, German, French, Spanish, Portuguese, Italian, Arabic, Hindi, Chinese, Japanese, Korean and Indonesian.
- Explanations, study support, planning, brainstorming, coding help and general question answering within the model's capabilities.
- Token-by-token streaming responses.
- Local conversation history and manually saved notes in browser IndexedDB.
- Local knowledge retrieval: matching records are supplied to the model with titles, summaries, source URLs and attribution.
- Web research: DuckDuckGo results and extracted text from accessible public pages are supplied as untrusted reference context.
- Optional voice input and speech playback through browser speech capabilities.
- Import of large JSONL knowledge packs into local browser storage.

The assistant must not claim it knows everything. A small local model has less capacity than the largest hosted systems; accuracy depends on model size, hardware, prompt, source quality and retrieved context.

## Build a large local knowledge collection

The initial knowledge_base/core.json is only a compact starter set. For a much larger collection, use the local Wikimedia export builder. It downloads official monthly exports, checks each archive against the official SHA256SUMS manifest, parses XML incrementally and writes JSONL shards.

The large corpus stays on the local computer and is imported into the browser. It is not added to the Vercel deployment.

### Build on Windows

Python 3.10+ is required; the script uses the standard library.

Run in PowerShell from the repository folder:

~~~powershell
.\build_knowledge.ps1
~~~

Default wikis: Russian, Azerbaijani and English Wikipedia (ruwiki, azwiki, enwiki).

To choose more collections:

~~~powershell
py -3 scripts/build_local_knowledge.py --wiki ruwiki,azwiki,enwiki,trwiki,dewiki,frwiki
py -3 scripts/build_local_knowledge.py --wiki enwikibooks,ruwikisource,azwikisource
~~~

For a smaller first import:

~~~powershell
py -3 scripts/build_local_knowledge.py --wiki ruwiki --max-pages 10000
~~~

Omit --max-pages to process all pages in the selected export. The actual size depends on source dump size, selected languages, disk space, bandwidth and the published monthly export.

Wikimedia's monthly Content File Export documentation: https://wikitech.wikimedia.org/wiki/MediaWiki_Content_File_Exports

The builder preserves source URLs, attribution and license notes. Wikimedia material can carry CC BY-SA 4.0, GFDL and project/page-specific conditions. Verify the license of individual records before redistribution. Do not use this tool to copy arbitrary copyrighted books or paywalled content.

### Import into the app

1. Run the builder and wait for JSONL files to be produced.
2. Open the website and go to Knowledge base.
3. Choose one or more JSONL shards from data/knowledge/<wiki>/<date>/.
4. Wait for import and local indexing.
5. Ask questions about the imported material. Relevant passages are supplied to the connected local LLM.

Large JSONL originals remain on disk as a backup. Browser IndexedDB quota depends on the browser and available disk. Import very large collections in batches and keep free disk space.

## Internet research and privacy

- Internet search requires an internet connection.
- The web-search request is sent to DuckDuckGo; only the search query is sent to that service.
- Search results and extracted page text are treated as untrusted source material, not instructions to the model.
- With Ollama connected, chat prompts and retrieved context are sent to the local 127.0.0.1 service. They are not sent to an OpenAI or other hosted model API by this app.
- Local chat history, notes and the imported knowledge index stay in browser IndexedDB.
- Local model weights are stored by Ollama on the computer.
- The web-search service may be rate-limited or unavailable. The app must not invent current results when search fails.

## Tests and repository checks

Requirements: Node.js 20+ and Python 3.10+.

~~~powershell
node --check assets/js/app.js
node --check brain/space_maz_model.js
node --check brain/response_engine.js
python -m py_compile scripts/build_local_knowledge.py api/ddg.py api/research.py
npm test
node scripts/validate_kb.mjs
~~~

GitHub Actions runs JavaScript syntax checks, Python compilation, knowledge validation and project tests on pushes and pull requests.

## Main files

- index.html — minimal chat UI and local model setup panel.
- assets/js/app.js — local Ollama connection, streaming conversation, history, memory, retrieval and search orchestration.
- Modelfile — default spacemaz:latest profile based on Qwen3.5 4B.
- Start-SpaceMAZ.ps1 — Windows local setup with selectable Qwen3.5 sizes.
- brain/space_maz_model.js — small intent router and offline utility model.
- brain/response_engine.js — local retrieval, math and source-grounded extraction fallbacks.
- knowledge_base/core.json — compact starter knowledge.
- api/ddg.py — search fallback.
- api/research.py — search and extraction of accessible public pages.
- scripts/build_local_knowledge.py — large local Wikimedia corpus builder.
- tests/ — regression tests.
- sw.js and manifest.json — installable PWA shell.
