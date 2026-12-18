const getActiveGraphEditor = () => {
  if (window.activeEditor) return window.activeEditor;
  if (window.AppRegistry) return window.AppRegistry.get("graphs");
  return window.graphsApp || null;
};

const renderEditor = () => {
  const editor = getActiveGraphEditor();
  if (editor && typeof editor.render === "function") editor.render();
};

const deleteSelectedNodes = (nodeSet) => {
  const editor = getActiveGraphEditor();
  if (!editor) return;
  if (typeof editor.deleteSelected === "function") {
    editor.deleteSelected();
    return;
  }
  if (!editor.document || !nodeSet) return;
  nodeSet.forEach((id) => editor.document.removeNode(id));
  if (editor.selectedNodes && typeof editor.selectedNodes.clear === "function") {
    editor.selectedNodes.clear();
  }
  renderEditor();
};

// --- MENUS CONTEXTUELS ---
let contextNodeId = null;
let contextEdge = null;

document.addEventListener("click", () => {
  document.getElementById("context-menu").style.display = "none";
  document.getElementById("edge-context-menu").style.display = "none";
});

export function renameNode() {
  if (!contextNodeId) return;
  const editor = getActiveGraphEditor();
  if (!editor || !editor.document) return;

  const nodes = editor.document.nodes;
  const edges = editor.document.edges;
  const node = nodes.find((n) => n.id == contextNodeId);
  if (!node) return;

  const newId = prompt("Enter new node name:", node.id);
  if (newId && newId != node.id) {
    if (nodes.some((n) => n.id == newId)) {
      alert("This name already exists!");
      return;
    }
    editor.saveState();
    edges.forEach((e) => {
      if (e.from == node.id) e.from = newId;
      if (e.to == node.id) e.to = newId;
    });
    node.id = newId;
    editor.render();
  }
  document.getElementById("context-menu").style.display = "none";
}

export function deleteNodeFromMenu() {
  if (!contextNodeId) return;
  const editor = getActiveGraphEditor();
  if (!editor) return;

  if (editor.selectedNodes.has(contextNodeId) && editor.selectedNodes.size > 1) {
    deleteSelectedNodes(editor.selectedNodes);
  } else {
    deleteSelectedNodes(new Set([contextNodeId]));
  }

  document.getElementById("context-menu").style.display = "none";
}

export function deleteEdgeFromMenu() {
  if (!contextEdge) return;
  const editor = getActiveGraphEditor();
  if (!editor || !editor.document) return;

  editor.document.edges = editor.document.edges.filter((e) => e !== contextEdge);
  contextEdge = null;
  editor.saveState();
  editor.render();
}

export function editEdge() {
  if (!contextEdge) return;
  document.getElementById("edge-context-menu").style.display = "none";

  const modal = document.getElementById("edge-form-modal");
  const weightInput = document.getElementById("edge-weight-input");
  const directedInput = document.getElementById("edge-directed-input");
  const btnSubmit = document.getElementById("edge-form-submit");
  const btnCancel = document.getElementById("edge-form-cancel");
  const btnClose = document.getElementById("btn-close-edge-form");

  weightInput.value = contextEdge.weight !== null ? contextEdge.weight : "";
  directedInput.checked = contextEdge.directed;
  directedInput.disabled = false;

  modal.style.display = "flex";
  weightInput.focus();

  const submitHandler = () => {
    modal.style.display = "none";
    cleanup();
    const editor = getActiveGraphEditor();
    const wVal = weightInput.value;
    contextEdge.weight = wVal === "" || isNaN(parseInt(wVal, 10)) ? null : parseInt(wVal, 10);
    contextEdge.directed = directedInput.checked;
    contextEdge = null;
    if (editor && typeof editor.saveState === "function") editor.saveState();
    if (editor && typeof editor.render === "function") editor.render();
  };

  const cancelHandler = () => {
    modal.style.display = "none";
    cleanup();
    contextEdge = null;
  };

  const backdropHandler = (e) => {
    if (e.target === modal) cancelHandler();
  };

  const keyHandler = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      submitHandler();
    } else if (e.key === "Escape") {
      e.preventDefault();
      cancelHandler();
    }
  };

  function cleanup() {
    btnSubmit.removeEventListener("click", submitHandler);
    btnCancel.removeEventListener("click", cancelHandler);
    if (btnClose) btnClose.removeEventListener("click", cancelHandler);
    modal.removeEventListener("mousedown", backdropHandler);
    weightInput.removeEventListener("keydown", keyHandler);
  }
  btnSubmit.addEventListener("click", submitHandler);
  btnCancel.addEventListener("click", cancelHandler);
  if (btnClose) btnClose.addEventListener("click", cancelHandler);
  modal.addEventListener("mousedown", backdropHandler);
  weightInput.addEventListener("keydown", keyHandler);
}

