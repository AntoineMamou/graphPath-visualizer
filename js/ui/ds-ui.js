// ==========================================
// GESTION UI DES STRUCTURES DE DONNÉES
// ==========================================

import {
  insertNode,
  deleteNode,
  clearDataStructure,
  searchNode,
  generateRandomBST,
  findBSTMin,
  findBSTMax,
  traverseBST,
  renderBST,
  setBSTPlayerActive,
} from "../features/datastructures/bst.js";
import {
  insertHeapNode,
  deleteHeapNode,
  searchHeapNode,
  generateRandomHeap,
  toggleHeapType as heapToggleType,
  clearHeapDataStructure,
  renderHeap,
  setHeapPlayerActive,
} from "../features/datastructures/heap.js";
import {
  appendLLNode,
  deleteLLNode,
  clearLLDataStructure,
  renderLL,
} from "../features/datastructures/linkedlist.js";
import {
  appendDLLNode,
  deleteDLLNode,
  clearDLLDataStructure,
  renderDLL,
} from "../features/datastructures/doublylinkedlist.js";
import {
  generateRandomArray,
  clearArrayDataStructure,
  setArrayPlayerActive,
} from "../features/datastructures/array.js";

const DS_META = {
  bst: {
    title: "Binary Search Tree",
    subtitle: "Ordered binary tree with fast lookup",
    emptyHint: "Insert a value or click Random to build the tree.",
  },
  heap: {
    title: "Binary Heap",
    subtitle: "Complete binary tree with heap ordering",
    emptyHint: "Insert a value or click Random to build the heap.",
  },
  array: {
    title: "Array & Sorting",
    subtitle: "Visualize step-by-step comparison sorting",
    emptyHint: "Generate a random array to start sorting.",
  },
  ll: {
    title: "Singly Linked List",
    subtitle: "Sequential nodes linked by next pointers",
    emptyHint: "Enter a value and click Insert to create nodes.",
  },
  dll: {
    title: "Doubly Linked List",
    subtitle: "Bidirectional nodes with prev and next links",
    emptyHint: "Enter a value and click Insert to create nodes.",
  },
};

const DS_ACTIONS = {
  bst: {
    insert: async () => await insertNode(),
    delete: async () => await deleteNode(),
    clear: async () => await clearDataStructure(),
    search: async () => await searchNode(),
    bulk: async () => await generateRandomBST(),
    min: async () => await findBSTMin(),
    max: async () => await findBSTMax(),
    traverse: async (type) => await traverseBST(type),
    theory: "bst",
  },
  heap: {
    insert: async () => await insertHeapNode(),
    delete: async () => await deleteHeapNode(),
    clear: async () => await clearHeapDataStructure(),
    search: async () => await searchHeapNode(),
    bulk: async () => await generateRandomHeap(),
    theory: "heap",
  },
  ll: {
    insert: async () => await appendLLNode(),
    delete: async () => await deleteLLNode(),
    clear: async () => await clearLLDataStructure(),
    theory: "linkedlist",
  },
  dll: {
    insert: async () => await appendDLLNode(),
    delete: async () => await deleteDLLNode(),
    clear: async () => await clearDLLDataStructure(),
    theory: "linkedlist",
  },
  array: {
    clear: async () => await clearArrayDataStructure(),
    bulk: async () => await generateRandomArray(),
    theory: "array",
  },
};

function resetDockedHudStatus() {
  const bstLog = document.getElementById("bst-log-display");
  if (bstLog) {
    bstLog.textContent = "Ready";
    bstLog.title = "";
  }
  const arrayLog = document.getElementById("array-log-display");
  if (arrayLog) {
    arrayLog.textContent = "Ready";
    arrayLog.title = "";
  }
}

