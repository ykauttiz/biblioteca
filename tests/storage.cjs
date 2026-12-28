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

// Uma data impossível não pode bloquear para sempre novas posições.
const future = { ...p, updated: Number.MAX_SAFE_INTEGER };
data.set(s.keys.progress, JSON.stringify(future));
assert.equal(s.position(), null);
assert.equal(s.publish(p), true);
assert.equal(s.publish(future), false);

s.syncAppearance({ size: 22 });
assert.equal(data.has(essay.keys.continuous), false);
s.merge(s.keys.continuous, { chapter: "c7", size: 21 });
s.merge(essay.keys.continuous, { chapter: "c41", size: 23 });
assert.equal(essay.syncAppearance({ size: 25 }), true);
assert.deepEqual(s.read(s.keys.continuous), { chapter: "c7", size: 25 });
assert.deepEqual(s.read(essay.keys.continuous), { chapter: "c41", size: 25 });

const draft = s.keys.draft;
const book = s.keys.notebook;
localStorage.removeItem = (k) => data.delete(k);
const initial = new Map([[draft, "rascunho"], [book, "nota"]]);
const replacement = new Map([[book, "nova anotação"], [draft, null]]);
for (const [k, v] of initial) data.set(k, v);
const write = localStorage.setItem;
localStorage.setItem = (k, v) => {
  if (k === book) throw Error("quota");
  write(k, v);
};
assert.throws(() => s.replaceRecords(initial, replacement), /Gravação cancelada/);
for (const [k, v] of initial) assert.equal(data.get(k), v);
localStorage.setItem = write;
data.set(book, "de outra aba");
assert.throws(() => s.replaceRecords(initial, replacement), /outra aba/);
assert.equal(data.get(book), "de outra aba");
assert.equal(data.get(draft), "rascunho");
console.log("OK — rollback, conflitos e preferências entre livros");
