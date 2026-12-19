// ==========================================
// LIVE ALGORITHM STATE INSPECTOR (Graphs)
// ==========================================

const naturalCompare = (a, b) => {
  const numA = Number(a);
  const numB = Number(b);
  if (!Number.isNaN(numA) && !Number.isNaN(numB)) return numA - numB;
  return String(a).localeCompare(String(b));
};

function createElement(tag, className, textContent = null) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (textContent !== null && textContent !== undefined) el.textContent = String(textContent);
  return el;
}

function buildChipSection(label, items, highlightIndex = -1, emptyText = "empty") {
  const section = createElement("div", "si-section");
  const labelRow = createElement("div", "si-label-row");
  labelRow.appendChild(createElement("span", "si-label", label));
  labelRow.appendChild(createElement("span", "si-count", String(items.length)));
  section.appendChild(labelRow);

  if (!items.length) {
    section.appendChild(createElement("div", "si-empty", emptyText));
    return section;
  }

  const chips = createElement("div", "si-chips");
  items.slice(0, 18).forEach((item, idx) => {
    const text = Array.isArray(item) ? item.join(":") : String(item);
    const chip = createElement(
      "span",
      idx === highlightIndex ? "si-chip is-highlight" : "si-chip",
      text
    );
    chips.appendChild(chip);
  });
  if (items.length > 18) {
    chips.appendChild(createElement("span", "si-chip si-chip-more", `+${items.length - 18}`));
  }
  section.appendChild(chips);
  return section;
}

function buildDistancesSection(distancesObj) {
  const entries = Object.entries(distancesObj).sort(([a], [b]) => naturalCompare(a, b));
  if (!entries.length) return null;

  const section = createElement("div", "si-section");
  const labelRow = createElement("div", "si-label-row");
  labelRow.appendChild(createElement("span", "si-label", "Distances"));
  labelRow.appendChild(createElement("span", "si-count", String(entries.length)));
  section.appendChild(labelRow);

  const grid = createElement("div", "si-dist-grid");
  entries.slice(0, 16).forEach(([nodeId, dist]) => {
    const isInf = dist === "∞" || dist === "inf" || dist === null;
    const item = createElement("div", isInf ? "si-dist-item is-inf" : "si-dist-item");
    item.appendChild(createElement("span", "si-dist-node", nodeId));
    item.appendChild(createElement("span", "si-dist-val", isInf ? "∞" : String(dist)));
    grid.appendChild(item);
  });
  section.appendChild(grid);
  return section;
}

function buildMstSection(mstWeight, mstEdges) {
  const section = createElement("div", "si-section");
  const pill = createElement("div", "si-metric-pill");
  pill.appendChild(createElement("span", "si-label", "MST Weight"));
  pill.appendChild(createElement("strong", "si-metric-value", String(mstWeight)));
  section.appendChild(pill);

  if (Array.isArray(mstEdges) && mstEdges.length > 0) {
    const chips = createElement("div", "si-chips");
    mstEdges.slice(0, 12).forEach((edge) => {
      const label =
        Array.isArray(edge) && edge.length >= 2 ? `${edge[0]}-${edge[1]}` : String(edge);
      chips.appendChild(createElement("span", "si-chip", label));
    });
    section.appendChild(chips);
  }
  return section;
}

function buildPriorityQueueSection(pq) {
  const sorted = [...pq]
    .filter((entry) => Array.isArray(entry) && entry.length >= 2)
    .sort((a, b) => Number(a[0]) - Number(b[0]));

  const section = createElement("div", "si-section");
  const labelRow = createElement("div", "si-label-row");
  labelRow.appendChild(createElement("span", "si-label", "Priority Queue"));
  labelRow.appendChild(createElement("span", "si-count", String(sorted.length)));
  section.appendChild(labelRow);

  if (!sorted.length) {
    section.appendChild(createElement("div", "si-empty", "empty"));
    return section;
  }

  const chips = createElement("div", "si-chips");
  sorted.slice(0, 5).forEach(([dist, node], idx) => {
    const chip = createElement(
      "span",
      idx === 0 ? "si-chip is-highlight" : "si-chip",
      `${node} (${dist})`
    );
    chips.appendChild(chip);
  });
  if (sorted.length > 5) {
    chips.appendChild(createElement("span", "si-chip si-chip-more", `+${sorted.length - 5}`));
  }
  section.appendChild(chips);
  return section;
}

