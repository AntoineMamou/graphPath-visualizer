import { closeAllDropdowns } from "./ui-controls.js";

const CATEGORIES = [
  { id: "all", label: "All" },
  { id: "traversal", label: "Traversal" },
  { id: "pathfinding", label: "Pathfinding & MST" },
  { id: "analysis", label: "Analysis" },
  { id: "coloring", label: "Coloring" },
];

export const GRAPH_ALGORITHMS = [
  {
    id: "bfs",
    name: "Breadth-First Search (BFS)",
    category: "traversal",
    icon: "fa-water",
    complexity: "O(V + E)",
    description: "Explores vertices level by level using a queue.",
    keywords: "bfs breadth first queue shortest unweighted level",
  },
  {
    id: "dfs",
    name: "Depth-First Search (DFS)",
    category: "traversal",
    icon: "fa-arrow-down-up-across-line",
    complexity: "O(V + E)",
    description: "Explores each branch as deep as possible before backtracking.",
    keywords: "dfs depth first stack recursion backtrack",
  },
  {
    id: "dijkstra",
    name: "Dijkstra",
    category: "pathfinding",
    icon: "fa-route",
    complexity: "O(E log V)",
    description: "Shortest path from a source with non-negative edge weights.",
    keywords: "dijkstra shortest path greedy priority queue weighted",
  },
  {
    id: "bellman_ford",
    name: "Bellman-Ford",
    category: "pathfinding",
    icon: "fa-truck-fast",
    complexity: "O(V · E)",
    description: "Shortest paths supporting negative weights and cycle detection.",
    keywords: "bellman ford shortest path negative weight cycle relax",
  },
  {
    id: "kruskal",
    name: "Kruskal's MST",
    category: "pathfinding",
    icon: "fa-network-wired",
    complexity: "O(E log E)",
    description: "Builds a minimum spanning tree by sorting edges with Union-Find.",
    keywords: "kruskal mst minimum spanning tree union find greedy",
  },
  {
    id: "prim",
    name: "Prim's MST",
    category: "pathfinding",
    icon: "fa-tree",
    complexity: "O(E log V)",
    description: "Grows a minimum spanning tree from a start vertex via cut edges.",
    keywords: "prim mst minimum spanning tree greedy cut",
  },
  {
    id: "topological_sort",
    name: "Topological Sort (Kahn)",
    category: "analysis",
    icon: "fa-arrow-down-1-9",
    complexity: "O(V + E)",
    description: "Linear ordering of a DAG based on vertex in-degrees.",
    keywords: "topological sort kahn dag ordering dependency cycle",
  },
  {
    id: "bridges",
    name: "Tarjan's Bridges",
    category: "analysis",
    icon: "fa-bridge",
    complexity: "O(V + E)",
    description: "Finds critical cut-edges whose removal disconnects the graph.",
    keywords: "tarjan bridges cut edge vulnerability dfs low disc",
  },
  {
    id: "cycle_detection",
    name: "Cycle Detection",
    category: "analysis",
    icon: "fa-rotate-left",
    complexity: "O(V + E)",
    description: "Checks whether the graph contains any cycle using DFS.",
    keywords: "cycle detection loop back edge dfs",
  },
  {
    id: "connected_components",
    name: "Connected Components",
    category: "analysis",
    icon: "fa-earth-europe",
    complexity: "O(V + E)",
    description: "Groups reachable vertices into separate connected clusters.",
    keywords: "connected components cluster island subgraph",
  },
  {
    id: "kosaraju",
    name: "Kosaraju (SCC)",
    category: "analysis",
    icon: "fa-arrows-spin",
    complexity: "O(V + E)",
    description: "Finds strongly connected components in a directed graph.",
    keywords: "kosaraju scc strongly connected components directed transpose",
  },
  {
    id: "bipartite",
    name: "Bipartite Check",
    category: "coloring",
    icon: "fa-palette",
    complexity: "O(V + E)",
    description: "Tests whether vertices can be 2-colored with no conflicts.",
    keywords: "bipartite two color 2-coloring conflict check",
  },
  {
    id: "greedy_coloring",
    name: "Greedy Coloring",
    category: "coloring",
    icon: "fa-fill-drip",
    complexity: "O(V² + E)",
    description: "Assigns the smallest available color to each vertex sequentially.",
    keywords: "greedy coloring graph chromatic conflict",
  },
];

let activeCategory = "all";
let searchQuery = "";
let initialized = false;

function matchesFilter(algo) {
  const inCategory = activeCategory === "all" || algo.category === activeCategory;
  if (!inCategory) return false;

  const q = searchQuery.trim().toLowerCase();
  if (!q) return true;

  const haystack = `${algo.name} ${algo.description} ${algo.keywords}`.toLowerCase();
  return haystack.includes(q);
}

