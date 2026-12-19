// ==========================================
// EXAMPLE LOADER (Theory "Try it" Workflow)
// ==========================================

import { GRAPH_DRAFT_STORAGE_KEY } from "../features/graphs/GraphEditor.js";
import { loadAlgorithm } from "./algorithm-runner.js";
import { selectDataStructure, handleDynamicBulkInsert } from "../ui/ds-ui.js";
import { populateExampleLL } from "../features/datastructures/linkedlist.js";

const ALLOWED_MODES = ["graphs", "ai", "datastructures", "automata", "compression"];

const GRAPH_EXAMPLES = {
  bfs: {
    title: "Breadth-First Search (BFS)",
    algoSlug: "bfs",
    nodes: [
      { id: "1", x: 360, y: 120 },
      { id: "2", x: 220, y: 230 },
      { id: "3", x: 500, y: 230 },
      { id: "4", x: 140, y: 350 },
      { id: "5", x: 300, y: 350 },
      { id: "6", x: 430, y: 350 },
      { id: "7", x: 580, y: 350 },
    ],
    edges: [
      { from: "1", to: "2", weight: null, directed: false },
      { from: "1", to: "3", weight: null, directed: false },
      { from: "2", to: "4", weight: null, directed: false },
      { from: "2", to: "5", weight: null, directed: false },
      { from: "3", to: "6", weight: null, directed: false },
      { from: "3", to: "7", weight: null, directed: false },
      { from: "5", to: "6", weight: null, directed: false },
    ],
  },
  dfs: {
    title: "Depth-First Search (DFS)",
    algoSlug: "dfs",
    nodes: [
      { id: "1", x: 360, y: 110 },
      { id: "2", x: 210, y: 215 },
      { id: "3", x: 510, y: 215 },
      { id: "4", x: 130, y: 335 },
      { id: "5", x: 280, y: 335 },
      { id: "6", x: 460, y: 335 },
      { id: "7", x: 590, y: 335 },
    ],
    edges: [
      { from: "1", to: "2", weight: null, directed: false },
      { from: "1", to: "3", weight: null, directed: false },
      { from: "2", to: "4", weight: null, directed: false },
      { from: "2", to: "5", weight: null, directed: false },
      { from: "3", to: "6", weight: null, directed: false },
      { from: "3", to: "7", weight: null, directed: false },
      { from: "4", to: "5", weight: null, directed: false },
    ],
  },
  dijkstra: {
    title: "Dijkstra's Algorithm",
    algoSlug: "dijkstra",
    nodes: [
      { id: "1", x: 120, y: 250 },
      { id: "2", x: 260, y: 140 },
      { id: "3", x: 440, y: 140 },
      { id: "4", x: 260, y: 360 },
      { id: "5", x: 440, y: 360 },
      { id: "6", x: 590, y: 250 },
    ],
    edges: [
      { from: "1", to: "2", weight: 2, directed: false },
      { from: "1", to: "4", weight: 6, directed: false },
      { from: "2", to: "3", weight: 1, directed: false },
      { from: "2", to: "4", weight: 3, directed: false },
      { from: "3", to: "5", weight: 4, directed: false },
      { from: "3", to: "6", weight: 2, directed: false },
      { from: "4", to: "5", weight: 2, directed: false },
      { from: "5", to: "6", weight: 5, directed: false },
    ],
  },
  bellman_ford: {
    title: "Bellman-Ford Algorithm",
    algoSlug: "bellman_ford",
    nodes: [
      { id: "1", x: 130, y: 250 },
      { id: "2", x: 300, y: 140 },
      { id: "3", x: 300, y: 360 },
      { id: "4", x: 490, y: 250 },
      { id: "5", x: 640, y: 250 },
    ],
    edges: [
      { from: "1", to: "2", weight: 4, directed: true },
      { from: "1", to: "3", weight: 5, directed: true },
      { from: "3", to: "2", weight: -2, directed: true },
      { from: "2", to: "4", weight: 6, directed: true },
      { from: "3", to: "4", weight: 4, directed: true },
      { from: "4", to: "5", weight: -3, directed: true },
      { from: "2", to: "5", weight: 5, directed: true },
    ],
  },
  kruskal: {
    title: "Kruskal's Algorithm (MST)",
    algoSlug: "kruskal",
    nodes: [
      { id: "1", x: 140, y: 250 },
      { id: "2", x: 280, y: 130 },
      { id: "3", x: 460, y: 130 },
      { id: "4", x: 280, y: 370 },
      { id: "5", x: 460, y: 370 },
      { id: "6", x: 600, y: 250 },
    ],
    edges: [
      { from: "1", to: "2", weight: 4, directed: false },
      { from: "1", to: "4", weight: 2, directed: false },
      { from: "2", to: "3", weight: 6, directed: false },
      { from: "2", to: "4", weight: 3, directed: false },
      { from: "2", to: "5", weight: 5, directed: false },
      { from: "3", to: "5", weight: 1, directed: false },
      { from: "3", to: "6", weight: 4, directed: false },
      { from: "4", to: "5", weight: 7, directed: false },
      { from: "5", to: "6", weight: 3, directed: false },
    ],
  },
  prim: {
    title: "Prim's Algorithm (MST)",
    algoSlug: "prim",
    nodes: [
      { id: "1", x: 140, y: 250 },
      { id: "2", x: 280, y: 130 },
      { id: "3", x: 460, y: 130 },
      { id: "4", x: 280, y: 370 },
      { id: "5", x: 460, y: 370 },
      { id: "6", x: 600, y: 250 },
    ],
    edges: [
      { from: "1", to: "2", weight: 3, directed: false },
      { from: "1", to: "4", weight: 1, directed: false },
      { from: "2", to: "3", weight: 5, directed: false },
      { from: "2", to: "4", weight: 4, directed: false },
      { from: "2", to: "5", weight: 2, directed: false },
      { from: "3", to: "5", weight: 6, directed: false },
      { from: "3", to: "6", weight: 2, directed: false },
      { from: "4", to: "5", weight: 7, directed: false },
      { from: "5", to: "6", weight: 3, directed: false },
    ],
  },
  topological_sort: {
    title: "Topological Sort",
    algoSlug: "topological_sort",
    nodes: [
      { id: "1", x: 130, y: 180 },
      { id: "2", x: 130, y: 320 },
      { id: "3", x: 310, y: 140 },
      { id: "4", x: 310, y: 280 },
      { id: "5", x: 490, y: 180 },
      { id: "6", x: 630, y: 260 },
    ],
    edges: [
      { from: "1", to: "3", weight: null, directed: true },
      { from: "1", to: "4", weight: null, directed: true },
      { from: "2", to: "4", weight: null, directed: true },
      { from: "3", to: "5", weight: null, directed: true },
      { from: "4", to: "5", weight: null, directed: true },
      { from: "4", to: "6", weight: null, directed: true },
      { from: "5", to: "6", weight: null, directed: true },
    ],
  },
  bridges: {
    title: "Tarjan's Bridges Algorithm",
    algoSlug: "bridges",
    nodes: [
      { id: "1", x: 120, y: 170 },
      { id: "2", x: 120, y: 330 },
      { id: "3", x: 250, y: 250 },
      { id: "4", x: 390, y: 250 },
      { id: "5", x: 500, y: 170 },
      { id: "6", x: 500, y: 330 },
      { id: "7", x: 640, y: 330 },
    ],
    edges: [
      { from: "1", to: "2", weight: null, directed: false },
      { from: "1", to: "3", weight: null, directed: false },
      { from: "2", to: "3", weight: null, directed: false },
      { from: "3", to: "4", weight: null, directed: false },
      { from: "4", to: "5", weight: null, directed: false },
      { from: "4", to: "6", weight: null, directed: false },
      { from: "5", to: "6", weight: null, directed: false },
      { from: "6", to: "7", weight: null, directed: false },
    ],
  },
  kosaraju: {
    title: "Kosaraju's Algorithm (SCC)",
    algoSlug: "kosaraju",
    nodes: [
      { id: "1", x: 130, y: 170 },
      { id: "2", x: 130, y: 330 },
      { id: "3", x: 270, y: 250 },
      { id: "4", x: 420, y: 180 },
      { id: "5", x: 420, y: 320 },
      { id: "6", x: 590, y: 250 },
    ],
    edges: [
      { from: "1", to: "2", weight: null, directed: true },
      { from: "2", to: "3", weight: null, directed: true },
      { from: "3", to: "1", weight: null, directed: true },
      { from: "3", to: "4", weight: null, directed: true },
      { from: "4", to: "5", weight: null, directed: true },
      { from: "5", to: "4", weight: null, directed: true },
      { from: "5", to: "6", weight: null, directed: true },
    ],
  },
  connected_components: {
    title: "Connected Components",
    algoSlug: "connected_components",
    nodes: [
      { id: "1", x: 130, y: 190 },
      { id: "2", x: 230, y: 150 },
      { id: "3", x: 210, y: 290 },
      { id: "4", x: 380, y: 190 },
      { id: "5", x: 380, y: 330 },
      { id: "6", x: 540, y: 210 },
      { id: "7", x: 630, y: 300 },
    ],
    edges: [
      { from: "1", to: "2", weight: null, directed: false },
      { from: "2", to: "3", weight: null, directed: false },
      { from: "1", to: "3", weight: null, directed: false },
      { from: "4", to: "5", weight: null, directed: false },
      { from: "6", to: "7", weight: null, directed: false },
    ],
  },
  cycle_detection: {
    title: "Cycle Detection",
    algoSlug: "cycle_detection",
    nodes: [
      { id: "1", x: 140, y: 250 },
      { id: "2", x: 270, y: 150 },
      { id: "3", x: 430, y: 150 },
      { id: "4", x: 430, y: 330 },
      { id: "5", x: 270, y: 330 },
      { id: "6", x: 590, y: 240 },
    ],
    edges: [
      { from: "1", to: "2", weight: null, directed: false },
      { from: "2", to: "3", weight: null, directed: false },
      { from: "3", to: "4", weight: null, directed: false },
      { from: "4", to: "5", weight: null, directed: false },
      { from: "5", to: "2", weight: null, directed: false },
      { from: "3", to: "6", weight: null, directed: false },
    ],
  },
  bipartite: {
    title: "Bipartite Graph Check",
    algoSlug: "bipartite",
    nodes: [
      { id: "1", x: 190, y: 150 },
      { id: "2", x: 360, y: 150 },
      { id: "3", x: 530, y: 150 },
      { id: "4", x: 190, y: 340 },
      { id: "5", x: 360, y: 340 },
      { id: "6", x: 530, y: 340 },
    ],
    edges: [
      { from: "1", to: "4", weight: null, directed: false },
      { from: "1", to: "5", weight: null, directed: false },
      { from: "2", to: "4", weight: null, directed: false },
      { from: "2", to: "6", weight: null, directed: false },
      { from: "3", to: "5", weight: null, directed: false },
      { from: "3", to: "6", weight: null, directed: false },
    ],
  },
  greedy_coloring: {
    title: "Greedy Graph Coloring",
    algoSlug: "greedy_coloring",
    nodes: [
      { id: "1", x: 360, y: 120 },
      { id: "2", x: 210, y: 215 },
      { id: "3", x: 510, y: 215 },
      { id: "4", x: 260, y: 360 },
      { id: "5", x: 460, y: 360 },
      { id: "6", x: 360, y: 255 },
    ],
    edges: [
      { from: "1", to: "2", weight: null, directed: false },
      { from: "1", to: "3", weight: null, directed: false },
      { from: "1", to: "6", weight: null, directed: false },
      { from: "2", to: "4", weight: null, directed: false },
      { from: "2", to: "6", weight: null, directed: false },
      { from: "3", to: "5", weight: null, directed: false },
      { from: "3", to: "6", weight: null, directed: false },
      { from: "4", to: "5", weight: null, directed: false },
      { from: "4", to: "6", weight: null, directed: false },
      { from: "5", to: "6", weight: null, directed: false },
    ],
  },
};