document.addEventListener("keydown", (e) => {
  // 1. On ignore les frappes si l'utilisateur écrit dans un champ de texte
  if (e.target.tagName === "TEXTAREA" || e.target.tagName === "INPUT") return;

  // 2. On récupère l'éditeur actuellement actif
  const editor = window.activeEditor;

  // --- COMMANDES AVEC CTRL ---
  if (e.ctrlKey) {
    switch (e.key.toLowerCase()) {
      case "z":
        e.preventDefault();
        if (editor && typeof editor.undo === "function") editor.undo();
        else if (window && typeof window.undo === "function") window.undo(); // Fallback Legacy
        break;

      case "y":
        e.preventDefault();
        if (editor && typeof editor.redo === "function") editor.redo();
        else if (window && typeof window.redo === "function") window.redo(); // Fallback Legacy
        break;

      case "x":
        e.preventDefault();
        // cut: à implémenter dans tes classes Editor si besoin
        break;

      case "c":
        e.preventDefault();
        if (editor && typeof editor.copySelected === "function") editor.copySelected();
        break;

      case "v":
        e.preventDefault();
        if (editor && typeof editor.pasteClipboard === "function") editor.pasteClipboard();
        break;
    }
  }
  // --- COMMANDES SANS CTRL ---
  else {
    switch (e.key) {
      case "Delete":
      case "Backspace":
        if (editor && typeof editor.deleteSelected === "function") {
          editor.deleteSelected();
        } else if (editor && editor.selectedNodes && editor.selectedNodes.size > 0) {
          deleteSelectedNodes(editor.selectedNodes);
        }
        break;
    }
  }
});

// --- SÉPARATEUR REDIMENSIONNABLE (PANEL SPLITTER) ---
const splitter = document.getElementById("splitter");
const leftPanel = document.getElementById("left-panel");
const rightPanel = document.getElementById("right-panel");

let isResizing = false;

if (splitter && leftPanel && rightPanel) {
  const viewGraphs = document.getElementById("view-graphs");
  const drawerMql = window.matchMedia("(max-width: 1366px)");

  splitter.addEventListener("mousedown", (e) => {
    if (drawerMql.matches || viewGraphs?.classList.contains("editor-collapsed")) return;
    isResizing = true;
    document.body.classList.add("is-resizing");

    // Prevent text selection while dragging
    e.preventDefault();
  });

  document.addEventListener("mousemove", (e) => {
    if (!isResizing) return;
    if (drawerMql.matches || viewGraphs?.classList.contains("editor-collapsed")) {
      isResizing = false;
      document.body.classList.remove("is-resizing");
      return;
    }

    // Calculate new width for the left panel based on mouse X position
    const leftPanelOffsetLeft = leftPanel.getBoundingClientRect().left;
    const newWidth = e.clientX - leftPanelOffsetLeft;

    // Enforce min and max constraints (300px to 560px)
    if (newWidth >= 300 && newWidth <= 560) {
      leftPanel.style.flexBasis = `${newWidth}px`;
      leftPanel.style.width = `${newWidth}px`;

      // Trigger CodeMirror & XTerm refresh so the editor fits smoothly
      window.refreshEditorLayout?.();
    }
  });

  document.addEventListener("mouseup", () => {
    if (isResizing) {
      isResizing = false;
      document.body.classList.remove("is-resizing");
    }
  });
}

// --- MENU DÉROULANT AU CLIC ---
export function updateExportMenuState() {
  const player = window.getActiveAnimationPlayer
    ? window.getActiveAnimationPlayer()
    : window.graphPlayer;
  const hasAnim = Boolean(player?.animation && player.animation.length > 0);
  ["btn-export-gif", "btn-export-mp4"].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.toggle("export-disabled", !hasAnim);
    el.title = hasAnim ? "" : "Run an algorithm first to export an animation";
  });
}

window.updateExportMenuState = updateExportMenuState;

document.addEventListener("DOMContentLoaded", () => {
  updateExportMenuState();
  const exportMenu = document.getElementById("export-menu");
  const exportDropdown = exportMenu ? exportMenu.closest(".dropdown") : null;
  if (exportDropdown) {
    exportDropdown.addEventListener("mouseenter", updateExportMenuState);
  }
});

export function toggleDropdown(menuId) {
  const menu = document.getElementById(menuId);
  if (!menu) return;

  // Si le menu est déjà affiché, on le cache. Sinon, on l'affiche.
  if (menu.style.display === "block") {
    menu.removeAttribute("style");
  } else {
    closeAllDropdowns();
    if (menuId === "export-menu") {
      updateExportMenuState();
    }
    menu.style.display = "block";
  }
}

