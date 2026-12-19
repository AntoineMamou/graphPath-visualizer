import { GraphEditor } from "../graphs/GraphEditor.js";

export class CompressionEditor extends GraphEditor {
  constructor() {
    super("compression-svg-main");

    this.showEmptyStateHint = false;

    this.frames = [];
    this.currentStep = 0;
    this.timer = null;
    this.isPlaying = false;
    this.playbackSpeed = 1.0;
    this.baseIntervalMs = 1200;

    this.init();
  }

  init() {
    this.bindEvents();
    this.applyReadOnlyLocks();
  }

  isEventActive() {
    const compView = document.getElementById("view-compression");
    return Boolean(compView && compView.classList.contains("active-view"));
  }

  updateGraphDataText() {
    // CompressionEditor uses its own SVG and must never overwrite the Graphs data panel
  }

  applyReadOnlyLocks() {
    this.svg.addEventListener("dblclick", (e) => e.stopPropagation(), true);
    this.svg.addEventListener(
      "contextmenu",
      (e) => {
        e.preventDefault();
        e.stopPropagation();
      },
      true
    );
  }

  createNode() {
    return;
  }
  deleteSelected() {
    return;
  }
  promptEdgeParams() {
    return Promise.resolve(null);
  }

  bindEvents() {
    // 1. Bouton Principal de génération
    document
      .getElementById("btn-run-compression")
      ?.addEventListener("click", () => this.runCompression());

    // 2. Boutons du Lecteur (Une seule affectation par bouton !)
    document.getElementById("comp-btn-play")?.addEventListener("click", () => this.togglePlay());
    document.getElementById("comp-btn-next")?.addEventListener("click", () => this.nextStep());
    document.getElementById("comp-btn-prev")?.addEventListener("click", () => this.prevStep());
    document.getElementById("comp-btn-stop")?.addEventListener("click", () => this.stop());
    document.getElementById("comp-btn-reset")?.addEventListener("click", () => {
      this.pause();
      this.goToStep(0);
    });

    const tabDico = document.getElementById("comp-tab-dico");
    const tabStats = document.getElementById("comp-tab-stats");
    const contentDico = document.getElementById("comp-content-dico");
    const contentStats = document.getElementById("comp-content-stats");

    if (tabDico && tabStats) {
      tabDico.addEventListener("click", () => {
        contentDico.style.display = "block";
        contentStats.style.display = "none";
        tabDico.classList.add("active");
        tabStats.classList.remove("active");
      });

      tabStats.addEventListener("click", () => {
        contentStats.style.display = "block";
        contentDico.style.display = "none";
        tabStats.classList.add("active");
        tabDico.classList.remove("active");
      });
    }

    // 3. Timeline Slider
    const timeline = document.getElementById("comp-timeline-slider");
    if (timeline) {
      timeline.addEventListener("input", (e) => {
        this.pause(); // Mettre en pause si l'utilisateur scrub
        this.goToStep(parseInt(e.target.value));
      });
    }

    // 4. Speed Slider
    const speedSlider = document.getElementById("comp-speed-slider");
    if (speedSlider) {
      speedSlider.addEventListener("input", (e) => {
        this.playbackSpeed = parseFloat(e.target.value);
        const speedValEl = document.getElementById("comp-speed-val");
        if (speedValEl) speedValEl.innerText = `x${this.playbackSpeed.toFixed(1)}`;

        // Si on est en train de lire, on redémarre le timer avec la nouvelle vitesse
        if (this.isPlaying) {
          this.pause();
          this.play();
        }
      });
    }
  }

  showStatusMessage(message, isError = true) {
    let statusEl = document.getElementById("comp-status-message");
    const runBtn = document.getElementById("btn-run-compression");

    if (!statusEl && runBtn && runBtn.parentElement) {
      statusEl = document.createElement("div");
      statusEl.id = "comp-status-message";
      statusEl.className = "comp-status-msg";
      runBtn.parentElement.insertBefore(statusEl, runBtn.nextSibling);
    }

    if (statusEl) {
      statusEl.style.display = message ? "block" : "none";
      statusEl.classList.toggle("is-warning", Boolean(isError));
      statusEl.classList.toggle("is-info", !isError);
      statusEl.textContent = message || "";
    }
  }

  async runCompression() {
    const textInput = document.getElementById("compression-text-input");
    if (!textInput || !textInput.value) return;

    if (!window.pythonEngine?.isReady || !window.pythonEngine.pyodide) {
      this.showStatusMessage(
        "Python engine (Pyodide) is still initializing. Please wait a few seconds and try again."
      );
      return;
    }

    this.showStatusMessage("");

    try {
      window.pythonEngine.pyodide.globals.set("text_input", textInput.value);

      const response = await fetch("python_scripts/huffman.py");
      const scriptCode = await response.text();
      const resultJson = await window.pythonEngine.pyodide.runPythonAsync(scriptCode);
      const result = JSON.parse(resultJson);

      this.updateStats(result);
      this.buildFreqTable(result.frequencies, result.codes);

      this.frames = result.frames || [];
      this.currentStep = 0;

      const hud = document.getElementById("comp-player-controls");
      if (hud) hud.style.display = "block"; // Affiche le HUD !

      const slider = document.getElementById("comp-timeline-slider");
      if (slider) {
        slider.max = Math.max(0, this.frames.length - 1);
        slider.value = 0;
      }

      this.goToStep(0);
      this.play();
    } catch (error) {
      console.error("Erreur lors de l'animation Huffman :", error);
    }
  }