export function hideStateInspector() {
  const panel = document.getElementById("algo-state-inspector");
  const body = document.getElementById("algo-state-inspector-body");
  if (panel) panel.style.display = "none";
  if (body) body.innerHTML = "";
}

export function updateStateInspector(variables) {
  const panel = document.getElementById("algo-state-inspector");
  const body = document.getElementById("algo-state-inspector-body");
  if (!panel || !body) return;

  if (!variables || typeof variables !== "object") {
    hideStateInspector();
    return;
  }

  const sections = [];

  // 1. Queue (FIFO) — BFS / Kahn's Topological Sort
  if (Array.isArray(variables.queue)) {
    sections.push(buildChipSection("Queue (FIFO)", variables.queue, 0));
  }

  // 2. Stack (LIFO) — explicit stack or recursive DFS call stack
  if (Array.isArray(variables.stack)) {
    sections.push(
      buildChipSection("Stack (LIFO)", variables.stack, variables.stack.length - 1)
    );
  } else if (Array.isArray(variables.call_stack)) {
    sections.push(
      buildChipSection(
        "Call Stack (LIFO)",
        variables.call_stack,
        variables.call_stack.length - 1
      )
    );
  }

  // 3. Distances — Dijkstra / Bellman-Ford
  const distObj =
    variables.distances && typeof variables.distances === "object" && !Array.isArray(variables.distances)
      ? variables.distances
      : variables.dist && typeof variables.dist === "object" && !Array.isArray(variables.dist)
        ? variables.dist
        : null;
  if (distObj) {
    const distSection = buildDistancesSection(distObj);
    if (distSection) sections.push(distSection);
  }

  // 4. Priority Queue — Dijkstra
  if (Array.isArray(variables.pq)) {
    sections.push(buildPriorityQueueSection(variables.pq));
  }

  // 5. MST Weight — Kruskal / Prim
  if (typeof variables.mst_weight === "number") {
    sections.push(buildMstSection(variables.mst_weight, variables.mst_edges));
  }

  // 6. Order / Bridges / SCCs
  if (Array.isArray(variables.order)) {
    sections.push(buildChipSection("Order", variables.order, variables.order.length - 1));
  }
  if (Array.isArray(variables.bridges)) {
    const bridgeLabels = variables.bridges.map((b) =>
      Array.isArray(b) && b.length >= 2 ? `${b[0]}-${b[1]}` : String(b)
    );
    sections.push(buildChipSection("Bridges", bridgeLabels, -1, "none yet"));
  }
  if (Array.isArray(variables.sccs)) {
    const sccLabels = variables.sccs.map((g) => (Array.isArray(g) ? `{${g.join(",")}}` : String(g)));
    sections.push(buildChipSection("SCCs", sccLabels, -1, "none yet"));
  }

  // 7. Visited (shown when no Distances/MST already dominates the card)
  const hasHeavySection = Boolean(distObj) || typeof variables.mst_weight === "number";
  if (Array.isArray(variables.visited) && !hasHeavySection) {
    sections.push(
      buildChipSection("Visited", variables.visited, variables.visited.length - 1, "none")
    );
  }

  if (sections.length === 0) {
    hideStateInspector();
    return;
  }

  body.innerHTML = "";
  sections.forEach((sec) => body.appendChild(sec));
  panel.style.display = "flex";
}

export function initStateInspector() {
  const panel = document.getElementById("algo-state-inspector");
  const toggleBtn = document.getElementById("btn-toggle-state-inspector");
  if (!panel) return;

  const stop = (e) => e.stopPropagation();
  ["mousedown", "mouseup", "click", "dblclick", "wheel"].forEach((evt) => {
    panel.addEventListener(evt, stop);
  });

  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      const collapsed = panel.classList.toggle("is-collapsed");
      toggleBtn.title = collapsed ? "Expand State Inspector" : "Collapse State Inspector";
      toggleBtn.setAttribute("aria-expanded", String(!collapsed));
      const icon = toggleBtn.querySelector("i");
      if (icon) {
        icon.className = collapsed ? "fa-solid fa-chevron-down" : "fa-solid fa-chevron-up";
      }
    });
  }
}

document.addEventListener("DOMContentLoaded", initStateInspector);

window.updateStateInspector = updateStateInspector;
window.hideStateInspector = hideStateInspector;
