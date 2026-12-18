import { CanvasEngine } from "../../core/CanvasEngine.js";
import {
  showAiHud,
  syncAiHud,
  hideAiHud,
  updateAiPlayPauseBtn,
  getAiSpeedMultiplier,
} from "./ai-hud.js";

export class KNNEditor extends CanvasEngine {
  constructor(svgId) {
    super(svgId);
    this.type = "knn";
    this.points = [];
    this.targetPoint = null;

    this.traces = [];
    this.currentStep = 0;
    this.isPlaying = false;
    this._playSessionId = 0;
    this.kNearest = [];
  }

  isEventActive() {
    const aiView = document.getElementById("view-ai");
    return window.aiApp === this && (!aiView || aiView.classList.contains("active-view"));
  }

  createNode() {}

  clearCanvas() {
    this.stopAnimation();
    this.traces = [];
    this.points = [];
    this.targetPoint = null;
    this.kNearest = [];
    this.render();
  }

  sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  getDistance(p1, p2) {
    return Math.hypot(p1.x - p2.x, p1.y - p2.y);
  }

  generateTrainingData(count = 60) {
    this.clearCanvas();
    const width = this.svg.clientWidth || 800;
    const height = this.svg.clientHeight || 600;

    for (let i = 0; i < count; i++) {
      const isClassA = Math.random() > 0.5;
      const centerX = isClassA ? width * 0.3 : width * 0.7;

      this.points.push({
        id: i,
        x: centerX + (Math.random() - 0.5) * (width * 0.5),
        y: 50 + Math.random() * (height - 100),
        category: isClassA ? "A" : "B",
      });
    }
    this.render();
  }

  spawnTargetPoint() {
    this.stopAnimation();
    const width = this.svg.clientWidth || 800;
    const height = this.svg.clientHeight || 600;

    this.targetPoint = {
      x: 100 + Math.random() * (width - 200),
      y: 100 + Math.random() * (height - 200),
      category: "UNKNOWN",
    };

    this.traces = [];
    this.kNearest = [];
    this.render();
  }

  runKNN() {
    if (this.points.length === 0 || !this.targetPoint) {
      alert("Please scatter training data and add a target point first.");
      return;
    }

    const kSlider =
      document.getElementById("knn-k-slider") || document.getElementById("ai-depth-slider");
    const K = kSlider ? parseInt(kSlider.value, 10) : 3;

    this.traces = [];
    this.currentStep = 0;

    this.targetPoint.category = "UNKNOWN";
    this.kNearest = [];

    this.captureTrace("<b>Initial State:</b> The target point (grey) needs to be classified.", []);

    let distances = this.points.map((p) => {
      return {
        point: p,
        distance: this.getDistance(this.targetPoint, p),
      };
    });

    this.captureTrace(
      "<b>Distance Calculation:</b> Measuring the Euclidean distance to all training points.",
      []
    );

    distances.sort((a, b) => a.distance - b.distance);
    const topK = distances.slice(0, K);

    const nearestPoints = topK.map((d) => d.point);

    this.captureTrace(
      `<b>Finding Neighbors:</b> Identifying the ${K} closest neighbors.`,
      nearestPoints
    );

    let counts = {};
    nearestPoints.forEach((p) => {
      counts[p.category] = (counts[p.category] || 0) + 1;
    });

    let winningCategory = null;
    let maxVotes = -1;

    for (let cat in counts) {
      if (counts[cat] > maxVotes) {
        maxVotes = counts[cat];
        winningCategory = cat;
      }
    }

    this.targetPoint.category = winningCategory;

    this.captureTrace(
      `<b>Classification:</b> The majority vote is '${winningCategory}' (${maxVotes}/${K} votes). Target is classified!`,
      nearestPoints
    );

    this.applyTrace(0);
    showAiHud(this.traces.length, 0, this.traces[0]?.message || "");
    this.isPlaying = true;
    this._playSessionId += 1;
    this.updatePlayPauseBtn();
    this.playLoop(this._playSessionId);
  }

  render() {
    Array.from(this.container.children).forEach((c) => {
      if (c.tagName !== "defs") this.container.removeChild(c);
    });

    this.container.setAttribute(
      "transform",
      `translate(${this.panX || 0}, ${this.panY || 0}) scale(${this.zoomLevel || 1})`
    );
    const svgNS = "http://www.w3.org/2000/svg";

    if (this.targetPoint && this.kNearest && this.kNearest.length > 0) {
      this.kNearest.forEach((neighbor) => {
        const line = document.createElementNS(svgNS, "line");
        line.setAttribute("x1", this.targetPoint.x);
        line.setAttribute("y1", this.targetPoint.y);
        line.setAttribute("x2", neighbor.x);
        line.setAttribute("y2", neighbor.y);

        line.style.stroke = "#475569";
        line.style.strokeWidth = "2px";
        line.style.strokeDasharray = "5, 5";
        line.style.opacity = "0.6";
        line.style.transition = "all 0.3s ease";

        this.container.appendChild(line);
      });
    }

    this.points.forEach((p) => {
      const circle = document.createElementNS(svgNS, "circle");
      circle.setAttribute("cx", p.x);
      circle.setAttribute("cy", p.y);
      circle.setAttribute("r", 6);

      circle.style.fill = p.category === "A" ? "#3B82F6" : "#F97316";
      circle.style.stroke = "#FFFFFF";
      circle.style.strokeWidth = "1.5px";

      this.container.appendChild(circle);
    });

    if (this.targetPoint) {
      const circle = document.createElementNS(svgNS, "circle");

      circle.setAttribute("id", "knn-target-node");

      circle.setAttribute("cx", this.targetPoint.x);
      circle.setAttribute("cy", this.targetPoint.y);
      circle.setAttribute("r", 10);

      if (this.targetPoint.category === "UNKNOWN") {
        circle.style.fill = "#94A3B8";
      } else {
        circle.style.fill = this.targetPoint.category === "A" ? "#3B82F6" : "#F97316";
      }

      circle.style.stroke = "#1E293B";
      circle.style.strokeWidth = "3px";
      circle.style.transition = "fill 0.3s ease";

      circle.style.cursor = "grab";
      circle.addEventListener("mousedown", (e) => this.startDragTarget(e));

      this.container.appendChild(circle);
    }
  }

