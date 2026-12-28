/* Registro comum às capas, ao leitor de folhas e à leitura contínua. */
(() => {
  const list = [
    {
      id: "setas",
      data: window.romanceEdition,
      code: "setas-ampliada-2026-12",
      button: "volume",
      title: "O lado das setas",
      path: "leitura.html",
      epub: "obra/o-lado-das-setas.epub",
      image: "obra/capa.jpg",
      back: "Uma cidade cabe inteira num computador. Quanto espaço é preciso para deixar alguém partir?",
    },
    {
      id: "ensaio",
      data: window.essayEdition,
      code: "ensaio-2026-12",
      button: "essay",
      title: "E se couber mais?",
      path: "ensaio/index.html",
      epub: "ensaio/e-se-couber-mais.epub?v=rev2",
      image: "ensaio/capa.jpg",
      back: "Dá pra admitir que não sabe e ainda assim ter alguma coisa pra dizer?",
    },
  ];
  window.catalogueBooks = list.map((item) =>
    Object.freeze({ ...item, store: window.BibliotecaStorage.forBook(item.id) }),
  );
})();

/* Diagramas nas duas modalidades, inclusive em páginas montadas sob demanda. */
(() => {
  const viewer = document.createElement("dialog");
  viewer.id = "diagramZoom";
  viewer.setAttribute("aria-label", "Diagrama ampliado");
  viewer.innerHTML = '<button type="button" autofocus>Fechar ×</button><img alt="">';
  document.body.append(viewer);
  viewer.addEventListener("click", () => viewer.close());
  function enlarge(event) {
    const img = event.target.closest('figure img[role="button"]');
    if (!img || viewer.open) return;
    event.preventDefault();
    event.stopPropagation();
    const copy = viewer.querySelector("img");
    copy.src = img.src;
    copy.alt = img.alt;
    viewer.showModal();
  }
  document.addEventListener("click", enlarge, true);
  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Enter" || event.key === " ") enlarge(event);
      if (viewer.open) event.stopPropagation();
    },
    true,
  );
})();
