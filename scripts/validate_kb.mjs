// Validate knowledge base records and links before committing the generated data.
import { readFile } from "node:fs/promises";
const path = new URL("../knowledge_base/articles.json", import.meta.url);
const data = JSON.parse(await readFile(path, "utf8"));
const seen = new Set();
const errors = [];
for (const [i, item] of data.entries()) {
  if (!item.id || !item.title || !item.lang || !item.dept || !item.subdept || !item.summary || !item.source_url) errors.push("Row " + i + " has missing required fields");
  if (seen.has(item.id)) errors.push("Duplicate id: " + item.id);
  seen.add(item.id);
  if (item.source_url && !/^https:\/\//i.test(item.source_url)) errors.push("Non-HTTPS source: " + item.id);
}
console.log("Records:", data.length, "| Unique IDs:", seen.size, "| Errors:", errors.length);
errors.slice(0, 100).forEach((x) => console.error(x));
if (errors.length) process.exitCode = 1;
