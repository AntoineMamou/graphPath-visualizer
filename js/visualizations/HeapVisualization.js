import { Visualization } from "./Visualization.js";

export class HeapVisualization extends Visualization {
  constructor(editor) {
    super(editor);
    this.svg = document.getElementById("ds-svg-canvas");
    this.viewport = document.getElementById("ds-viewport");
    this.positions = [];
  }

  updatePositions(heap) {
    if (!this.svg) return;
    const width = this.svg.clientWidth > 0 ? this.svg.clientWidth : 800;
    this.positions = [];
    this._calculatePosition(heap, 0, width / 2, 60, width / 4);
  }

  _calculatePosition(heap, index, x, y, horizontalOffset) {
    if (index >= heap.length) return;
    this.positions[index] = { x, y };
    this._calculatePosition(
      heap,
      2 * index + 1,
      x - horizontalOffset,
      y + 80,
      Math.max(horizontalOffset / 2, 40)
    );
    this._calculatePosition(
      heap,
      2 * index + 2,
      x + horizontalOffset,
      y + 80,
      Math.max(horizontalOffset / 2, 40)
    );
  }

  render(heap) {
    if (document.getElementById("ds-selector")?.value !== "heap") return;
    if (this.viewport) this.viewport.innerHTML = "";
    const placeholder = document.getElementById("ds-placeholder-text");
    if (!heap || heap.length === 0) {
      if (this.svg) this.svg.style.display = "none";
      if (placeholder) placeholder.style.display = "block";
      return;
    }

    if (this.svg) this.svg.style.display = "block";
    if (placeholder) placeholder.style.display = "none";

    this.updatePositions(heap);

    // Dessiner les arêtes
    for (let i = 0; i < heap.length; i++) {
      let leftChild = 2 * i + 1;
      let rightChild = 2 * i + 2;

      if (leftChild < heap.length) {
        this.viewport.innerHTML += `<line x1="${this.positions[i].x}" y1="${this.positions[i].y}" x2="${this.positions[leftChild].x}" y2="${this.positions[leftChild].y}" stroke="var(--circle-stroke)" stroke-width="3"></line>`;
      }
      if (rightChild < heap.length) {
        this.viewport.innerHTML += `<line x1="${this.positions[i].x}" y1="${this.positions[i].y}" x2="${this.positions[rightChild].x}" y2="${this.positions[rightChild].y}" stroke="var(--circle-stroke)" stroke-width="3"></line>`;
      }
    }

    // Dessiner les nœuds
    for (let i = 0; i < heap.length; i++) {
      this.viewport.innerHTML += `
                <g id="heap-node-${i}" transform="translate(${this.positions[i].x}, ${this.positions[i].y})">
                    <circle r="20" fill="var(--circle-fill)" stroke="var(--circle-stroke)" stroke-width="3" style="transition: fill 0.3s, stroke 0.3s, transform 0.3s;"></circle>
                    <text y="2" font-family="Nunito" font-size="15" font-weight="800" fill="var(--text-primary)" text-anchor="middle" dominant-baseline="middle">${heap[i]}</text>
                </g>
            `;
    }
  }

  applyFrame(frame, history, currentIndex) {
    const currentFrame = frame || (history ? history[currentIndex] : null);

    // Sécurité : On vérifie l'action
    if (!currentFrame || currentFrame.action !== "update_heap") {
      this.clear();
      return;
    }

    // --- EXTRACTION DU PAYLOAD ---
    const payload = currentFrame.payload || {};
    const message = currentFrame.message;

    if (payload.heap) {
      this.editor.document.heap = payload.heap;
      this.render(payload.heap);
    }

    // Appliquer les couleurs multiples
    if (payload.highlights) {
      payload.highlights.forEach((hl) => {
        const group = document.getElementById(`heap-node-${hl.index}`);
        if (group) {
          const circle = group.querySelector("circle");
          circle.style.fill = hl.theme.fill;
          circle.style.stroke = hl.theme.stroke;
        }
      });
    }

    // Afficher les logs dans le HUD
    const logDisplay = document.getElementById("bst-log-display");
    if (message && logDisplay) {
      logDisplay.innerHTML = message;
      logDisplay.title = logDisplay.textContent || "";
    }
  }

  clear() {
    this.render(this.editor.document.heap);
    const logDisplay = document.getElementById("bst-log-display");
    if (logDisplay) {
      logDisplay.textContent = "Ready";
      logDisplay.title = "";
    }
  }
}
