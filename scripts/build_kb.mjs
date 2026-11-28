// Collects short public encyclopedia summaries and builds a local retrieval index.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

const ROOT = process.cwd();
const SEEDS = resolve(ROOT, "knowledge_base/seeds.json");
const OUT = resolve(ROOT, "knowledge_base/articles.json");
const CHECKPOINT = resolve(ROOT, "knowledge_base/checkpoint.json");
const INDEX = resolve(ROOT, "knowledge_base/index.json");
const USER_AGENT = "SpaceMAZ-AI-KnowledgeBuilder/1.0 (educational metadata and short summaries)";
const MAX_PAGES = Number(process.argv.find((x) => x.startsWith("--max-pages="))?.split("=")[1] || 120);
const DELAY_MS = Number(process.argv.find((x) => x.startsWith("--delay-ms="))?.split("=")[1] || 850);

async function loadJson(path, fallback) {
  try { return JSON.parse(await readFile(path, "utf8")); }
  catch (error) { if (error.code === "ENOENT") return fallback; throw error; }
}
async function saveJson(path, data) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, JSON.stringify(data, null, 2) + "\n", "utf8");
}
async function fetchJson(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(url, { signal: controller.signal, headers: { "User-Agent": USER_AGENT, "Accept": "application/json" } });
    if (!response.ok) throw new Error("HTTP " + response.status + " for " + url);
    return await response.json();
  } finally { clearTimeout(timer); }
}
function words(text) {
  return [...new Set((String(text).toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || []).slice(0, 24))];
}
async function main() {
  const seed = await loadJson(SEEDS, { languages: ["en", "ru"], departments: [] });
  const existing = await loadJson(OUT, []);
  const checkpoint = await loadJson(CHECKPOINT, { completed: [] });
  const completed = new Set(checkpoint.completed || []);
  const pages = new Map(existing.map((x) => [x.id, x]));
  const jobs = [];
  for (const group of seed.departments) for (const topic of group.topics) for (const lang of seed.languages) {
    const key = lang + "|" + topic;
    if (!completed.has(key)) jobs.push({ key, group, topic, lang });
  }
  let added = 0;
  for (const job of jobs) {
    if (added >= MAX_PAGES) break;
    try {
      const searchUrl = "https://" + job.lang + ".wikipedia.org/w/api.php?action=query&list=search&srsearch=" + encodeURIComponent(job.topic) + "&srlimit=1&format=json&utf8=1";
      const searchData = await fetchJson(searchUrl);
      const hit = searchData?.query?.search?.[0];
      if (!hit?.title || !hit?.pageid) {
        completed.add(job.key);
        continue;
      }
      const summaryUrl = "https://" + job.lang + ".wikipedia.org/api/rest_v1/page/summary/" + encodeURIComponent(hit.title.replace(/ /g, "_"));
      const page = await fetchJson(summaryUrl);
      const extract = String(page.extract || "").trim();
      const pageUrl = page.content_urls?.desktop?.page || ("https://" + job.lang + ".wikipedia.org/wiki/" + encodeURIComponent(hit.title.replace(/ /g, "_")));
      if (extract.length < 100) {
        completed.add(job.key);
        continue;
      }
      const id = "WIKI-" + job.lang + "-" + hit.pageid;
      pages.set(id, {
        id, title: page.title || hit.title, title_ru: job.lang === "ru" ? (page.title || hit.title) : null,
        author: ["Wikipedia contributors"], year: null, lang: job.lang,
        dept: job.group.dept, subdept: job.group.subdept, type: "encyclopedia",
        source: "wikipedia", source_id: String(hit.pageid), isbn: null,
        summary: extract.slice(0, 7000), key_ideas: words(extract).slice(0, 8),
        use_in_ai: "Справочный контекст для объяснения темы. Проверяй ключевые даты и спорные утверждения по дополнительным источникам.",
        modes: ["study", "news_business", "thoughts"], related: [],
        tags: words(job.topic + " " + extract).slice(0, 12),
        verified: false, source_url: pageUrl
      });
      completed.add(job.key);
      added++;
      if (added % 10 === 0) {
        await saveJson(OUT, [...pages.values()]);
        await saveJson(CHECKPOINT, { completed: [...completed], updatedAt: new Date().toISOString() });
        process.stdout.write("Saved " + pages.size + " entries; added this run " + added + "\n");
      }
    } catch (error) {
      process.stderr.write("Skipped " + job.lang + " / " + job.topic + ": " + error.message + "\n");
    }
    await sleep(DELAY_MS);
  }
  const entries = [...pages.values()];
  const index = entries.map((x) => ({ id: x.id, title: x.title, lang: x.lang, dept: x.dept, subdept: x.subdept, tags: x.tags, source_url: x.source_url }));
  await saveJson(OUT, entries);
  await saveJson(INDEX, index);
  await saveJson(CHECKPOINT, { completed: [...completed], updatedAt: new Date().toISOString() });
  process.stdout.write("Knowledge records: " + entries.length + "; added this run: " + added + "; remaining jobs: " + jobs.length + "\n");
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
