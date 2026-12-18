import { CanvasEngine } from "../../core/CanvasEngine.js";
import { AutomataDocument } from "../../core/Documents/AutomataDocument.js";

export class GenericAutomataEditor extends CanvasEngine {
  constructor(svgId) {
    super(svgId);

    // 1. INJECTION DU DOCUMENT LOGIQUE
    this.document = new AutomataDocument();

    this.nodeCounter = 0;
    this.selectedStateForEdge = null;
    this.draggingNodeId = null;
    this.isDraggingNode = false;
    this.dragStartX = 0;
    this.dragStartY = 0;
    this.selectedEdgeIndex = null;

    this.markerArrow = `auto-arrow-${svgId}`;
    this.markerArrowActive = `auto-arrow-active-${svgId}`;
    this.markerLoop = `auto-arrow-loop-${svgId}`;
    this.markerLoopActive = `auto-arrow-loop-active-${svgId}`;

    this.svg.insertAdjacentHTML(
      "afterbegin",
      `
        <defs>
          <marker id="${this.markerArrow}" markerUnits="userSpaceOnUse" viewBox="0 -5 10 10" refX="22" refY="0" markerWidth="14" markerHeight="14" orient="auto">
            <path d="M 0,-4 L 8,0 L 0,4 Z" fill="var(--circle-stroke, #334155)" />
          </marker>
          <marker id="${this.markerArrowActive}" markerUnits="userSpaceOnUse" viewBox="0 -5 10 10" refX="22" refY="0" markerWidth="14" markerHeight="14" orient="auto">
            <path d="M 0,-4 L 8,0 L 0,4 Z" fill="#F59E0B" />
          </marker>
          <marker id="${this.markerLoop}" markerUnits="userSpaceOnUse" viewBox="0 -5 10 10" refX="8" refY="0" markerWidth="14" markerHeight="14" orient="auto">
            <path d="M 0,-4 L 8,0 L 0,4 Z" fill="var(--circle-stroke, #334155)" />
          </marker>
          <marker id="${this.markerLoopActive}" markerUnits="userSpaceOnUse" viewBox="0 -5 10 10" refX="8" refY="0" markerWidth="14" markerHeight="14" orient="auto">
            <path d="M 0,-4 L 8,0 L 0,4 Z" fill="#F59E0B" />
          </marker>
        </defs>
    `
    );

    this.svg.addEventListener("contextmenu", (e) => e.preventDefault());
    this.svg.addEventListener("mousemove", this.onMouseMove.bind(this));
    this.svg.addEventListener("mouseup", this.onMouseUp.bind(this));
    window.addEventListener("keydown", this.onKeyDown.bind(this));

    this.svg.addEventListener("click", (e) => {
      if (
        (e.target === this.svg || e.target.id === this.svg.id) &&
        this.selectedStateForEdge !== null
      ) {
        this.selectedStateForEdge = null;
        this.selectedEdgeIndex = null;
        this.render();
      }
    });

    this.svg.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      const isBackgroundClick =
        e.target === this.svg || e.target === this.container || e.target.id === this.svg.id;
      if (isBackgroundClick) {
        const hadSelection = this.selectedStateForEdge !== null || this.selectedEdgeIndex !== null;
        this.selectedStateForEdge = null;
        this.selectedEdgeIndex = null;
        if (this.startNode || this.tempEdge) {
          this.startNode = null;
          this.tempEdge = null;
          this.isDrawingEdge = false;
        }
        if (hadSelection || this.tempEdge) this.render();
      }
    });
  }

  getExportData() {
    return { nodes: this.document.nodes, edges: this.document.edges };
  }

  onMouseMove(e) {
    if (this.draggingNodeId) {
      const dx = e.clientX - this.dragStartX;
      const dy = e.clientY - this.dragStartY;
      if (Math.hypot(dx, dy) > 3) this.isDraggingNode = true;

      if (this.isDraggingNode) {
        const node = this.document.getNode(this.draggingNodeId);
        if (node) {
          node.x += dx / this.zoomLevel;
          node.y += dy / this.zoomLevel;
          this.render();
        }
        this.dragStartX = e.clientX;
        this.dragStartY = e.clientY;
      }
    }
  }

  onMouseUp() {
    if (this.draggingNodeId) {
      if (!this.isDraggingNode) {
        const nodeId = this.draggingNodeId;
        this.selectedEdgeIndex = null;

        if (this.selectedStateForEdge === null) {
          this.selectedStateForEdge = nodeId;
        } else {
          const fromId = this.selectedStateForEdge;
          this.selectedStateForEdge = null;
          this.createEdge(fromId, nodeId);
        }
        this.render();
      } else {
        this.saveState();
      }
      this.draggingNodeId = null;
      this.isDraggingNode = false;
    }
  }

  createNode(x, y) {
    this.saveState();
    const id = "q" + this.nodeCounter++;
    this.document.addNode({ id, x, y });

    // Le premier nœud devient l'état initial automatiquement
    if (this.document.nodes.length === 1) {
      this.document.setInitialState(id);
    }
    this.render();
  }

  toggleFinalState(nodeId) {
    this.saveState();
    this.document.toggleFinalState(nodeId);
    this.render();
  }

  setInitialState(nodeId) {
    this.saveState();
    this.document.setInitialState(nodeId);
    this.render();
  }

  async openLabelModal(defaultValue = "a", defaultSequence = false) {
    return new Promise((resolve) => {
      const modal = document.getElementById("edge-label-modal");
      const input = document.getElementById("edge-label-input");
      const sequenceToggle = document.getElementById("edge-sequence-toggle");
      const btnSave = document.getElementById("btn-save-edge");
      const btnCancel = document.getElementById("btn-cancel-edge");
      const btnClose = document.getElementById("btn-close-edge");

      let errorMsg = document.getElementById("edge-error-msg");
      if (!errorMsg) {
        errorMsg = document.createElement("div");
        errorMsg.id = "edge-error-msg";
        errorMsg.style.color = "#ef4444";
        errorMsg.style.fontSize = "12px";
        errorMsg.style.marginTop = "6px";
        errorMsg.style.display = "none";
        input.parentNode.appendChild(errorMsg);
      }

      modal.style.display = "flex";
      input.value = defaultValue;
      sequenceToggle.checked = defaultSequence;
      input.focus();
      input.select();

      const validateInput = () => {
        const val = input.value.trim();
        if (!sequenceToggle.checked && val !== "") {
          const parts = val.split(",");
          const hasSequence = parts.some((p) => p.trim().length > 1);

          if (hasSequence) {
            input.style.borderColor = "#ef4444";
            errorMsg.textContent =
              "Multi-character symbols require 'Parse as Sequence' to be enabled.";
            errorMsg.style.display = "block";
            btnSave.disabled = true;
            btnSave.style.opacity = "0.5";
            btnSave.style.cursor = "not-allowed";
            return false;
          }
        }
        input.style.borderColor = "var(--canvas-border, #cbd5e1)";
        errorMsg.style.display = "none";
        btnSave.disabled = false;
        btnSave.style.opacity = "1";
        btnSave.style.cursor = "pointer";
        return true;
      };

      input.oninput = validateInput;
      sequenceToggle.onchange = validateInput;
      validateInput();

      const cleanup = () => {
        modal.style.display = "none";
        btnSave.onclick = null;
        btnCancel.onclick = null;
        btnClose.onclick = null;
        input.onkeydown = null;
        input.oninput = null;
        sequenceToggle.onchange = null;
        modal.onmousedown = null;
      };

      const confirm = () => {
        if (!validateInput()) return;
        cleanup();
        resolve({ label: input.value || "ε", isSequence: sequenceToggle.checked });
      };

      const cancel = () => {
        cleanup();
        resolve(null);
      };

      btnSave.onclick = confirm;
      btnCancel.onclick = cancel;
      btnClose.onclick = cancel;

      modal.onmousedown = (e) => {
        if (e.target === modal) cancel();
      };

      input.onkeydown = (e) => {
        if (e.key === "Enter") confirm();
        if (e.key === "Escape") cancel();
      };
    });
  }

  async createEdge(fromId, toId) {
    const result = await this.openLabelModal("a", false);

    if (result !== null) {
      this.saveState();
      const trimmedLabel = result.label.trim() || "ε";
      const existingEdge = this.document.edges.find((e) => e.from === fromId && e.to === toId);

      if (existingEdge) {
        const currentLabels = existingEdge.label.split(",").map((s) => s.trim());
        if (!currentLabels.includes(trimmedLabel)) {
          existingEdge.label = existingEdge.label
            ? `${existingEdge.label}, ${trimmedLabel}`
            : trimmedLabel;
        }
        if (result.isSequence) existingEdge.isSequence = true;
      } else {
        this.document.addEdge({
          id: `e${Date.now()}`,
          from: fromId,
          to: toId,
          label: trimmedLabel,
          isSequence: result.isSequence,
        });
      }
      this.render();
    }
  }

  async editEdgeLabel(edgeIndex) {
    const edge = this.document.edges[edgeIndex];
    if (!edge) return;

    const result = await this.openLabelModal(edge.label, edge.isSequence || false);
    if (result === null) return;

    this.saveState();
    if (result.label.trim() === "") {
      this.document.removeEdge(edge.id);
    } else {
      edge.label = result.label.trim();
      edge.isSequence = result.isSequence;
    }
    this.render();
  }

  buildEdgeGeometry(edge, fromNode, toNode) {
    const hasReverseEdge = this.document.edges.some(
      (e) => e.from === edge.to && e.to === edge.from
    );

    if (edge.from === edge.to) {
      const r = 20;
      const angleStart = -Math.PI * 0.75;
      const angleEnd = -Math.PI * 0.25;
      return {
        dAttr: `M ${fromNode.x + r * Math.cos(angleStart)},${fromNode.y + r * Math.sin(angleStart)} C ${fromNode.x - 35},${fromNode.y - 85} ${fromNode.x + 35},${fromNode.y - 85} ${fromNode.x + r * Math.cos(angleEnd)},${fromNode.y + r * Math.sin(angleEnd)}`,
        textX: fromNode.x,
        textY: fromNode.y - 75,
      };
    }

    if (hasReverseEdge) {
      const dx = toNode.x - fromNode.x;
      const dy = toNode.y - fromNode.y;
      const dist = Math.hypot(dx, dy);
      const nx = -dy / dist;
      const ny = dx / dist;
      const curveOffset = 35;
      const mx = (fromNode.x + toNode.x) / 2;
      const my = (fromNode.y + toNode.y) / 2;
      return {
        dAttr: `M ${fromNode.x},${fromNode.y} Q ${mx + nx * curveOffset},${my + ny * curveOffset} ${toNode.x},${toNode.y}`,
        textX: mx + nx * (curveOffset / 2) + nx * 15,
        textY: my + ny * (curveOffset / 2) + ny * 15,
      };
    }

    return {
      dAttr: `M ${fromNode.x},${fromNode.y} L ${toNode.x},${toNode.y}`,
      textX: (fromNode.x + toNode.x) / 2,
      textY: (fromNode.y + toNode.y) / 2 - 12,
    };
  }

  renderEdge(edge, index) {
    const fromNode = this.document.getNode(edge.from);
    const toNode = this.document.getNode(edge.to);
    if (!fromNode || !toNode) return;

    const { dAttr, textX, textY } = this.buildEdgeGeometry(edge, fromNode, toNode);

    const edgeGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
    edgeGroup.setAttribute("class", "edge-group");
    edgeGroup.dataset.index = index;
    edgeGroup.style.cursor = "pointer";

    const hitPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
    hitPath.setAttribute("d", dAttr);
    hitPath.setAttribute("stroke", "transparent");
    hitPath.setAttribute("stroke-width", "20");
    hitPath.setAttribute("fill", "none");
    hitPath.style.pointerEvents = "stroke";

    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("id", `edge-path-${index}`);
    path.setAttribute("stroke", "var(--circle-stroke, #334155)");
    path.setAttribute("stroke-width", "3");
    path.setAttribute("fill", "none");
    path.setAttribute("d", dAttr);
    path.style.pointerEvents = "none";

    const isSelected = this.selectedEdgeIndex === index;
    const isLoop = edge.from === edge.to;

    // Utilisation des IDs dynamiques
    const markerUrl = isLoop
      ? isSelected
        ? `url(#${this.markerLoopActive})`
        : `url(#${this.markerLoop})`
      : isSelected
        ? `url(#${this.markerArrowActive})`
        : `url(#${this.markerArrow})`;

    path.setAttribute("stroke", isSelected ? "#F59E0B" : "var(--circle-stroke, #334155)");
    path.setAttribute("stroke-width", isSelected ? "5" : "3");
    path.setAttribute("marker-end", markerUrl);

    const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
    text.setAttribute("x", textX);
    text.setAttribute("y", textY);
    text.setAttribute("dominant-baseline", "central");
    text.setAttribute("fill", "var(--brand-main, #6366F1)");
    text.setAttribute("font-weight", "800");
    text.setAttribute("font-size", "16px");
    text.setAttribute("text-anchor", "middle");
    text.setAttribute("paint-order", "stroke");
    text.setAttribute("stroke", "var(--container-bg, #FFFFFF)");
    text.setAttribute("stroke-width", "4");
    text.textContent = edge.label || "ε";

    edgeGroup.appendChild(hitPath);
    edgeGroup.appendChild(path);
    edgeGroup.appendChild(text);
    this.container.appendChild(edgeGroup);

    hitPath.addEventListener("click", (e) => {
      e.stopPropagation();
      this.editEdgeLabel(index);
    });

    hitPath.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.selectedEdgeIndex = index;
      this.selectedStateForEdge = null;
      this.render();
    });
  }

  renderNode(node) {
    const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
    group.setAttribute("class", "node-group");
    group.setAttribute("transform", `translate(${node.x}, ${node.y})`);
    group.dataset.id = node.id;
    group.style.cursor = "grab";

    const isInitial = this.document.getInitialState() === node.id;
    const isFinal = this.document.isFinalState(node.id);

    if (isInitial) {
      const initArrow = document.createElementNS("http://www.w3.org/2000/svg", "path");
      initArrow.setAttribute("d", `M -50,0 L 0,0`);
      initArrow.setAttribute("stroke", "var(--circle-stroke, #334155)");
      initArrow.setAttribute("stroke-width", "3");
      initArrow.setAttribute("marker-end", `url(#${this.markerArrow})`);
      group.appendChild(initArrow);
    }

    const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    circle.setAttribute("r", "20");
    circle.setAttribute("id", `auto-node-${node.id}`);

    if (this.selectedStateForEdge === node.id) {
      circle.classList.add("selected-state");
      circle.style.fill = "#FEF3C7";
      circle.style.stroke = "#F59E0B";
      circle.style.strokeWidth = "5px";
    } else {
      circle.style.fill = "var(--container-bg, #FFFFFF)";
      circle.style.stroke = "var(--circle-stroke, #334155)";
      circle.style.strokeWidth = "3px";
    }

    group.appendChild(circle);

    if (isFinal) {
      const innerCircle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      innerCircle.setAttribute("r", "14");
      innerCircle.setAttribute("fill", "none");
      innerCircle.setAttribute("id", `auto-node-inner-${node.id}`);
      innerCircle.style.stroke =
        this.selectedStateForEdge === node.id ? "#F59E0B" : "var(--circle-stroke, #334155)";
      innerCircle.style.strokeWidth = "2px";
      group.appendChild(innerCircle);
    }

    const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
    text.setAttribute("x", "0");
    text.setAttribute("y", "0");
    text.setAttribute("text-anchor", "middle");
    text.setAttribute("dominant-baseline", "central");
    text.setAttribute("font-weight", "700");
    text.setAttribute("fill", "var(--text-primary, #334155)");
    text.style.pointerEvents = "none";
    text.textContent = node.id;
    group.appendChild(text);

    group.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      e.stopPropagation();
      this.draggingNodeId = node.id;
      this.isDraggingNode = false;
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;
    });

    group.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.shiftKey) {
        this.setInitialState(node.id);
      } else {
        this.toggleFinalState(node.id);
      }
    });

    this.container.appendChild(group);
  }

  render() {
    this.container.innerHTML = "";
    this.container.setAttribute(
      "transform",
      `translate(${this.panX}, ${this.panY}) scale(${this.zoomLevel})`
    );

    this.document.edges.forEach((edge, index) => this.renderEdge(edge, index));
    this.document.nodes.forEach((node) => this.renderNode(node));
  }

  deleteNode(nodeId) {
    this.saveState();
    this.document.removeNode(nodeId);
    this.selectedStateForEdge = null;

    if (this.document.nodes.length > 0 && !this.document.getInitialState()) {
      this.document.setInitialState(this.document.nodes[0].id);
    }
    this.render();
  }

  deleteEdge(edgeIndex) {
    this.saveState();
    const edge = this.document.edges[edgeIndex];
    if (edge) this.document.removeEdge(edge.id);
    this.selectedEdgeIndex = null;
    this.render();
  }

  onKeyDown(e) {
    if (window.activeEditor !== this) return;
    if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) return;

    if (e.key === "Delete" || e.key === "Backspace") {
      if (this.selectedStateForEdge !== null) {
        this.deleteNode(this.selectedStateForEdge);
      } else if (this.selectedEdgeIndex !== null && this.selectedEdgeIndex !== undefined) {
        this.deleteEdge(this.selectedEdgeIndex);
      }
    }
  }
}