  goToStep(index) {
    if (!this.frames || this.frames.length === 0) return;
    this.currentStep = Math.max(0, Math.min(index, this.frames.length - 1));

    const frame = this.frames[this.currentStep];

    // Mise à jour du Glass HUD
    const logEl = document.getElementById("comp-log-display");
    if (logEl) {
      logEl.textContent = frame.desc;
      logEl.title = frame.desc || "";
    }

    const counterEl = document.getElementById("comp-step-counter");
    if (counterEl) counterEl.textContent = `${this.currentStep} / ${this.frames.length - 1}`;

    const slider = document.getElementById("comp-timeline-slider");
    if (slider) slider.value = this.currentStep;

    // Rendu visuel
    this.renderForest(frame.forest);
  }

  nextStep() {
    if (this.currentStep < this.frames.length - 1) {
      this.goToStep(this.currentStep + 1);
    }
  }

  prevStep() {
    if (this.currentStep > 0) {
      this.goToStep(this.currentStep - 1);
    }
  }

  togglePlay() {
    if (this.isPlaying) this.pause();
    else this.play();
  }

  play() {
    if (this.currentStep >= this.frames.length - 1) {
      this.goToStep(0); // Recommence à 0 si on était à la fin
    }

    this.isPlaying = true;
    const btn = document.getElementById("comp-btn-play");
    if (btn) btn.innerHTML = `<i class="fa-solid fa-pause"></i>`;

    const interval = this.baseIntervalMs / this.playbackSpeed;

    this.timer = setInterval(() => {
      if (this.currentStep >= this.frames.length - 1) {
        this.pause();
      } else {
        this.nextStep();
      }
    }, interval);
  }

  pause() {
    this.isPlaying = false;
    const btn = document.getElementById("comp-btn-play");
    if (btn) btn.innerHTML = `<i class="fa-solid fa-play"></i>`;
    if (this.timer) clearInterval(this.timer);
  }

  stop() {
    this.pause();
    this.goToStep(0);

    const hud = document.getElementById("comp-player-controls");
    if (hud) {
      hud.style.display = "none";
    }

    this.clearCanvas();
  }

  renderForest(forestTrees) {
    this.clear_no_alert();
    this.nodeCounter = 1;
    this.zoomLevel = 1;
    this.panX = 0;
    this.panY = 0;

    if (!forestTrees || forestTrees.length === 0) return;

    // Dimensions dynamiques du Canvas SVG
    const svgRect = this.svg.getBoundingClientRect();
    const width = svgRect.width > 0 ? svgRect.width : 900;
    const height = svgRect.height > 0 ? svgRect.height : 600;

    // 1. Calculer la profondeur max et le nombre total de feuilles
    const getDepth = (node) => {
      if (!node) return 0;
      if (!node.children || node.children.length === 0) return 1;
      return 1 + Math.max(...node.children.map(getDepth));
    };

    const getLeafCount = (node) => {
      if (!node) return 0;
      if (!node.children || node.children.length === 0) return 1;
      return node.children.reduce((sum, c) => sum + getLeafCount(c), 0);
    };

    const maxDepth = Math.max(...forestTrees.map(getDepth));
    const totalLeaves = forestTrees.reduce((sum, t) => sum + getLeafCount(t), 0);

    // Marges et espaces utiles
    const leftMargin = 70;
    const rightMargin = 70;
    const usableWidth = Math.max(200, width - leftMargin - rightMargin);
    const minLeafSpacing = 68;
    const spanWidth = Math.max(usableWidth, Math.max(0, totalLeaves - 1) * minLeafSpacing);
    const startX = width / 2 - spanWidth / 2;

    const topMargin = 55;
    const bottomMargin = 55;
    const usableHeight = Math.max(200, height - topMargin - bottomMargin);

    // Espacement vertical ajusté selon la profondeur
    const levelHeight =
      maxDepth > 1 ? Math.min(125, Math.max(96, usableHeight / (maxDepth - 1))) : 96;

    // 2. Attribution des positions X/Y (In-Order Leaf Placement)
    let currentLeafIndex = 0;

    const computePositions = (node, depth) => {
      if (!node) return null;

      const y = topMargin + depth * levelHeight;

      // Si c'est une feuille : on lui attribue une colonne dédiée
      if (!node.children || node.children.length === 0) {
        let x;
        if (totalLeaves <= 1) {
          x = width / 2;
        } else {
          x = startX + (currentLeafIndex / (totalLeaves - 1)) * spanWidth;
        }
        currentLeafIndex++;
        return { ...node, x, y };
      }

      // Nœud interne : calculer d'abord les positions des enfants
      const children = node.children.map((c) => computePositions(c, depth + 1)).filter(Boolean);

      // Centrer le parent exactement au-dessus du premier et du dernier enfant
      const firstX = children[0].x;
      const lastX = children[children.length - 1].x;
      const x = (firstX + lastX) / 2;

      return { ...node, x, y, children };
    };

    // Calculer les positions ajustées pour tous les sous-arbres
    const positionedForest = forestTrees.map((tree) => computePositions(tree, 0));

    // 3. Injecter les nœuds et les arêtes dans GraphDocument
    const addTreeToDocument = (node) => {
      if (!node) return null;

      const nodeId = String(this.nodeCounter++);

      this.document.addNode({
        id: nodeId,
        label: node.name,
        char: node.char ?? null,
        freq: node.freq ?? null,
        x: node.x,
        y: node.y,
      });

      if (node.children && node.children.length > 0) {
        if (node.children[0]) {
          const leftId = addTreeToDocument(node.children[0]);
          this.document.addEdge({ from: nodeId, to: leftId, weight: "0", directed: true });
        }
        if (node.children[1]) {
          const rightId = addTreeToDocument(node.children[1]);
          this.document.addEdge({ from: nodeId, to: rightId, weight: "1", directed: true });
        }
      }

      return nodeId;
    };

    positionedForest.forEach((tree) => addTreeToDocument(tree));

    // Rendu final via GraphEditor puis ajustement si l'arbre dépasse du viewport
    this.render();
    this.fitToView(36, true);
  }