const DS_EXAMPLE_SET = new Set([
  "bst",
  "heap",
  "array",
  "bubble-sort",
  "insertion-sort",
  "quick-sort",
  "merge-sort",
  "linkedlist",
]);

function computeNextNodeId(nodes) {
  const numericIds = nodes
    .map((n) => parseInt(String(n.id).replace(/\D+/g, ""), 10))
    .filter((id) => !Number.isNaN(id));
  return (numericIds.length > 0 ? Math.max(...numericIds) : nodes.length) + 1;
}

export function readSavedGraphDraft() {
  try {
    const raw = localStorage.getItem(GRAPH_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.nodes) || parsed.nodes.length === 0) {
      return null;
    }
    const edges = Array.isArray(parsed.edges) ? parsed.edges : [];
    const nodeIdCounter = parsed.nodeIdCounter || computeNextNodeId(parsed.nodes);
    return { nodes: parsed.nodes, edges, nodeIdCounter };
  } catch {
    return null;
  }
}

function applyGraphData(editor, data) {
  if (!editor || typeof editor.setGraphData !== "function") return;
  const nodes = data.nodes || [];
  const edges = data.edges || [];
  const nodeIdCounter = data.nodeIdCounter || computeNextNodeId(nodes);
  editor.setGraphData({ nodes, edges, nodeIdCounter });
  requestAnimationFrame(() => editor.fitToView?.(40, false));
}

