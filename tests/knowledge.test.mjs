import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);

async function readJson(relativePath) {
  return JSON.parse(await readFile(new URL(relativePath, root), "utf8"));
}

test("initial knowledge core has unique, source-backed records", async () => {
  const data = await readJson("knowledge_base/core.json");
  assert.ok(Array.isArray(data.entries));
  assert.ok(data.entries.length >= 20);
  const ids = new Set();
  for (const entry of data.entries) {
    assert.ok(entry.id);
    assert.ok(entry.title);
    assert.ok(entry.lang);
    assert.ok(entry.dept);
    assert.ok(entry.subdept);
    assert.ok(entry.summary);
    assert.match(entry.source_url, /^https:\/\//);
    assert.equal(ids.has(entry.id), false, "duplicate knowledge id: " + entry.id);
    ids.add(entry.id);
    assert.equal(typeof entry.verified, "boolean");
  }
});

test("knowledge index points to existing records and shard paths", async () => {
  const index = await readJson("knowledge_base/index.json");
  const shard = await readJson("knowledge_base/shards/core/ru-000.json");
  assert.ok(Array.isArray(index) && index.length > 0);
  assert.ok(Array.isArray(shard) && shard.length > 0);
  const ids = new Set(shard.map((entry) => entry.id));
  for (const item of index) {
    assert.ok(item.id);
    assert.ok(item.title);
    assert.ok(item.shard);
    assert.ok(ids.has(item.id), "missing indexed entry: " + item.id);
  }
});

test("multilingual seed set has at least 15 target languages", async () => {
  const seeds = await readJson("knowledge_base/seeds.json");
  assert.ok(Array.isArray(seeds.languages));
  assert.ok(seeds.languages.length >= 15);
  assert.ok(seeds.departments.length >= 5);
  for (const department of seeds.departments) {
    assert.ok(department.dept);
    assert.ok(department.subdept);
    assert.ok(department.topics.length >= 10);
  }
});

test("evaluation set includes 100 questions split across departments A-E", async () => {
  const data = await readJson("tests/eval_questions.json");
  assert.equal(data.questions.length, 100);
  for (const dept of ["A", "B", "C", "D", "E"]) {
    assert.equal(data.questions.filter((item) => item.department === dept).length, 20);
  }
  for (const item of data.questions) {
    assert.ok(item.id);
    assert.ok(item.question);
    assert.ok(item.expected.intent);
    assert.equal(typeof item.expected.searchRequired, "boolean");
  }
});
