// ==========================================
// GESTION GLOBALE DE L'UI (Onglets & Thème)
// ==========================================
import { ShareManager } from "../core/ShareManager.js";
import { ExportManager } from "../core/ExportManager.js";
import { AnimationPlayer } from "../animation/AnimationPlayer.js";
import { closeAllDropdowns } from "./ui-controls.js";
import { updateEditorThemes } from "./editor.js";

function switchGlobalMode(mode) {
  document.querySelectorAll(".mode-tab-btn").forEach((btn) => btn.classList.remove("active"));
  document
    .querySelectorAll(".view-section")
    .forEach((view) => view.classList.remove("active-view"));

  const targetBtn = document.querySelector(`.mode-tab-btn[data-target="${mode}"]`);
  if (targetBtn) targetBtn.classList.add("active");

  const targetView = document.getElementById(`view-${mode}`);
  if (targetView) targetView.classList.add("active-view");

  if (mode !== "graphs" && window.matchMedia("(max-width: 1366px)").matches) {
    window.setGraphEditorOpen?.(false);
  } else if (mode === "graphs") {
    requestAnimationFrame(() => window.refreshEditorLayout?.());
  } else if (mode === "datastructures") {
    requestAnimationFrame(() => window.refreshActiveDataStructure?.());
  }

  const editor = window.AppRegistry.get(mode);

  if (editor) {
    window.activeEditor = editor;
    window.activeEditorType = mode;
    console.log(`Éditeur actif : ${mode}`, window.activeEditor);
  } else {
    console.warn(`L'éditeur ${mode} n'est pas enregistré.`);
  }

  console.log(`editor: ${window.activeEditor}`);
}

window.switchGlobalMode = switchGlobalMode;

document.addEventListener("DOMContentLoaded", () => {
  window.AppRegistry.init();

  // Au démarrage de l'application
  window.player = new AnimationPlayer();

  Object.values(window.AppRegistry.editors).forEach((editor) => {
    if (editor.render) editor.render();
  });
});

document.addEventListener("DOMContentLoaded", () => {
  const themeToggleBtn = document.getElementById("theme-toggle");

  const applyTheme = (isDark) => {
    document.body.classList.toggle("dark", isDark);
    document.body.classList.toggle("light", !isDark);
    document.documentElement.classList.toggle("dark", isDark);

    if (themeToggleBtn) {
      themeToggleBtn.innerHTML = isDark
        ? '<i class="fa-solid fa-sun"></i> Light Mode'
        : '<i class="fa-solid fa-moon"></i> Dark Mode';
    }

    updateEditorThemes(isDark);
  };

  const currentTheme = localStorage.getItem("theme") || "light";
  applyTheme(currentTheme === "dark");

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener("click", () => {
      const isDark = !document.body.classList.contains("dark");
      applyTheme(isDark);
      localStorage.setItem("theme", isDark ? "dark" : "light");
    });
  }

  const payload = ShareManager.loadFromUrl();

  if (payload) {
    const editor = window.AppRegistry.get(payload.type);
    if (editor) {
      // 1. On affiche l'onglet pour que le SVG ait une vraie taille (quitte le display: none)
      switchGlobalMode(payload.type);

      // 2. On attend un court instant pour laisser le navigateur calculer les dimensions de l'écran
      setTimeout(() => {
        const nodes = payload.data.nodes || [];
        const edges = payload.data.edges || [];
        const numericIds = nodes
          .map((n) => parseInt(String(n.id).replace(/\D+/g, ""), 10))
          .filter((id) => !Number.isNaN(id));
        const maxId = numericIds.length > 0 ? Math.max(...numericIds) : nodes.length;

        // 3. On injecte les données via la méthode officielle de l'éditeur
        if (typeof editor.setGraphData === "function") {
          editor.setGraphData({
            nodes: nodes,
            edges: edges,
            initialState: payload.data.initialState ?? null,
            finalStates: payload.data.finalStates || [],
            nodeIdCounter: maxId + 1,
          });
        } else {
          // Fallback au cas où c'est un vieil éditeur non migré
          editor.nodes = nodes;
          editor.edges = edges;
          editor.nodeCounter = maxId + 1;
          window.__legacyEdges = edges;
          if (editor.render) editor.render();
        }
      }, 50); // 50ms est suffisant pour que l'interface soit bien rendue avant de dessiner
    }
  } else {
    const allowedModes = ["graphs", "ai", "datastructures", "automata", "compression"];
    const requestedMode = new URLSearchParams(window.location.search).get("mode");
    const defaultMode = allowedModes.includes(requestedMode) ? requestedMode : "graphs";

    if (defaultMode !== "graphs") {
      switchGlobalMode(defaultMode);
    } else {
      const defaultEditor = window.AppRegistry.get(defaultMode);

      if (defaultEditor) {
        window.activeEditor = defaultEditor;
        window.activeEditorType = defaultMode;
      }
    }
  }
});

