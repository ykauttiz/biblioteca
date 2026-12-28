const assert = require("node:assert/strict");
const data = new Map();
global.window = {};
global.localStorage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
require("../src/js/storage.js");
const s = window.BibliotecaStorage;
const p = { source: "continuous", anchor: "Um parágrafo de teste", updated: 200 };
assert.equal(s.publish(p), true);
assert.equal(s.publish({ ...p, source: "interactive", updated: 100 }), false);
assert.deepEqual(s.position(), p);
assert.equal(s.publish({ ...p, anchor: "x" }), false);
data.set(s.keys.progress, "{");
assert.equal(s.position(), null);
assert.equal(s.publish({ ...p, updated: 300 }), true);
console.log("OK — shared storage");

assert.deepEqual(s.continuousPreferences({ paper: "ivory", size: 100 }), { theme: "paper", size: 21 });
assert.deepEqual(s.interactivePreferences({ theme: "night", size: 30 }), { paper: "dark", size: 143 });
assert.equal(s.merge(s.keys.settings, { size: 110 }), true);
assert.equal(s.merge(s.keys.settings, { paper: "dark" }), true);
assert.deepEqual(s.read(s.keys.settings), { size: 110, paper: "dark" });

const essay = s.forBook("ensaio");
const short = {
  source: "interactive",
  anchor: "— Sim.",
  page: 2,
  edition: "ensaio-2026-12",
  updated: 450,
};
assert.equal(essay.publish(short), true);
assert.equal(essay.publish({ ...short, page: 0 }), false);
assert.equal(essay.publish({ ...short, page: 2.1 }), false);
assert.equal(essay.publish({ ...short, edition: null }), false);
assert.equal(essay.publish({ ...short, anchor: "" }), false);
assert.deepEqual(essay.position(), short);
assert.notEqual(s.position().updated, short.updated);