export function selectDataStructure(type) {
  if (!type || !DS_META[type]) return;

  const isArray = type === "array";
  const hasSearchAndRandom = type === "bst" || type === "heap";

  const selector = document.getElementById("ds-selector");
  if (selector) selector.value = type;

  // 1. Synchroniser les titres

  const meta = DS_META[type];
  const titleEl = document.getElementById("ds-canvas-title");
  const subtitleEl = document.getElementById("ds-subtitle");
  if (titleEl) titleEl.textContent = meta.title;
  if (subtitleEl) subtitleEl.textContent = meta.subtitle;

  // 2. Désactiver tous les lecteurs et nettoyer les résidus visuels
  setBSTPlayerActive(false);
  setHeapPlayerActive(false);
  setArrayPlayerActive(false);

  const viewport = document.getElementById("ds-viewport");
  const domCanvas = document.getElementById("ds-dom-canvas");
  const svgCanvas = document.getElementById("ds-svg-canvas");
  const infoPanel = document.getElementById("ds-info-panel");
  const statusBar = document.getElementById("ds-status-bar");
  const traversalOutput = document.getElementById("ds-traversal-output");
  const placeholder = document.getElementById("ds-placeholder-text");

  if (viewport) viewport.innerHTML = "";
  if (domCanvas) domCanvas.innerHTML = "";
  if (infoPanel) infoPanel.innerHTML = "";
  if (statusBar) {
    statusBar.style.display = "none";
    statusBar.className = "";
  }
  if (traversalOutput) {
    traversalOutput.style.display = "none";
    traversalOutput.innerHTML = "";
  }
  resetDockedHudStatus();

  if (svgCanvas) svgCanvas.style.display = isArray ? "none" : "block";
  if (domCanvas) domCanvas.style.display = isArray ? "block" : "none";
  if (placeholder) {
    placeholder.textContent = meta.emptyHint;
    placeholder.style.display = "none";
  }

  const theoryBtn = document.getElementById("btn-ds-theory");
  if (theoryBtn) theoryBtn.style.display = "inline-flex";

  // 3. Basculer les sections de la barre latérale selon la structure
  const heapControls = document.getElementById("heap-mode-controls");
  const nodeSection = document.getElementById("ds-node-section");
  const searchRandomRow = document.getElementById("ds-search-random-row");
  const dataSetupControls = document.getElementById("data-setup-controls");
  const bstAlgoSection = document.getElementById("ds-bst-algo-section");
  const sortingControls = document.getElementById("ds-sorting-controls");

  if (heapControls) heapControls.style.display = type === "heap" ? "grid" : "none";
  if (nodeSection) nodeSection.style.display = isArray ? "none" : "flex";
  if (searchRandomRow) searchRandomRow.style.display = hasSearchAndRandom ? "grid" : "none";
  if (dataSetupControls) dataSetupControls.style.display = isArray ? "flex" : "none";
  if (bstAlgoSection) bstAlgoSection.style.display = type === "bst" ? "flex" : "none";
  if (sortingControls) sortingControls.style.display = isArray ? "flex" : "none";

  // 4. Afficher la bonne carte guide
  Object.keys(DS_META).forEach((key) => {
    const guide = document.getElementById(`ds-guide-${key}`);
    if (guide) guide.style.display = key === type ? "block" : "none";
  });

  // 5. Activer le lecteur et déclencher le rendu initial
  if (type === "bst") {
    setBSTPlayerActive(true);
    renderBST();
  } else if (type === "heap") {
    setHeapPlayerActive(true);
    renderHeap();
  } else if (type === "ll") {
    renderLL();
  } else if (type === "dll") {
    renderDLL();
  } else if (isArray) {
    setArrayPlayerActive(true);
    handleDynamicBulkInsert();
  }
}

export function refreshActiveDataStructure() {
  const type = document.getElementById("ds-selector")?.value;
  if (type === "bst") renderBST();
  else if (type === "heap") renderHeap();
  else if (type === "ll") renderLL();
  else if (type === "dll") renderDLL();
}

export function toggleHeapType(type) {
  heapToggleType(type);

  const isMax = type === "max";
  document.getElementById("btn-heap-max")?.classList.toggle("active", isMax);
  document.getElementById("btn-heap-min")?.classList.toggle("active", !isMax);
}

// --- DISPATCHERS ---

async function executeDSAction(actionName, ...args) {
  const ds = document.getElementById("ds-selector")?.value;
  if (DS_ACTIONS[ds] && DS_ACTIONS[ds][actionName]) {
    await DS_ACTIONS[ds][actionName](...args);
  }
}

export async function handleDynamicInsert() {
  await executeDSAction("insert");
}
export async function handleDynamicDelete() {
  await executeDSAction("delete");
}
export async function handleDynamicClear() {
  await executeDSAction("clear");
}
export async function handleDynamicSearch() {
  await executeDSAction("search");
}
export async function handleDynamicBulkInsert() {
  await executeDSAction("bulk");
}
export async function handleDynamicFindMin() {
  await executeDSAction("min");
}
export async function handleDynamicFindMax() {
  await executeDSAction("max");
}
export async function handleDynamicTraverse(type) {
  await executeDSAction("traverse", type);
}
export async function handleSelectedTraversal() {
  const traversalType = document.getElementById("ds-traversal-select")?.value || "inorder";
  await handleDynamicTraverse(traversalType);
}

export function openDSTheory() {
  const ds = document.getElementById("ds-selector")?.value;
  if (DS_ACTIONS[ds] && DS_ACTIONS[ds].theory) {
    window.openTheory(DS_ACTIONS[ds].theory);
  }
}

export function openHuffmanTheory() {
  window.openTheory("huffman");
}

document.addEventListener("DOMContentLoaded", () => {
  const input = document.getElementById("ds-value-input");
  if (input) {
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleDynamicInsert();
      }
    });
  }

  const initialType = document.getElementById("ds-selector")?.value || "bst";
  selectDataStructure(initialType);
});

window.selectDataStructure = selectDataStructure;
window.refreshActiveDataStructure = refreshActiveDataStructure;
window.toggleHeapType = toggleHeapType;
window.handleDynamicInsert = handleDynamicInsert;
window.handleDynamicDelete = handleDynamicDelete;
window.handleDynamicClear = handleDynamicClear;
window.handleDynamicSearch = handleDynamicSearch;
window.handleDynamicBulkInsert = handleDynamicBulkInsert;
window.handleDynamicFindMin = handleDynamicFindMin;
window.handleDynamicFindMax = handleDynamicFindMax;
window.handleDynamicTraverse = handleDynamicTraverse;
window.handleSelectedTraversal = handleSelectedTraversal;
window.openDSTheory = openDSTheory;
window.openHuffmanTheory = openHuffmanTheory;