export function handleShareButtonClick(event) {
  if (!window.activeEditor) {
    console.error("No active editor found.");
    return;
  }
  console.log(window.activeEditor);

  const data = window.activeEditor.getExportData();
  const shareLink = ShareManager.generateShareLink(data, window.activeEditorType);

  navigator.clipboard
    .writeText(shareLink)
    .then(() => {
      const btn = event.target;

      const actualBtn = btn.closest("button");

      const originalContent = actualBtn.innerHTML;
      actualBtn.innerHTML = '<i class="fa-solid fa-check"></i> Copied !';

      setTimeout(() => {
        actualBtn.innerHTML = originalContent;
        actualBtn.disabled = false;
      }, 1000);
    })
    .catch((err) => {
      console.error("Copy error : ", err);
    });
}

window.handleShareButtonClick = handleShareButtonClick;

export function getActiveAnimationPlayer() {
  if (window.activeEditorType === "datastructures") {
    if (window.bstPlayer?.isActive) return window.bstPlayer;
    if (window.heapPlayer?.isActive) return window.heapPlayer;
  }
  return window.graphPlayer || null;
}

window.getActiveAnimationPlayer = getActiveAnimationPlayer;

export function exportCurrentAnimation(format) {
  const activePlayer = getActiveAnimationPlayer();
  const hasFrames = Boolean(activePlayer?.animation && activePlayer.animation.length > 0);

  if (!hasFrames) {
    alert("Run an algorithm first to generate an animation to export.");
    return;
  }

  closeAllDropdowns();

  if (format === "gif") {
    ExportManager.exportGIF(activePlayer);
  } else if (format === "mp4") {
    ExportManager.exportVideo(activePlayer);
  }
}

window.exportCurrentAnimation = exportCurrentAnimation;

function initGraphEditorDrawer() {
  const viewGraphs = document.getElementById("view-graphs");
  const leftPanel = document.getElementById("left-panel");
  const rightPanel = document.getElementById("right-panel");
  const backdrop = document.getElementById("editor-drawer-backdrop");
  const toggleBtn = document.getElementById("toggle-editor-btn");
  const closeBtn = document.getElementById("btn-close-editor");

  if (!viewGraphs || !leftPanel) return;

  const drawerMql = window.matchMedia("(max-width: 1366px)");

  const isEditorOpen = () => {
    if (drawerMql.matches) {
      return leftPanel.classList.contains("open");
    }
    return !viewGraphs.classList.contains("editor-collapsed");
  };

  const syncToggleButtonState = (isOpen) => {
    if (toggleBtn) {
      toggleBtn.classList.toggle("is-open", isOpen);
      toggleBtn.setAttribute("aria-expanded", String(isOpen));
    }
    if (closeBtn) {
      const isDrawer = drawerMql.matches;
      closeBtn.innerHTML = isDrawer
        ? '<i class="fa-solid fa-xmark"></i>'
        : '<i class="fa-solid fa-angles-left"></i>';
      closeBtn.title = isDrawer ? "Close Editor" : "Hide Editor";
      closeBtn.setAttribute("aria-label", closeBtn.title);
    }
  };

  const setGraphEditorOpen = (open) => {
    const shouldOpen = Boolean(open);
    if (drawerMql.matches) {
      leftPanel.classList.toggle("open", shouldOpen);
      if (backdrop) backdrop.classList.toggle("visible", shouldOpen);
      syncToggleButtonState(shouldOpen);
      if (shouldOpen) {
        window.refreshEditorLayout?.();
        setTimeout(() => window.refreshEditorLayout?.(), 300);
      }
    } else {
      leftPanel.classList.remove("open");
      if (backdrop) backdrop.classList.remove("visible");
      viewGraphs.classList.toggle("editor-collapsed", !shouldOpen);
      syncToggleButtonState(shouldOpen);
      requestAnimationFrame(() => window.refreshEditorLayout?.());
    }
  };

  const toggleGraphEditor = () => {
    setGraphEditorOpen(!isEditorOpen());
  };

  window.setGraphEditorOpen = setGraphEditorOpen;
  window.toggleGraphEditor = toggleGraphEditor;

  if (toggleBtn) {
    toggleBtn.addEventListener("click", toggleGraphEditor);
  }
  if (closeBtn) {
    closeBtn.addEventListener("click", () => setGraphEditorOpen(false));
  }
  if (backdrop) {
    backdrop.addEventListener("click", () => setGraphEditorOpen(false));
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && drawerMql.matches && leftPanel.classList.contains("open")) {
      setGraphEditorOpen(false);
    }
  });

  drawerMql.addEventListener("change", () => {
    leftPanel.style.width = "";
    leftPanel.style.flexBasis = "";
    if (rightPanel) rightPanel.style.width = "";
    leftPanel.classList.remove("open");
    if (backdrop) backdrop.classList.remove("visible");
    syncToggleButtonState(isEditorOpen());
    requestAnimationFrame(() => window.refreshEditorLayout?.());
  });

  syncToggleButtonState(isEditorOpen());
}

document.addEventListener("DOMContentLoaded", initGraphEditorDrawer);
