(() => {
  const finder = document.querySelector(".finder");
  const field = finder.querySelector("input");
  const normalize = value => value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  const groups = Array.from(document.querySelectorAll("section"), section => {
    const heading = section.querySelector("h2").innerText;
    const rows = Array.from(section.querySelectorAll("li"), row => ({
      row, key: normalize([heading, row.innerText, row.dataset.domain].join(" "))
    }));
    return {section, rows};
  });

  function filter() {
    const terms = normalize(field.value.trim()).split(/\s+/);
    let total = 0;
    for (const {section, rows} of groups) {
      const previous = total;
      for (const {row, key} of rows) {
        const match = terms.every(term => /^\d+$/.test(term)
          ? Number(term) === Number(row.dataset.page) || key.includes("pmid " + term + " ")
          : key.includes(term));
        if (row.hidden === match) row.hidden = !match;
        if (match) total++;
      }
      section.hidden = previous === total;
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
  window.addEventListener("pageshow", filter);
  filter();
})();