  captureTrace(message = "", kNearest = []) {
    this.traces.push({
      points: JSON.parse(JSON.stringify(this.points)),
      targetPoint: JSON.parse(JSON.stringify(this.targetPoint)),
      kNearest: JSON.parse(JSON.stringify(kNearest)),
      message: message,
    });
  }

  applyTrace(index) {
    const trace = this.traces[index];
    if (!trace) return;

    this.points = JSON.parse(JSON.stringify(trace.points));
    this.targetPoint = JSON.parse(JSON.stringify(trace.targetPoint));
    this.kNearest = JSON.parse(JSON.stringify(trace.kNearest || []));

    syncAiHud(index, this.traces.length, trace.message || "");
    this.render();
  }

  async playLoop(sessionId = this._playSessionId) {
    while (
      sessionId === this._playSessionId &&
      this.isPlaying &&
      this.currentStep < this.traces.length - 1
    ) {
      const delay = 1000 / getAiSpeedMultiplier();
      await this.sleep(delay);

      if (sessionId !== this._playSessionId || !this.isPlaying) break;
      this.currentStep++;
      this.applyTrace(this.currentStep);
    }

    if (sessionId === this._playSessionId && this.currentStep >= this.traces.length - 1) {
      this.isPlaying = false;
      this.updatePlayPauseBtn();
    }
  }

  pauseAnimation() {
    this.isPlaying = false;
    this._playSessionId += 1;
    this.updatePlayPauseBtn();
  }

  goToStep(index) {
    if (!this.traces || this.traces.length === 0) return;
    const clamped = Math.max(0, Math.min(this.traces.length - 1, index));
    this.currentStep = clamped;
    this.applyTrace(clamped);
  }

  stepForward() {
    this.pauseAnimation();
    if (this.currentStep < this.traces.length - 1) {
      this.currentStep++;
      this.applyTrace(this.currentStep);
    }
  }

  stepBackward() {
    this.pauseAnimation();
    if (this.currentStep > 0) {
      this.currentStep--;
      this.applyTrace(this.currentStep);
    }
  }

  togglePlayPause() {
    if (this.isPlaying) {
      this.pauseAnimation();
      return;
    }
    if (!this.traces || this.traces.length === 0) return;
    if (this.currentStep >= this.traces.length - 1) {
      this.currentStep = 0;
      this.applyTrace(0);
    }
    this.isPlaying = true;
    this._playSessionId += 1;
    this.updatePlayPauseBtn();
    this.playLoop(this._playSessionId);
  }

  stopAnimation() {
    this._playSessionId += 1;
    this.isPlaying = false;
    this.currentStep = 0;
    this.updatePlayPauseBtn();

    this.traces = [];
    this.kNearest = [];

    if (this.targetPoint) {
      this.targetPoint.category = "UNKNOWN";
    }

    this.render();
    hideAiHud();
  }

  resetAnimation() {
    this._playSessionId += 1;
    this.isPlaying = false;
    this.currentStep = 0;
    this.updatePlayPauseBtn();

    if (this.targetPoint) {
      this.targetPoint.category = "UNKNOWN";
    }
    this.kNearest = [];

    syncAiHud(0, this.traces.length, this.traces[0]?.message || "Ready");
    this.render();
  }

  updatePlayPauseBtn() {
    updateAiPlayPauseBtn(this.isPlaying);
  }

  startDragTarget(e) {
    e.preventDefault();
    e.stopPropagation();

    if (this.isPlaying) {
      this.stopAnimation();
    }

    this.isDraggingTarget = true;

    this._dragMove = this.handleDragMove.bind(this);
    this._dragEnd = this.handleDragEnd.bind(this);

    document.addEventListener("mousemove", this._dragMove);
    document.addEventListener("mouseup", this._dragEnd);
  }

  handleDragMove(e) {
    if (!this.isDraggingTarget || !this.targetPoint) return;

    const rect = this.svg.getBoundingClientRect();

    const x = (e.clientX - rect.left - (this.panX || 0)) / (this.zoomLevel || 1);
    const y = (e.clientY - rect.top - (this.panY || 0)) / (this.zoomLevel || 1);

    this.targetPoint.x = x;
    this.targetPoint.y = y;

    this.targetPoint.category = "UNKNOWN";
    this.traces = [];
    this.kNearest = [];

    const targetNode = document.getElementById("knn-target-node");
    if (targetNode) {
      targetNode.setAttribute("cx", x);
      targetNode.setAttribute("cy", y);

      targetNode.style.fill = "#94A3B8";
    }
  }

  handleDragEnd() {
    this.isDraggingTarget = false;

    document.removeEventListener("mousemove", this._dragMove);
    document.removeEventListener("mouseup", this._dragEnd);
  }
}
