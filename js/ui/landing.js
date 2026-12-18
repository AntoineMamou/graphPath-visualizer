const DEMO_NODES = [
  { id: "1", x: 95, y: 125 },
  { id: "2", x: 205, y: 65 },
  { id: "3", x: 205, y: 185 },
  { id: "4", x: 335, y: 50 },
  { id: "5", x: 335, y: 125 },
  { id: "6", x: 335, y: 200 },
];

const DEMO_EDGES = [
  { from: "1", to: "2", weight: 4 },
  { from: "1", to: "3", weight: 2 },
  { from: "2", to: "4", weight: 5 },
  { from: "2", to: "5", weight: 1 },
  { from: "3", to: "5", weight: 3 },
  { from: "3", to: "6", weight: 6 },
];

const DEMO_STEPS = [
  {
    current: null,
    visited: [],
    activeEdges: [],
    status: "Ready: BFS from node 1",
  },
  {
    current: "1",
    visited: [],
    activeEdges: [],
    status: "Start BFS at root node 1",
  },
  {
    current: "2",
    visited: ["1"],
    activeEdges: ["1-2"],
    status: "Visit neighbor 2 (distance 1)",
  },
  {
    current: "3",
    visited: ["1", "2"],
    activeEdges: ["1-2", "1-3"],
    status: "Visit neighbor 3 (distance 1)",
  },
  {
    current: "4",
    visited: ["1", "2", "3"],
    activeEdges: ["1-2", "1-3", "2-4"],
    status: "Explore from node 2 -> visit 4",
  },
  {
    current: "5",
    visited: ["1", "2", "3", "4"],
    activeEdges: ["1-2", "1-3", "2-4", "2-5"],
    status: "Explore from node 2 -> visit 5",
  },
  {
    current: "6",
    visited: ["1", "2", "3", "4", "5"],
    activeEdges: ["1-2", "1-3", "2-4", "2-5", "3-6"],
    status: "Explore from node 3 -> visit 6",
  },
  {
    current: null,
    visited: ["1", "2", "3", "4", "5", "6"],
    activeEdges: ["1-2", "1-3", "2-4", "2-5", "3-6"],
    status: "BFS complete: all 6 nodes visited",
  },
];

function applyLandingTheme(isDark) {
  document.body.classList.toggle("dark", isDark);
  document.body.classList.toggle("light", !isDark);
  document.documentElement.classList.toggle("dark", isDark);

  const toggleBtn = document.getElementById("landing-theme-toggle");
  if (toggleBtn) {
    toggleBtn.innerHTML = isDark
      ? '<i class="fa-solid fa-sun"></i> <span class="theme-btn-label">Light Mode</span>'
      : '<i class="fa-solid fa-moon"></i> <span class="theme-btn-label">Dark Mode</span>';
  }
}

function initLandingTheme() {
  const isDarkInitial = (localStorage.getItem("theme") || "light") === "dark";
  applyLandingTheme(isDarkInitial);

  const toggleBtn = document.getElementById("landing-theme-toggle");
  if (!toggleBtn) return;

  toggleBtn.addEventListener("click", () => {
    const nextDark = !document.body.classList.contains("dark");
    applyLandingTheme(nextDark);
    localStorage.setItem("theme", nextDark ? "dark" : "light");
  });
}

function edgeKey(a, b) {
  return `${a}-${b}`;
}