// Expose functions needed by inline HTML handlers
window.toggleDropdown = toggleDropdown;
window.switchTab = switchTab;
window.switchAiAlgorithm = switchAiAlgorithm;
window.renameNode = renameNode;
window.deleteNodeFromMenu = deleteNodeFromMenu;
window.deleteEdgeFromMenu = deleteEdgeFromMenu;
window.editEdge = editEdge;

export function closeAllDropdowns() {
  const contents = document.querySelectorAll(".dropdown-content");
  contents.forEach((content) => {
    content.removeAttribute("style");
  });
}

// Ferme les menus si on clique en dehors
window.onclick = function (event) {
  if (!event.target.matches(".dropbtn") && !event.target.closest(".dropbtn")) {
    closeAllDropdowns();
  }
};

// --- GESTION DES ONGLETS DU PANNEAU GAUCHE ---
export function switchTab(tabName) {
  const leftPanelEl = document.getElementById("left-panel");
  if (!leftPanelEl) return;

  // 1. Désactive tous les contenus et boutons
  leftPanelEl.querySelectorAll(".tab-content").forEach((tab) => tab.classList.remove("active"));
  leftPanelEl.querySelectorAll(".tab-btn").forEach((btn) => btn.classList.remove("active"));

  // 2. Active l'onglet demandé
  if (tabName === "script") {
    document.getElementById("tab-script")?.classList.add("active");
    leftPanelEl.querySelectorAll(".tab-btn")[0]?.classList.add("active");

    // Rafraîchissement forcé de CodeMirror et XTerm après retour depuis display: none
    requestAnimationFrame(() => window.refreshEditorLayout?.());
  } else if (tabName === "data") {
    document.getElementById("tab-data")?.classList.add("active");
    leftPanelEl.querySelectorAll(".tab-btn")[1]?.classList.add("active");
    if (typeof window.updateGraphDataText === "function") {
      window.updateGraphDataText();
    }
  }
}

export function switchAiAlgorithm(algo) {
  // 1. Stopper et nettoyer l'éditeur actuel avant de changer
  if (window.aiApp) {
    window.aiApp.stopAnimation();
    window.aiApp.clearCanvas();
  }

  // 2. Basculer le pointeur vers le bon éditeur via le Registre !
  window.aiApp = window.AppRegistry.get(algo);
  if (window.activeEditorType === "ai") {
    window.activeEditor = window.aiApp;
  }

  // 3. Cacher toutes les sections (Ajout des sections K-NN)
  document.getElementById("ai-minimax-controls").style.display = "none";
  document.getElementById("ai-kmeans-controls").style.display = "none";
  document.getElementById("ai-knn-controls").style.display = "none";

  document.getElementById("ai-minimax-guide").style.display = "none";
  document.getElementById("ai-kmeans-guide").style.display = "none";
  document.getElementById("ai-knn-guide").style.display = "none";

  const paramContainer = document.getElementById("ai-param-container");
  const paramLabel = document.getElementById("ai-param-label");
  const paramSlider = document.getElementById("ai-depth-slider");

  // Réinitialiser le "step" du slider à 1 par défaut (pour Minimax et K-Means)
  paramSlider.step = 1;

  // 4. Afficher selon la sélection
  if (algo === "minimax") {
    document.getElementById("ai-minimax-controls").style.display = "flex";
    document.getElementById("ai-minimax-guide").style.display = "block";
    if (paramContainer) paramContainer.style.display = "flex";

    paramSlider.min = 2;
    paramSlider.max = 6;
    const clamped = Math.min(6, Math.max(2, parseInt(paramSlider.value, 10) || 3));
    paramSlider.value = String(clamped);
    paramLabel.innerHTML = `Depth: <span id="ai-param-val">${clamped}</span>`;
    paramSlider.onchange = function () {
      window.aiApp.generateTree(this.value);
    };
  } else if (algo === "kmeans") {
    document.getElementById("ai-kmeans-controls").style.display = "flex";
    document.getElementById("ai-kmeans-guide").style.display = "block";
    if (paramContainer) paramContainer.style.display = "flex";

    paramSlider.min = 2;
    paramSlider.max = 10;
    const clamped = Math.min(10, Math.max(2, parseInt(paramSlider.value, 10) || 3));
    paramSlider.value = String(clamped);
    paramLabel.innerHTML = `Clusters (K): <span id="ai-param-val">${clamped}</span>`;
    paramSlider.onchange = function () {
      /* K-Means lira cette valeur au clic sur Run */
    };
  } else if (algo === "knn") {
    document.getElementById("ai-knn-controls").style.display = "flex";
    document.getElementById("ai-knn-guide").style.display = "block";
    if (paramContainer) paramContainer.style.display = "none";
  }
}
