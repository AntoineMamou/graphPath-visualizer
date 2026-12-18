// =========================================
// core/CanvasEngine.js
// =========================================

export class CanvasEngine {
  constructor(svgId) {
    const svg = document.getElementById(svgId);
    if (!svg) {
      const fallbackSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      fallbackSvg.setAttribute("id", svgId);
      fallbackSvg.setAttribute("width", "100%");
      fallbackSvg.setAttribute("height", "100%");
      document.body.appendChild(fallbackSvg);
      this.svg = fallbackSvg;
    } else {
      this.svg = svg;
    }

    const viewportId = `${svgId}-viewport`;
    const existingViewport = this.svg
      ? this.svg.querySelector(`#${viewportId}, #viewport`)
      : null;
    if (existingViewport) {
      this.container = existingViewport;
      this.container.setAttribute("id", viewportId);
    } else {
      this.container = document.createElementNS("http://www.w3.org/2000/svg", "g");
      this.container.setAttribute("id", viewportId);
      if (this.svg) this.svg.appendChild(this.container);
    }

    // DÉLÉGATION DES DONNÉES :
    // Le CanvasEngine ne possède plus this.nodes ou this.edges.
    // Il lira/écrira dans this.document (qui sera injecté par l'enfant).
    this.document = null;

    // Caméra
    this.zoomLevel = 1;
    this.panX = 0;
    this.panY = 0;

    // États d'interaction (Physique uniquement)
    this.isPanning = false;
    this.draggingNode = null;
    this.pendingDrag = null;
    this.isDrawingEdge = false;
    this.startNode = null;
    this.tempEdge = null;
    this.isEdgeModalOpen = false;
    this.isSelectingRect = false;
    this.selectionStart = null;
    this.selectionRect = null;
    this._justSelectedAt = null;
    this._draggingStarted = false;

    // Historique géré sous forme de snapshots JSON du Document
    this.undoStack = [];
    this.redoStack = [];

    this.initEvents();
  }

  // --- SAUVEGARDE & HISTORIQUE (Délégué au Document) ---
  saveState() {
    if (!this.document) return;
    this.undoStack.push(this.document.exportJSON());
    this.redoStack = [];
  }

  undo() {
    if (this.undoStack.length > 0 && this.document) {
      this.redoStack.push(this.document.exportJSON());
      this.document.importJSON(this.undoStack.pop());
      this.render();
    }
  }

  redo() {
    if (this.redoStack.length > 0 && this.document) {
      this.undoStack.push(this.document.exportJSON());
      this.document.importJSON(this.redoStack.pop());
      this.render();
    }
  }