  render() {
    super.render();
    if (!this.container || !this.document?.nodes) return;

    const svgNS = "http://www.w3.org/2000/svg";
    this.document.nodes.forEach((node) => {
      const circle = this.container.querySelector(`circle[data-id="${node.id}"]`);
      if (!circle) return;

      const isLeaf = node.char !== null && node.char !== undefined;
      if (!isLeaf) {
        circle.classList.add("huffman-internal-circle");
        return;
      }

      circle.setAttribute("r", "23");
      circle.classList.add("huffman-leaf-circle");

      const text = circle.parentElement?.querySelector("text");
      if (!text) return;

      const displayChar =
        node.char === " " ? "␣" : node.char === "\n" ? "↵" : node.char === "\t" ? "⇥" : node.char;

      text.textContent = "";
      text.setAttribute("x", node.x);
      text.setAttribute("y", node.y);
      text.setAttribute("text-anchor", "middle");
      text.setAttribute("dominant-baseline", "central");

      const charSpan = document.createElementNS(svgNS, "tspan");
      charSpan.setAttribute("x", node.x);
      charSpan.setAttribute("dy", "-6");
      charSpan.setAttribute("class", "huffman-leaf-char");
      charSpan.textContent = displayChar;

      const freqSpan = document.createElementNS(svgNS, "tspan");
      freqSpan.setAttribute("x", node.x);
      freqSpan.setAttribute("dy", "14");
      freqSpan.setAttribute("class", "huffman-leaf-freq");
      freqSpan.textContent = String(node.freq ?? "");

      text.appendChild(charSpan);
      text.appendChild(freqSpan);
    });

    // Reposition edge labels ("0" / "1") cleanly beside each edge midpoint
    const nodesById = new Map(this.document.nodes.map((n) => [n.id, n]));
    const weightTexts = this.container.querySelectorAll("text.edge-weight");
    const weightedEdges = this.document.edges.filter(
      (e) => e.weight !== null && e.weight !== undefined && e.weight !== 1
    );
    weightedEdges.forEach((edge, idx) => {
      const textEl = weightTexts[idx];
      const fromNode = nodesById.get(edge.from);
      const toNode = nodesById.get(edge.to);
      if (!textEl || !fromNode || !toNode) return;

      const midX = (fromNode.x + toNode.x) / 2;
      const midY = (fromNode.y + toNode.y) / 2;
      const offsetX = edge.weight === "0" ? -12 : 12;

      textEl.setAttribute("x", midX + offsetX);
      textEl.setAttribute("y", midY);
      textEl.setAttribute("dominant-baseline", "central");
      textEl.setAttribute("text-anchor", "middle");
    });
  }

  buildFreqTable(frequencies, codes) {
    const tbody = document.getElementById("freq-table-body");
    if (!tbody) return;

    tbody.innerHTML = "";
    for (const [char, freq] of Object.entries(frequencies)) {
      const charDisplay = char === " " ? "ESP" : char;
      const code = codes[char] || "-";

      const tr = document.createElement("tr");
      tr.style.borderBottom = "1px solid var(--border-color)";
      tr.innerHTML = `
        <td style="padding: 4px; font-weight: bold; color: var(--primary-blue);">'${charDisplay}'</td>
        <td style="padding: 4px;">${freq}</td>
        <td style="padding: 4px; color: #10b981; font-weight: bold;">${code}</td>
      `;
      tbody.appendChild(tr);
    }
  }

  updateStats(data) {
    document.getElementById("stat-original").innerText = `${data.original_size} bits`;
    document.getElementById("stat-compressed").innerText = `${data.compressed_size} bits`;
    document.getElementById("stat-ratio").innerText = `${data.ratio} %`;
  }
}