function renderCategoryPills() {
  const container = document.getElementById("algo-category-pills");
  if (!container) return;

  container.innerHTML = "";
  CATEGORIES.forEach((cat) => {
    const count =
      cat.id === "all"
        ? GRAPH_ALGORITHMS.length
        : GRAPH_ALGORITHMS.filter((a) => a.category === cat.id).length;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `algo-cat-pill${activeCategory === cat.id ? " active" : ""}`;
    btn.dataset.category = cat.id;
    btn.textContent = `${cat.label} (${count})`;
    btn.addEventListener("click", () => {
      activeCategory = cat.id;
      renderCategoryPills();
      renderAlgoGrid();
    });
    container.appendChild(btn);
  });
}

function renderAlgoGrid() {
  const grid = document.getElementById("algo-picker-grid");
  if (!grid) return;

  const filtered = GRAPH_ALGORITHMS.filter(matchesFilter);
  grid.innerHTML = "";

  if (filtered.length === 0) {
    const empty = document.createElement("div");
    empty.className = "algo-picker-empty";
    empty.innerHTML =
      '<i class="fa-solid fa-magnifying-glass"></i> No algorithm matches your search.';
    grid.appendChild(empty);
    return;
  }

  filtered.forEach((algo) => {
    const card = document.createElement("div");
    card.className = "algo-card";
    card.dataset.algoId = algo.id;

    card.innerHTML = `
      <div class="algo-card-head">
        <div class="algo-card-title-wrap">
          <span class="algo-card-icon"><i class="fa-solid ${algo.icon}"></i></span>
          <span class="algo-card-title">${algo.name}</span>
        </div>
        <span class="algo-card-complexity">${algo.complexity}</span>
      </div>
      <p class="algo-card-desc">${algo.description}</p>
      <div class="algo-card-actions">
        <button type="button" class="algo-card-btn algo-card-btn-run" data-action="run">
          <i class="fa-solid fa-play"></i> Run
        </button>
        <button type="button" class="algo-card-btn" data-action="code">
          <i class="fa-solid fa-file-code"></i> Code
        </button>
        <button type="button" class="algo-card-btn" data-action="theory">
          <i class="fa-solid fa-book-open"></i> Theory
        </button>
      </div>
    `;

    card.querySelector('[data-action="run"]').addEventListener("click", () => {
      closeAlgoPickerModal();
      window.runDirectly?.(algo.id);
    });
    card.querySelector('[data-action="code"]').addEventListener("click", () => {
      closeAlgoPickerModal();
      window.loadAlgorithm?.(algo.id);
    });
    card.querySelector('[data-action="theory"]').addEventListener("click", () => {
      closeAlgoPickerModal();
      window.openTheory?.(algo.id);
    });

    grid.appendChild(card);
  });
}

function initAlgoPicker() {
  if (initialized) return;
  const modal = document.getElementById("algo-picker-modal");
  const searchInput = document.getElementById("algo-search-input");
  const clearBtn = document.getElementById("algo-search-clear");
  if (!modal) return;

  initialized = true;

  renderCategoryPills();
  renderAlgoGrid();

  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      searchQuery = e.target.value;
      if (clearBtn) clearBtn.style.display = searchQuery ? "inline-flex" : "none";
      renderAlgoGrid();
    });
  }

  if (clearBtn && searchInput) {
    clearBtn.addEventListener("click", () => {
      searchQuery = "";
      searchInput.value = "";
      clearBtn.style.display = "none";
      renderAlgoGrid();
      searchInput.focus();
    });
  }

  modal.addEventListener("mousedown", (e) => {
    if (e.target === modal) closeAlgoPickerModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.style.display === "flex") {
      closeAlgoPickerModal();
    }
  });
}

export function openAlgoPickerModal() {
  initAlgoPicker();
  closeAllDropdowns?.();

  const modal = document.getElementById("algo-picker-modal");
  if (!modal) return;

  modal.style.display = "flex";
  renderCategoryPills();
  renderAlgoGrid();

  const searchInput = document.getElementById("algo-search-input");
  if (searchInput) {
    setTimeout(() => searchInput.focus(), 20);
  }
}

export function closeAlgoPickerModal() {
  const modal = document.getElementById("algo-picker-modal");
  if (modal) modal.style.display = "none";
}

document.addEventListener("DOMContentLoaded", initAlgoPicker);

window.openAlgoPickerModal = openAlgoPickerModal;
window.closeAlgoPickerModal = closeAlgoPickerModal;
