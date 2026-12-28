/* O contrato público continua aceitando as chaves da primeira edição. */
(() => {
  "use strict";
  const shared = {
    settings: "biblioteca-settings-v1",
    legacySettings: "biblioteca-preferences-v1",
    muted: "biblioteca-muted",
    clues: "biblioteca-pistas-v1",
  };
  const keys = {
    setas: {
      ...shared,
      notebook: "biblioteca-caderno-v1",
      draft: "biblioteca-caderno-v1-draft",
      continuous: "biblioteca-continuous-v1",
      progress: "biblioteca-shared-position-v1",
      bookmark: "biblioteca-setas-ampliada-v1",
    },
    ensaio: {
      ...shared,
      notebook: "biblioteca-ensaio-caderno-v1",
      draft: "biblioteca-ensaio-caderno-v1-draft",
      continuous: "biblioteca-ensaio-continuous-v1",
      progress: "biblioteca-ensaio-position-v1",
      bookmark: "ensaio-v1-mark",
    },
  };
  function read(k) {
    try {
      return JSON.parse(localStorage.getItem(k));
    } catch {
      return null;
    }
  }
  function validPosition(p) {
    return (
      !!p &&
      ["interactive", "continuous"].includes(p.source) &&
      typeof p.anchor === "string" &&
      // A posição antiga usa apenas o texto. Uma edição com página identificada
      // também pode guardar uma fala breve, por exemplo "— Sim.".
      (p.page === undefined
        ? p.anchor.length >= 12
        : Number.isSafeInteger(p.page) &&
          p.page > 0 &&
          typeof p.edition === "string" &&
          p.edition.length > 0 &&
          p.edition.length <= 80 &&
          p.anchor.length > 0) &&
      p.anchor.length <= 180 &&
      Number.isFinite(p.updated) &&
      p.updated >= 0 &&
      p.updated <= Date.now() + 300_000
    );
  }
  function merge(key, patch) {
    try {
      const old = read(key);
      const base = old && typeof old === "object" && !Array.isArray(old) ? old : {};
      localStorage.setItem(key, JSON.stringify({ ...base, ...patch }));
      return true;
    } catch {
      return false;
    }
  }
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  function continuousPreferences(p) {
    return {
      theme: p?.paper === "dark" ? "dark" : ["white", "ivory"].includes(p?.paper) ? "paper" : undefined,
      size: Number.isFinite(p?.size) ? clamp(Math.round((p.size * 21) / 100), 17, 30) : undefined,
    };
  }
  function interactivePreferences(p) {
    return {
      paper: p?.theme === "paper" ? "ivory" : ["dark", "night"].includes(p?.theme) ? "dark" : undefined,
      size: Number.isFinite(p?.size) ? clamp(Math.round((p.size * 100) / 21), 80, 155) : undefined,
    };
  }
  // localStorage não oferece transações. Libere espaço antes de gravar e
  // desfaça somente as gravações concluídas, na ordem inversa.
  function replaceRecords(before, after) {
    const size = (v) => v?.length ?? 0;
    const changes = [];
    for (const [key, value] of after) {
      const prior = before.get(key);
      if (!before.has(key) || localStorage.getItem(key) !== prior)
        throw Error("Os dados mudaram em outra aba. Confira o caderno e tente novamente.");
      if (value !== prior) changes.push({ key, prior, value, delta: size(value) - size(prior) });
    }
    changes.sort((a, b) => a.delta - b.delta);
    const write = (key, value) => {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    };
    const done = [];
    try {
      for (const change of changes) {
        write(change.key, change.value);
        done.push(change);
      }
    } catch {
      let recovered = true;
      for (const { key, prior, value } of done.reverse()) {
        try {
          if (localStorage.getItem(key) === value) write(key, prior);
          else recovered = false;
        } catch {
          recovered = false;
        }
      }
      throw Error(recovered
        ? "Gravação cancelada. Verifique o espaço disponível e as permissões do navegador."
        : "Restauração incompleta. Confira os dados e guarde uma cópia antes de sair.");
    }
  }
  // Atualize só os campos visuais. Um livro ainda não aberto deve continuar
  // elegível para a migração de posição da edição anterior.
  function syncAppearance(patch, activeKey = null) {
    let ok = true;
    for (const { continuous } of Object.values(keys)) {
      try {
        if (continuous === activeKey || localStorage.getItem(continuous) !== null)
          ok = merge(continuous, patch) && ok;
      } catch {
        ok = false;
      }
    }
    return ok;
  }
  function forBook(id) {
    const names = Object.freeze(keys[id]);
    function position() {
      const p = read(names.progress);
      return validPosition(p) ? p : null;
    }
    function publish(p) {
      if (!validPosition(p) || position()?.updated > p.updated) return false;
      try {
        localStorage.setItem(names.progress, JSON.stringify(p));
        return true;
      } catch {
        return false;
      }
    }
    return Object.freeze({
      keys: names,
      read,
      position,
      publish,
      validPosition,
      replaceRecords,
      syncAppearance,
      continuousPreferences,
      interactivePreferences,
      merge,
      forBook,
    });
  }
  window.BibliotecaStorage = forBook("setas");
})();
