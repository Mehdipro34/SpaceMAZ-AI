import test from "node:test";
import assert from "node:assert/strict";
import { SpaceMazModel, SPACE_MAZ_MODEL_INFO, SPACE_MAZ_LANGUAGE_CODES } from "../brain/space_maz_model.js";
import { createAnswer } from "../brain/response_engine.js";

test("SpaceMAZ neural core trains locally from its built-in dataset", () => {
  const model = new SpaceMazModel();
  const stats = model.train();
  assert.equal(model.trained, true);
  assert.ok(stats.examples >= 150);
  assert.ok(stats.parameters >= 8000);
  assert.equal(SPACE_MAZ_MODEL_INFO.downloadsWeights, false);
});

test("intent classifier recognizes a greeting and safe arithmetic", () => {
  const model = new SpaceMazModel();
  model.train();
  assert.equal(model.classify("Привет, давай поговорим", "ru").intent, "greeting");
  assert.equal(model.calculate("12 * (3 + 4)"), 84);
  assert.equal(model.calculate("12 * alert(1)"), null);
});

test("language detection covers the supported language set", () => {
  const model = new SpaceMazModel();
  assert.ok(SPACE_MAZ_LANGUAGE_CODES.length >= 15);
  assert.equal(model.detectLanguage("你好，我们开始吧"), "zh");
  assert.equal(model.detectLanguage("مرحبا كيف حالك"), "ar");
  assert.equal(model.detectLanguage("Привет, как дела?"), "ru");
  assert.equal(model.detectLanguage("Merhaba, nasılsın?"), "tr");
});

test("knowledge retrieval returns a relevant entry with a source URL", () => {
  const model = new SpaceMazModel();
  model.train();
  const record = {
    id: "local-1",
    title: "Теорема Пифагора",
    summary: "В прямоугольном треугольнике квадрат гипотенузы равен сумме квадратов катетов.",
    tags: ["математика", "геометрия"],
    source_url: "https://en.wikipedia.org/wiki/Pythagorean_theorem"
  };
  const results = model.retrieve("объясни теорему Пифагора геометрия", [record], 3);
  assert.equal(results[0].id, "local-1");
});

test("answer engine uses the local knowledge base without a hosted model", () => {
  const model = new SpaceMazModel();
  model.train();
  const result = createAnswer({
    model,
    query: "Объясни теорему Пифагора",
    records: [{
      id: "local-2",
      title: "Теорема Пифагора",
      summary: "В прямоугольном треугольнике a² + b² = c².",
      tags: ["математика", "геометрия"],
      source_url: "https://en.wikipedia.org/wiki/Pythagorean_theorem"
    }],
    memories: [],
    mode: "study",
    preferredLanguage: "ru"
  });
  assert.equal(result.language, "ru");
  assert.match(result.text, /Пифагора|a²/);
});