function promptReplaceGraph(exampleTitle) {
  const modal = document.getElementById("example-confirm-modal");
  const titleEl = document.getElementById("example-confirm-title");
  const msgEl = document.getElementById("example-confirm-message");
  const btnReplace = document.getElementById("example-confirm-replace");
  const btnKeep = document.getElementById("example-confirm-keep");
  const btnClose = document.getElementById("btn-close-example-confirm");

  if (!modal || !btnReplace || !btnKeep) {
    return Promise.resolve(
      window.confirm(
        `You already have a graph on the canvas.\nReplace it with the ${exampleTitle} example?`
      )
    );
  }

  if (titleEl) {
    titleEl.innerHTML =
      '<i class="fa-solid fa-triangle-exclamation" style="color: #f59e0b"></i> Replace current graph?';
  }
  if (msgEl) {
    msgEl.textContent = `You already have a graph on the canvas. Do you want to replace it with the ${exampleTitle} example or keep your current work?`;
  }

  modal.style.display = "flex";

  return new Promise((resolve) => {
    const cleanup = () => {
      modal.style.display = "none";
      btnReplace.removeEventListener("click", onReplace);
      btnKeep.removeEventListener("click", onKeep);
      if (btnClose) btnClose.removeEventListener("click", onKeep);
      modal.removeEventListener("mousedown", onBackdrop);
      document.removeEventListener("keydown", onKeydown);
    };

    const onReplace = () => {
      cleanup();
      resolve(true);
    };
    const onKeep = () => {
      cleanup();
      resolve(false);
    };
    const onBackdrop = (e) => {
      if (e.target === modal) onKeep();
    };
    const onKeydown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onKeep();
      }
    };

    btnReplace.addEventListener("click", onReplace);
    btnKeep.addEventListener("click", onKeep);
    if (btnClose) btnClose.addEventListener("click", onKeep);
    modal.addEventListener("mousedown", onBackdrop);
    document.addEventListener("keydown", onKeydown);
  });
}

