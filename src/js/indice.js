// Um índice por edição, compartilhado pelo caderno, pelo mapa e pela busca.
(() => {
  "use strict";
  const normalize = (s) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("pt-BR");
  const indexes = new WeakMap();
  function indexFor(data) {
    if (indexes.has(data)) return indexes.get(data);
    // Template contents stay inert, so indexing never downloads the illustrations.
    const fragment = document.createElement("template");
    const cumulative = [0];
    const pageText = data.pages.map(([chapter, html]) => {
      fragment.innerHTML = html;
      const paragraphs = [...fragment.content.querySelectorAll("p")].map((p) => p.textContent.trim());
      const heading = fragment.content.querySelector("h2")?.textContent || "";
      const text = [heading, ...paragraphs].join(" ").trim();
      const words = text.split(/\s+/).filter(Boolean).length;
      cumulative.push(cumulative.at(-1) + words);
      const link = fragment.content.querySelector(".source a");
      const reference = link?.textContent || "";
      const source = normalize(reference + " " + (link?.getAttribute("href") || ""));
      return {
        chapter, paragraphs, text, normalized: normalize(text), words, reference, source,
        chapterKey: normalize(chapter)
      };
    });
    const result = { pageText, cumulative, totalWords: cumulative.at(-1) };
    indexes.set(data, result);
    return result;
  }
  window.BookText = Object.freeze({ indexFor, normalize });
})();
