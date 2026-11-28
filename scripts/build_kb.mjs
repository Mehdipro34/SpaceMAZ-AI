// Collects short public encyclopedia summaries and builds a local retrieval index.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

const ROOT = process.cwd();
const SEEDS = resolve(ROOT, "knowledge_base/seeds.json");
const OUT = resolve(ROOT, "knowledge_base/articles.json");
const CHECKPOINT = resolve(ROOT, "knowledge_base/checkpoint.json");
const INDEX = resolve(ROOT, "knowledge_base/index.json");
const GRAPH = resolve(ROOT, "knowledge_base/graph.json");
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
  const existingFile = await loadJson(OUT, []);
  const coreData = await loadJson(resolve(ROOT, "knowledge_base/core.json"), { entries: [] });
  const existing = [...(coreData.entries || []), ...existingFile];
  const checkpoint = await loadJson(CHECKPOINT, { completed: [] });
  const completed = new Set(checkpoint.completed || []);
  const pages = new Map(existing.map((x) => [x.id, x]));
  const jobs = [];
  for (const group of seed.departments) for (const topic of group.topics) for (const lang of seed.languages) {
    const key = lang + "|" + topic;
    if (!completed.has(key)) jobs.push({ key, group, topic, lang });
  }
  let added = 0;
  let processed = 0;
  for (const job of jobs) {
    if (processed >= MAX_PAGES) break;
    processed++;
    try {
      const searchUrl = "https://" + job.lang + ".wikipedia.org/w/api.php?action=query&list=search&srsearch=" + encodeURIComponent(job.topic) + "&srlimit=1&format=json&utf8=1";
      const searchData = await fetchJson(searchUrl);
      const hit = searchData?.query?.search?.[0];
      if (!hit?.title || !hit?.pageid) {
        completed.add(job.key);
        await sleep(DELAY_MS);
        if (processed % 10 === 0) {
          await saveJson(OUT, [...pages.values()]);
          await saveJson(CHECKPOINT, { completed: [...completed], updatedAt: new Date().toISOString() });
        }
        continue;
      }
      const summaryUrl = "https://" + job.lang + ".wikipedia.org/api/rest_v1/page/summary/" + encodeURIComponent(hit.title.replace(/ /g, "_"));
      const page = await fetchJson(summaryUrl);
      const extract = String(page.extract || "").trim();
      const pageUrl = page.content_urls?.desktop?.page || ("https://" + job.lang + ".wikipedia.org/wiki/" + encodeURIComponent(hit.title.replace(/ /g, "_")));
      if (extract.length < 100) {
        completed.add(job.key);
        await sleep(DELAY_MS);
        if (processed % 10 === 0) {
          await saveJson(OUT, [...pages.values()]);
          await saveJson(CHECKPOINT, { completed: [...completed], updatedAt: new Date().toISOString() });
        }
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
    } catch (error) {
      process.stderr.write("Skipped " + job.lang + " / " + job.topic + ": " + error.message + "\n");
    }
    if (processed % 10 === 0) {
      await saveJson(OUT, [...pages.values()]);
      await saveJson(CHECKPOINT, { completed: [...completed], updatedAt: new Date().toISOString() });
      process.stdout.write("Saved " + pages.size + " entries; added this run " + added + "\n");
    }
    await sleep(DELAY_MS);
  }
  const entries = [...pages.values()];
  const byShard = new Map();
  for (const item of entries) {
    const key = (item.dept || "other") + "/" + (item.lang || "und");
    if (!byShard.has(key)) byShard.set(key, []);
    byShard.get(key).push(item);
  }
  const index = [];
  const graph = [];
  for (const [group, items] of byShard) {
    const [dept, lang] = group.split("/");
    let part = 0;
    let batch = [];
    for (const item of items) {
      const candidate = [...batch, item];
      const bytes = Buffer.byteLength(JSON.stringify(candidate), "utf8");
      if (bytes > 250 * 1024 && batch.length) {
        const shard = "shards/" + dept + "/" + lang + "-" + String(part++).padStart(3, "0") + ".json";
        await saveJson(resolve(ROOT, "knowledge_base", shard), batch);
        batch.forEach((entry) => index.push({ id: entry.id, title: entry.title, lang: entry.lang, dept: entry.dept, subdept: entry.subdept, tags: entry.tags, source_url: entry.source_url, shard }));
        batch = [item];
      } else batch = candidate;
    }
    if (batch.length) {
      const shard = "shards/" + dept + "/" + lang + "-" + String(part).padStart(3, "0") + ".json";
      await saveJson(resolve(ROOT, "knowledge_base", shard), batch);
      batch.forEach((entry) => index.push({ id: entry.id, title: entry.title, lang: entry.lang, dept: entry.dept, subdept: entry.subdept, tags: entry.tags, source_url: entry.source_url, shard }));
    }
    const ids = items.map((x) => x.id);
    for (let i = 0; i < Math.min(ids.length, 400); i++) {
      for (const target of ids.slice(i + 1, i + 3)) graph.push({ from: ids[i], to: target, relation: "same_topic_area", note: "Навигационная связь внутри тематического раздела; не означает прямую причинную или историческую связь." });
    }
  }
  await saveJson(OUT, entries);
  await saveJson(resolve(ROOT, "knowledge_base/core.json"), { version: 1, license_note: "Краткие справочные записи. Проверяй первоисточники и не воспринимай пересказы как исчерпывающую энциклопедию.", entries: entries.filter((x) => x.source === "curated") });
  await saveJson(INDEX, index);
  await saveJson(GRAPH, graph);
  await saveJson(CHECKPOINT, { completed: [...completed], updatedAt: new Date().toISOString() });
  process.stdout.write("Knowledge records: " + entries.length + "; shards: " + new Set(index.map((x) => x.shard)).size + "; added this run: " + added + "; remaining jobs: " + jobs.length + "\\n");
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
