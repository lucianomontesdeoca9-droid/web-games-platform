(function gameExitModal(windowScope, documentScope) {
  const body = documentScope.body;
  if (!body || !body.classList.contains("game-page")) {
    return;
  }

  let allowNavigation = false;
  let modalVisible = false;
  let pendingNavigation = null;

  function createModal() {
    const overlay = documentScope.createElement("div");
    overlay.className = "exit-modal-overlay";
    overlay.setAttribute("hidden", "true");

    overlay.innerHTML = "" +
      "<div class=\"exit-modal\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"exitModalTitle\">" +
      "<h2 id=\"exitModalTitle\">Quieres salir del juego?</h2>" +
      "<p>Si sales ahora, perderas el progreso de esta partida.</p>" +
      "<div class=\"exit-modal-actions\">" +
      "<button type=\"button\" class=\"btn btn-secondary\" data-action=\"stay\">Quedarme</button>" +
      "<button type=\"button\" class=\"btn btn-primary\" data-action=\"leave\">Salir</button>" +
      "</div>" +
      "</div>";

    documentScope.body.appendChild(overlay);
    return overlay;
  }

  const overlay = createModal();

  function showModal(onConfirmLeave) {
    if (modalVisible) {
      return;
    }

    pendingNavigation = onConfirmLeave;
    modalVisible = true;
    overlay.removeAttribute("hidden");
    documentScope.body.classList.add("modal-open");
  }

  function hideModal() {
    modalVisible = false;
    pendingNavigation = null;
    overlay.setAttribute("hidden", "true");
    documentScope.body.classList.remove("modal-open");
  }

  overlay.addEventListener("click", function onOverlayClick(event) {
    if (event.target === overlay) {
      hideModal();
    }
  });

  overlay.addEventListener("click", function onActionClick(event) {
    const actionTarget = event.target.closest("button[data-action]");
    if (!actionTarget) {
      return;
    }

    const action = actionTarget.dataset.action;
    if (action === "stay") {
      hideModal();
      return;
    }

    if (action === "leave") {
      const callback = pendingNavigation;
      hideModal();
      if (callback) {
        callback();
      }
    }
  });

  documentScope.addEventListener("keydown", function onEsc(event) {
    if (event.key === "Escape" && modalVisible) {
      hideModal();
    }
  });

  documentScope.addEventListener("click", function onLinkClick(event) {
    const anchor = event.target.closest("a[href]");
    if (!anchor) {
      return;
    }

    if (anchor.hasAttribute("data-skip-exit-confirm")) {
      allowNavigation = true;
      return;
    }

    const rawHref = anchor.getAttribute("href");
    if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("javascript:")) {
      return;
    }

    if (anchor.target === "_blank" || anchor.hasAttribute("download")) {
      return;
    }

    const destination = new URL(anchor.href, windowScope.location.href);
    if (destination.href === windowScope.location.href) {
      return;
    }

    event.preventDefault();
    showModal(function leaveViaLink() {
      allowNavigation = true;
      windowScope.location.href = destination.href;
    });
  }, true);

  windowScope.history.pushState({ exitGuard: true }, "", windowScope.location.href);

  windowScope.addEventListener("popstate", function onPopState() {
    if (allowNavigation) {
      return;
    }

    windowScope.history.pushState({ exitGuard: true }, "", windowScope.location.href);
    showModal(function leaveViaBack() {
      allowNavigation = true;
      windowScope.history.back();
    });
  });
})(window, document);