function cleanExampleQueryParam() {
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has("example")) {
      url.searchParams.delete("example");
      window.history.replaceState({}, "", url.toString());
    }
  } catch {
    // Ignore history API errors
  }
}

function restoreDraftSilently(graphEditor, existingDraft, shouldFit = false) {
  if (!graphEditor) return;
  if (existingDraft) {
    graphEditor.setGraphData(existingDraft);
    if (shouldFit) {
      requestAnimationFrame(() => graphEditor.fitToView?.(40, true));
    }
  }
  graphEditor.isDraftPersistenceReady = true;
}

export function handleAppStartupParams({ requestedMode, requestedExample } = {}) {
  const graphEditor = window.AppRegistry?.get("graphs") || null;
  const existingDraft = readSavedGraphDraft();
  const example = requestedExample ? String(requestedExample).trim() : "";

  if (example) {
    cleanExampleQueryParam();
  }

  // 1. Graph algorithm example
  if (example && GRAPH_EXAMPLES[example]) {
    const spec = GRAPH_EXAMPLES[example];
    window.switchGlobalMode?.("graphs");

    if (existingDraft) {
      restoreDraftSilently(graphEditor, existingDraft, true);
      setTimeout(async () => {
        const shouldReplace = await promptReplaceGraph(spec.title);
        if (shouldReplace && graphEditor) {
          applyGraphData(graphEditor, {
            nodes: spec.nodes.map((n) => ({ ...n })),
            edges: spec.edges.map((e) => ({ ...e })),
          });
          graphEditor.persistDraft();
        }
        loadAlgorithm(spec.algoSlug);
      }, 60);
    } else if (graphEditor) {
      graphEditor.isDraftPersistenceReady = true;
      setTimeout(() => {
        applyGraphData(graphEditor, {
          nodes: spec.nodes.map((n) => ({ ...n })),
          edges: spec.edges.map((e) => ({ ...e })),
        });
        graphEditor.persistDraft();
        loadAlgorithm(spec.algoSlug);
      }, 50);
    } else {
      loadAlgorithm(spec.algoSlug);
    }
    return;
  }

  // 2. Data Structures example
  if (example && DS_EXAMPLE_SET.has(example)) {
    restoreDraftSilently(graphEditor, existingDraft, false);
    window.switchGlobalMode?.("datastructures");

    setTimeout(() => {
      if (example === "bst") {
        selectDataStructure("bst");
      } else if (example === "heap") {
        selectDataStructure("heap");
        handleDynamicBulkInsert();
      } else if (example === "linkedlist") {
        selectDataStructure("ll");
        populateExampleLL([10, 25, 40, 55]);
      } else {
        selectDataStructure("array");
      }
    }, 60);
    return;
  }

  // 3. Compression (Huffman) example
  if (example === "huffman") {
    restoreDraftSilently(graphEditor, existingDraft, false);
    window.switchGlobalMode?.("compression");

    const textInput = document.getElementById("compression-text-input");
    if (textInput) textInput.value = "ABRACADABRA";
    const compressionEditor = window.AppRegistry?.get("compression");
    compressionEditor?.showStatusMessage?.(
      "Example text loaded. Click 'Build Huffman Tree' to visualize.",
      false
    );
    return;
  }

  // 4. Normal startup (no ?example= param)
  const defaultMode = ALLOWED_MODES.includes(requestedMode) ? requestedMode : "graphs";
  restoreDraftSilently(graphEditor, existingDraft, defaultMode === "graphs");

  if (defaultMode !== "graphs") {
    window.switchGlobalMode?.(defaultMode);
  } else if (graphEditor) {
    window.activeEditor = graphEditor;
    window.activeEditorType = defaultMode;
  }
}