  // --- MATHÉMATIQUES & SOURIS ---
  getMouseCoords(e) {
    const rect = this.svg.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left - this.panX) / this.zoomLevel,
      y: (e.clientY - rect.top - this.panY) / this.zoomLevel,
    };
  }

  isEventActive() {
    return true;
  }

  // --- ÉVÉNEMENTS GLOBAUX ---
  initEvents() {
    this.svg.addEventListener("contextmenu", (e) => {
      if (!this.isEventActive()) return;
      e.preventDefault();
      try {
        if (this.isSelectingRect) return;
        if (this.startNode || this.tempEdge || this.isDrawingEdge) {
          this.startNode = null;
          this.tempEdge = null;
          this.isDrawingEdge = false;
          this.render();
        }
      } catch (err) {
        void err;
      }
    });

    this.svg.addEventListener("mousedown", (e) => {
      if (!this.isEventActive()) return;
      if (e.target.tagName.toLowerCase() === "svg" || e.target === this.container) {
        if (e.button === 1 || e.button === 2) {
          this.isPanning = true;
          this.panStartX = e.clientX - this.panX;
          this.panStartY = e.clientY - this.panY;
          this.svg.style.cursor = "grabbing";
        } else if (e.button === 0) {
          this.emptyMouseDown = true;
          this.emptyMouseDownPos = { x: e.clientX, y: e.clientY };
          this.emptyMouseDownWorldPos = this.getMouseCoords(e);
          this.emptyMoved = false;
          this.selectionRect = null;
        }
      }
    });

    this.svg.addEventListener("mousemove", (e) => {
      if (!this.isEventActive()) return;
      const pos = this.getMouseCoords(e);

      if (this.pendingDrag) {
        const dx = e.clientX - this.pendingDrag.startClientPos.x;
        const dy = e.clientY - this.pendingDrag.startClientPos.y;
        if (Math.hypot(dx, dy) > 6) {
          if (this.pendingDrag.ids && this.pendingDrag.ids.length > 1) {
            this.draggingNode = { __group: true, ids: this.pendingDrag.ids.slice(), lastPos: pos };
          } else {
            this.draggingNode = this.pendingDrag.node;
          }
          if (this.svg && this.svg.classList) this.svg.classList.add("dragging");
          this._draggingStarted = true;
          this.pendingDrag = null;
        }
        return;
      }

      if (this.emptyMouseDown && !this.isSelectingRect) {
        const dx = e.clientX - (this.emptyMouseDownPos ? this.emptyMouseDownPos.x : 0);
        const dy = e.clientY - (this.emptyMouseDownPos ? this.emptyMouseDownPos.y : 0);
        if (Math.hypot(dx, dy) > 6) {
          this.isSelectingRect = true;
          this.selectionStart = this.emptyMouseDownWorldPos || pos;
          const svgNS = "http://www.w3.org/2000/svg";
          this.selectionRect = document.createElementNS(svgNS, "rect");
          this.selectionRect.setAttribute("x", this.selectionStart.x);
          this.selectionRect.setAttribute("y", this.selectionStart.y);
          this.selectionRect.setAttribute("fill", "rgba(100,150,240,0.08)");
          this.selectionRect.setAttribute("stroke", "rgba(100,150,240,0.9)");
          this.selectionRect.setAttribute("stroke-dasharray", "4");
          this.selectionRect.setAttribute("pointer-events", "none");
          this.container.appendChild(this.selectionRect);
        }
      }

      if (this.isPanning) {
        this.panX = e.clientX - this.panStartX;
        this.panY = e.clientY - this.panStartY;
        this.render();
      } else if (this.draggingNode && this.document) {
        // MAJ COORDONNÉES DÉLÉGUÉE AU DOCUMENT
        if (this.draggingNode.__group) {
          const last = this.draggingNode.lastPos || pos;
          const dx = pos.x - last.x;
          const dy = pos.y - last.y;
          this.draggingNode.ids.forEach((id) => {
            const n = this.document.getNode(id);
            if (n) {
              n.x += dx;
              n.y += dy;
            }
          });
          this.draggingNode.lastPos = pos;
        } else {
          const singleNode = this.document.getNode(this.draggingNode.id);
          if (singleNode) {
            singleNode.x = pos.x;
            singleNode.y = pos.y;
          }
        }
        this.render();
      } else if (
        this.startNode &&
        !this.isPanning &&
        !this.emptyMouseDown &&
        !this.isEdgeModalOpen
      ) {
        this.tempEdge = {
          x1: this.startNode.x,
          y1: this.startNode.y,
          x2: pos.x,
          y2: pos.y,
        };
        this.render();
      } else if (this.isSelectingRect) {
        const sx = this.selectionStart.x;
        const sy = this.selectionStart.y;
        if (this.selectionRect) {
          this.selectionRect.setAttribute("x", Math.min(sx, pos.x));
          this.selectionRect.setAttribute("y", Math.min(sy, pos.y));
          this.selectionRect.setAttribute("width", Math.abs(pos.x - sx));
          this.selectionRect.setAttribute("height", Math.abs(pos.y - sy));
        }
      }
    });

    window.addEventListener("mouseup", (e) => {
      if (!this.isEventActive()) return;
      if (this.draggingNode) this.saveState();
      this.pendingDrag = null;
      this._draggingStarted = false;

      if (this.isSelectingRect) {
        if (this.selectionRect) {
          const x = parseFloat(this.selectionRect.getAttribute("x"));
          const y = parseFloat(this.selectionRect.getAttribute("y"));
          const w = parseFloat(this.selectionRect.getAttribute("width"));
          const h = parseFloat(this.selectionRect.getAttribute("height"));
          if (typeof this.onSelectRect === "function") this.onSelectRect(x, y, w, h);
          this.selectionRect.remove();
          this.selectionRect = null;
        }
        this.isSelectingRect = false;
        this.emptyMouseDown = false;
        this.emptyMoved = true;
        this._justSelectedAt = Date.now();
      }

      if (this.emptyMouseDown) {
        const pos = this.getMouseCoords(e);
        if (this.selectionRect) {
          this.selectionRect.remove();
          this.selectionRect = null;
        } else if (!this.emptyMoved) {
          if (this.selectedNodes && this.selectedNodes.size > 0) {
            this.selectedNodes.clear();
            if (this.selectedNodeId) this.selectedNodeId = null;
            this.render();
          } else {
            this.createNode(pos.x, pos.y);
          }
        }
      }

      this.emptyMouseDown = false;
      this.emptyMoved = false;
      this.emptyMouseDownPos = null;

      const needsRender =
        this.isPanning || this.draggingNode || this.tempEdge || this.isDrawingEdge;
      this.isPanning = false;
      this.draggingNode = null;
      if (this.svg && this.svg.classList) this.svg.classList.remove("dragging");
      this.isDrawingEdge = false;
      this.tempEdge = null;
      this.svg.style.cursor = "crosshair";

      if (needsRender) this.render();
    });

    this.svg.addEventListener(
      "wheel",
      (e) => {
        if (!this.isEventActive()) return;
        e.preventDefault();
        const zoomAmount = e.deltaY > 0 ? 0.9 : 1.1;
        this.zoomLevel = Math.max(0.2, Math.min(5, this.zoomLevel * zoomAmount));
        this.render();
      },
      { passive: false }
    );

    window.addEventListener("click", (e) => {
      if (!this.isEventActive()) return;
      try {
        const tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : "";
        const graphElementTags = new Set(["circle", "text", "g", "path", "line", "rect"]);
        const clickedOnContainer = e.target === this.svg || e.target === this.container;
        if (clickedOnContainer || !graphElementTags.has(tag)) {
          if (this.tempEdge || this.startNode) {
            this.startNode = null;
            this.tempEdge = null;
            this.render();
          }
          const now = Date.now();
          if (this._justSelectedAt && now - this._justSelectedAt < 250) {
            this._justSelectedAt = null;
          } else if (typeof this.onClearSelection === "function") {
            this.onClearSelection();
          } else if (this.selectedNodes && typeof this.selectedNodes.clear === "function") {
            this.selectedNodes.clear();
            if (this.selectedNodeId) this.selectedNodeId = null;
            this.render();
          }
        }
      } catch (err) {
        void err;
      }
    });
  }

  // --- MÉTHODES ABSTRAITES (Polymorphisme) ---
  createNode() {
    console.warn("createNode() doit être implémenté par l'enfant");
  }
  render() {
    console.warn("render() doit être implémenté par l'enfant");
  }
  onSelectRect() {}
}
