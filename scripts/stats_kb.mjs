// Print counts by language and department for the local knowledge set.
import { readFile } from "node:fs/promises";
const data = JSON.parse(await readFile(new URL("../knowledge_base/articles.json", import.meta.url), "utf8"));
const count = (field) => Object.entries(data.reduce((a, x) => { const k = x[field] || "unknown"; a[k] = (a[k] || 0) + 1; return a; }, {})).sort((a,b)=>b[1]-a[1]);
console.log("Total knowledge records:", data.length);
console.log("\nBy language:"); count("lang").forEach(([k,v])=>console.log(k.padEnd(8),v));
console.log("\nBy department:"); count("dept").forEach(([k,v])=>console.log(k.padEnd(18),v));
