(() => {
  "use strict";
  /* Offline reading controls: registration, update prompt and connection status. */
  if (!("serviceWorker" in navigator) || !isSecureContext || location.protocol === "file:") return;

  const status = document.createElement("div");
  status.id = "offline-status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  status.hidden = true;
  const dot = document.createElement("span");
  dot.className = "offline-dot";
  dot.setAttribute("aria-hidden", "true");
  const label = document.createElement("span");
  label.className = "offline-label";
  const action = document.createElement("button");
  action.type = "button";
  action.className = "offline-action";
  action.hidden = true;
  status.append(dot, label, action);
  document.body.append(status);

  const state = {
    ready: !!navigator.serviceWorker.controller,
    caching: false,
    update: false,
    offline: !navigator.onLine,
  };
  let registration = null;
  let registering = null;
  let hadController = !!navigator.serviceWorker.controller;
  let hideTimer = 0;
  let sticky = false;
  let pendingAction = null;

  function notify() {
    document.dispatchEvent(
      new CustomEvent("biblioteca-offline", {
        detail: { ready: state.ready, caching: state.caching, update: state.update, offline: state.offline },
      }),
    );
  }
  function show(message, { actionLabel = "", onAction = null, keep = false } = {}) {
    clearTimeout(hideTimer);
    label.textContent = message;
    action.hidden = !actionLabel;
    action.textContent = actionLabel;
    pendingAction = onAction;
    sticky = keep;
    status.classList.remove("show");
    void status.offsetWidth;
    status.hidden = false;
    status.classList.add("show");
    if (!keep) hideTimer = setTimeout(hide, 4200);
  }
  function hide() {
    clearTimeout(hideTimer);
    status.classList.remove("show");
    hideTimer = setTimeout(() => {
      if (!sticky) status.hidden = true;
    }, 320);
  }
  action.addEventListener("click", () => {
    const run = pendingAction;
    pendingAction = null;
    if (run) run();
  });

  function applyUpdate() {
    const waiting = registration?.waiting || registration?.installing;
    if (waiting) waiting.postMessage({ type: "SKIP_WAITING" });
    if (registration?.waiting) {
      registration.waiting.addEventListener("statechange", () => {
        if (registration.waiting === null || registration.waiting.state === "activated") location.reload();
      });
      setTimeout(() => location.reload(), 600);
    } else {
      location.reload();
    }
  }
  function reportUpdate() {
    state.ready = true;
    state.caching = false;
    state.update = true;
    notify();
    show("Nova versão da Biblioteca pronta", { actionLabel: "Atualizar", onAction: applyUpdate, keep: true });
  }
  function watchInstall(reg) {
    const worker = reg.installing || reg.waiting;
    if (!worker) return;
    const report = () => {
      if (worker.state === "installed") {
        state.ready = true;
        state.caching = false;
        if (hadController) reportUpdate();
        else notify();
      } else if (worker.state === "redundant") {
        state.caching = false;
        notify();
        show("Não foi possível preparar a leitura offline");
      }
    };
    worker.addEventListener("statechange", report);
    report();
  }
  function refresh() {
    if (!registration) return register();
    if (registration.waiting) {
      reportUpdate();
      return;
    }
    state.caching = true;
    notify();
    registration
      .update()
      .catch(() => {})
      .finally(() => {
        state.caching = false;
        if (!registration.waiting) notify();
      });
  }
  function register() {
    if (registering) return registering;
    registering = (async () => {
      state.caching = true;
      notify();
      try {
        registration = await navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" });
        watchInstall(registration);
        registration.addEventListener("updatefound", () => watchInstall(registration));
        if (!registration.installing && !registration.waiting) {
          state.ready = state.ready || !!registration.active;
          state.caching = false;
          notify();
        }
        if (!navigator.serviceWorker.controller) {
          navigator.serviceWorker.addEventListener(
            "controllerchange",
            () => {
              hadController = true;
              state.ready = true;
              state.caching = false;
              notify();
              show("Leitura offline preparada");
            },
            { once: true },
          );
        }
        return registration;
      } catch {
        state.caching = false;
        state.ready = false;
        notify();
        show("Leitura offline indisponível neste navegador");
      } finally {
        registering = null;
      }
    })();
    return registering;
  }

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (hadController) reportUpdate();
  });
  addEventListener("offline", () => {
    state.offline = true;
    notify();
    show(hadController ? "Sem conexão · leitura offline ativa" : "Sem conexão", { keep: true });
  });
  addEventListener("online", () => {
    state.offline = false;
    notify();
    show("Conexão restaurada");
  });

  window.BibliotecaOffline = Object.freeze({
    state: () => ({ ready: state.ready, caching: state.caching, update: state.update, offline: state.offline }),
    prepare: () => {
      state.offline = !navigator.onLine;
      return refresh();
    },
    applyUpdate,
  });

  if (hadController || state.offline) {
    state.ready = state.ready || hadController;
    notify();
  }
  if (document.readyState === "complete") register();
  else addEventListener("load", register, { once: true });
})();
