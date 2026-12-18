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

const AI_ALGO_META = {
  minimax: {
    title: "Minimax & Alpha-Beta",
    subtitle: "Game-tree search with optional pruning",
    paramLabel: "Tree Depth",
    min: 2,
    max: 6,
    defaultVal: 3,
  },
  kmeans: {
    title: "K-Means Clustering",
    subtitle: "Iterative centroid-based clustering",
    paramLabel: "Clusters (K)",
    min: 2,
    max: 10,
    defaultVal: 3,
  },
  knn: {
    title: "K-Nearest Neighbors",
    subtitle: "Distance-based classification by majority vote",
  },
};

function bindAiParamSlider(algo) {
  const paramSlider = document.getElementById("ai-depth-slider");
  const paramVal = document.getElementById("ai-param-val");
  if (!paramSlider) return;

  paramSlider.step = "1";
  paramSlider.oninput = function () {
    if (paramVal) paramVal.textContent = this.value;
  };
  paramSlider.onchange =
    algo === "minimax"
      ? function () {
          window.aiApp?.generateTree(this.value);
        }
      : null;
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

  // 3. Synchroniser les onglets segmentés et les titres
  document.querySelectorAll(".ai-algo-tab").forEach((btn) => {
    const isActive = btn.dataset.algo === algo;
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-selected", String(isActive));
  });

  const meta = AI_ALGO_META[algo] || AI_ALGO_META.minimax;
  const titleEl = document.getElementById("ai-canvas-title");
  const subtitleEl = document.getElementById("ai-algo-subtitle");
  if (titleEl) titleEl.textContent = meta.title;
  if (subtitleEl) subtitleEl.textContent = meta.subtitle;

  // 4. Masquer toutes les sections spécifiques
  ["minimax", "kmeans", "knn"].forEach((key) => {
    const setupEl = document.getElementById(`ai-${key}-setup`);
    const controlsEl = document.getElementById(`ai-${key}-controls`);
    const guideEl = document.getElementById(`ai-${key}-guide`);
    if (setupEl) setupEl.style.display = "none";
    if (controlsEl) controlsEl.style.display = "none";
    if (guideEl) guideEl.style.display = "none";
  });

  const paramContainer = document.getElementById("ai-param-container");
  const knnParamContainer = document.getElementById("ai-knn-param-container");
  const paramLabel = document.getElementById("ai-param-label");
  const paramVal = document.getElementById("ai-param-val");
  const paramSlider = document.getElementById("ai-depth-slider");

  // 5. Afficher la configuration correspondant à l'algorithme choisi
  const setupMode = algo === "knn" ? "grid" : "flex";
  const controlsMode = algo === "minimax" ? "grid" : "flex";

  const activeSetup = document.getElementById(`ai-${algo}-setup`);
  const activeControls = document.getElementById(`ai-${algo}-controls`);
  const activeGuide = document.getElementById(`ai-${algo}-guide`);
  if (activeSetup) activeSetup.style.display = setupMode;
  if (activeControls) activeControls.style.display = controlsMode;
  if (activeGuide) activeGuide.style.display = "block";

  if (algo === "knn") {
    if (paramContainer) paramContainer.style.display = "none";
    if (knnParamContainer) knnParamContainer.style.display = "flex";
  } else {
    if (paramContainer) paramContainer.style.display = "flex";
    if (knnParamContainer) knnParamContainer.style.display = "none";

    if (paramSlider) {
      paramSlider.min = String(meta.min);
      paramSlider.max = String(meta.max);
      const clamped = Math.min(
        meta.max,
        Math.max(meta.min, parseInt(paramSlider.value, 10) || meta.defaultVal)
      );
      paramSlider.value = String(clamped);
      if (paramVal) paramVal.textContent = String(clamped);
    }
    if (paramLabel) paramLabel.textContent = meta.paramLabel;
    bindAiParamSlider(algo);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  bindAiParamSlider("minimax");
});
