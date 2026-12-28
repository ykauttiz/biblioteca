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
      p.updated >= 0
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
      continuousPreferences,
      interactivePreferences,
      merge,
      forBook,
    });
  }
  window.BibliotecaStorage = forBook("setas");
})();
