(() => {
  const finder = document.querySelector(".finder");
  const field = finder.querySelector("input");
  const normalize = value => value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  const groups = Array.from(document.querySelectorAll("section"), section => {
    const heading = Array.from(section.querySelector("h2").childNodes, node => node.textContent).join(" ");
    const rows = Array.from(section.querySelectorAll("li"), row => ({
      row, key: normalize([heading, Array.from(row.children, node => node.textContent).join(" "), row.dataset.domain].join(" "))
    }));
    return {section, rows};
  });

  function filter() {
    const terms = normalize(field.value.trim()).split(/\s+/).filter(Boolean);
    const numeric = terms.filter(t => /^\d+$/.test(t));
    const words = terms.filter(t => !/^\d+$/.test(t));
    let total = 0;
    for (const {section, rows} of groups) {
      const previous = total;
      for (const {row, key} of rows) {
        const match = words.every(term => key.includes(term)) &&
          numeric.every(term => Number(term) === Number(row.dataset.page) ||
            key.includes("pmid " + term + " "));
        if (row.hidden === match) row.hidden = !match;
        if (match) total++;
      }
      const empty = previous === total;
      if (section.hidden !== empty) section.hidden = empty;
    }
    finder.querySelector("output").value = total === 0 ? "Nenhuma página encontrada" :
      total === 1 ? "1 página" : total.toLocaleString("pt-BR") + " páginas";
  }
  finder.hidden = false;
  field.addEventListener("input", filter);
  finder.querySelector("button").addEventListener("click", () => {
    field.value = "";
    filter();
    field.focus();
  });
  window.addEventListener("pageshow", event => { if (event.persisted) filter(); });
  filter();
})();
