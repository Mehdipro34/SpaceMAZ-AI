import test from "node:test";
import assert from "node:assert/strict";
import { SpaceMazModel, SPACE_MAZ_MODEL_INFO, SPACE_MAZ_LANGUAGE_CODES } from "../brain/space_maz_model.js";
import { createAnswer, synthesizeWebSources } from "../brain/response_engine.js";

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


test("natural-language math is evaluated by the local answer engine", () => {
  const model = new SpaceMazModel();
  model.train();
  const result = createAnswer({
    model,
    query: "Посчитай 245 умножить на 18",
    records: [],
    memories: [],
    preferredLanguage: "ru"
  });
  assert.equal(result.intent, "math");
  assert.match(result.text, /4410/);
});

test("explicit multilingual task routing catches translation and current news", () => {
  const model = new SpaceMazModel();
  model.train();
  assert.equal(model.classify("Translate this paragraph into English", "en").intent, "translate");
  assert.equal(model.classify("What is the latest news today?", "en").intent, "web_search");
  assert.equal(model.classify("Помоги составить план подготовки к экзамену", "ru").intent, "study_plan");
});

test("web research answer uses retrieved page text and keeps source numbering", () => {
  const sources = [{
    title: "Pythagorean theorem",
    url: "https://example.org/pythagorean",
    content: "The Pythagorean theorem states that in a right triangle, the square of the hypotenuse equals the sum of the squares of the two legs.",
    snippet: "A theorem about right triangles.",
    domain: "example.org"
  }];
  const result = synthesizeWebSources("Pythagorean theorem right triangle", sources, "en");
  assert.match(result, /\[1\]/);
  assert.match(result, /hypotenuse/);
});

test("source synthesis provides localized Russian and Azerbaijani caveats", () => {
  const source = [{title:"Материал",content:"Исторический источник описывает развитие государства в течение нескольких столетий.",snippet:"Исторический источник"}];
  assert.match(synthesizeWebSources("история государства",source,"ru"),/Проверь даты/);
  assert.match(synthesizeWebSources("история государства",source,"az"),/Tarixləri/);
});