function initHeroDemo() {
  const svg = document.getElementById("hero-demo-svg");
  const statusEl = document.getElementById("hero-demo-status");
  const stepEl = document.getElementById("hero-demo-step");
  const btnPrev = document.getElementById("hero-btn-prev");
  const btnPlay = document.getElementById("hero-btn-play");
  const btnNext = document.getElementById("hero-btn-next");
  const btnReplay = document.getElementById("hero-btn-replay");

  if (!svg || !statusEl || !stepEl) return;

  const svgNS = "http://www.w3.org/2000/svg";
  const nodeMap = new Map(DEMO_NODES.map((n) => [n.id, n]));
  const prefersReducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

  let stepIndex = prefersReducedMotion ? DEMO_STEPS.length - 1 : 1;
  let isPlaying = !prefersReducedMotion;
  let timer = null;

  function renderStep() {
    const step = DEMO_STEPS[stepIndex] || DEMO_STEPS[0];
    const visitedSet = new Set(step.visited);
    const activeEdgeSet = new Set(step.activeEdges);

    svg.innerHTML = "";

    DEMO_EDGES.forEach((edge) => {
      const from = nodeMap.get(edge.from);
      const to = nodeMap.get(edge.to);
      if (!from || !to) return;

      const isActive =
        activeEdgeSet.has(edgeKey(edge.from, edge.to)) ||
        activeEdgeSet.has(edgeKey(edge.to, edge.from));

      const line = document.createElementNS(svgNS, "line");
      line.setAttribute("x1", String(from.x));
      line.setAttribute("y1", String(from.y));
      line.setAttribute("x2", String(to.x));
      line.setAttribute("y2", String(to.y));
      line.setAttribute("stroke", isActive ? "#6366f1" : "var(--border-color)");
      line.setAttribute("stroke-width", isActive ? "4" : "2.5");
      line.setAttribute("stroke-linecap", "round");
      svg.appendChild(line);

      const mx = (from.x + to.x) / 2;
      const my = (from.y + to.y) / 2;
      const pill = document.createElementNS(svgNS, "rect");
      pill.setAttribute("x", String(mx - 10));
      pill.setAttribute("y", String(my - 9));
      pill.setAttribute("width", "20");
      pill.setAttribute("height", "18");
      pill.setAttribute("rx", "6");
      pill.setAttribute("fill", "var(--container-bg)");
      pill.setAttribute("stroke", isActive ? "#6366f1" : "var(--border-color)");
      pill.setAttribute("stroke-width", "1.5");
      svg.appendChild(pill);

      const label = document.createElementNS(svgNS, "text");
      label.setAttribute("x", String(mx));
      label.setAttribute("y", String(my + 0.5));
      label.setAttribute("text-anchor", "middle");
      label.setAttribute("dominant-baseline", "middle");
      label.setAttribute("font-family", "Nunito, sans-serif");
      label.setAttribute("font-size", "11");
      label.setAttribute("font-weight", "800");
      label.setAttribute("fill", "var(--text-primary)");
      label.textContent = String(edge.weight);
      svg.appendChild(label);
    });

    DEMO_NODES.forEach((node) => {
      const isCurrent = step.current === node.id;
      const isVisited = visitedSet.has(node.id);

      let fill = "var(--container-bg)";
      let stroke = "var(--text-muted)";
      let textColor = "var(--text-primary)";

      if (isCurrent) {
        fill = "#fbbf24";
        stroke = "#d97706";
        textColor = "#1e293b";
      } else if (isVisited) {
        fill = "#34d399";
        stroke = "#059669";
        textColor = "#0f172a";
      }

      const circle = document.createElementNS(svgNS, "circle");
      circle.setAttribute("cx", String(node.x));
      circle.setAttribute("cy", String(node.y));
      circle.setAttribute("r", isCurrent ? "21" : "19");
      circle.setAttribute("fill", fill);
      circle.setAttribute("stroke", stroke);
      circle.setAttribute("stroke-width", isCurrent || isVisited ? "3.5" : "2.5");
      svg.appendChild(circle);

      const text = document.createElementNS(svgNS, "text");
      text.setAttribute("x", String(node.x));
      text.setAttribute("y", String(node.y + 1));
      text.setAttribute("text-anchor", "middle");
      text.setAttribute("dominant-baseline", "middle");
      text.setAttribute("font-family", "Nunito, sans-serif");
      text.setAttribute("font-size", "14");
      text.setAttribute("font-weight", "900");
      text.setAttribute("fill", textColor);
      text.textContent = node.id;
      svg.appendChild(text);
    });

    statusEl.textContent = step.status;
    stepEl.textContent = `${stepIndex + 1} / ${DEMO_STEPS.length}`;
  }

  function syncPlayIcon() {
    if (!btnPlay) return;
    btnPlay.innerHTML = isPlaying
      ? '<i class="fa-solid fa-pause"></i>'
      : '<i class="fa-solid fa-play"></i>';
    btnPlay.title = isPlaying ? "Pause demo" : "Play demo";
  }

  function stopAutoPlay() {
    isPlaying = false;
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    syncPlayIcon();
  }

  function startAutoPlay() {
    if (timer) clearInterval(timer);
    isPlaying = true;
    syncPlayIcon();
    timer = setInterval(() => {
      stepIndex = (stepIndex + 1) % DEMO_STEPS.length;
      renderStep();
    }, 1350);
  }

  btnPrev?.addEventListener("click", () => {
    stopAutoPlay();
    stepIndex = Math.max(0, stepIndex - 1);
    renderStep();
  });

  btnNext?.addEventListener("click", () => {
    stopAutoPlay();
    stepIndex = Math.min(DEMO_STEPS.length - 1, stepIndex + 1);
    renderStep();
  });

  btnPlay?.addEventListener("click", () => {
    if (isPlaying) stopAutoPlay();
    else startAutoPlay();
  });

  btnReplay?.addEventListener("click", () => {
    stepIndex = 1;
    renderStep();
    startAutoPlay();
  });

  renderStep();
  if (isPlaying) {
    startAutoPlay();
  } else {
    syncPlayIcon();
  }
}

document.addEventListener("DOMContentLoaded", () => {
  initLandingTheme();
  initHeroDemo();
});
