import { GenericAutomataEditor } from "./GenericAutomataEditor.js";
import { NFASimulator } from "./NFASimulator.js";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export class AutomataEditor extends GenericAutomataEditor {
  constructor(svgId) {
    super(svgId);
  }

  getExportData() {
    return {
      nodes: this.document.nodes,
      edges: this.document.edges,
      initialState: this.document.getInitialState(),
      finalStates: Array.from(this.document.finalStates),
    };
  }

  setGraphData(data) {
    this.saveState();
    this.document.nodes = data.nodes || [];
    this.document.edges = data.edges || [];
    this.document.initialState = data.initialState ?? null;
    this.document.finalStates = new Set(Array.isArray(data.finalStates) ? data.finalStates : []);
    this.nodeCounter = data.nodeIdCounter || this.document.nodes.length;
    this.selectedStateForEdge = null;
    this.selectedEdgeIndex = null;
    this.render();
  }

  getExpandedGraph() {
    // 1. RECONSTRUCTION DES NOEUDS POUR LE SIMULATEUR
    // On injecte dynamiquement isInitial et isFinal en interrogeant le Document
    let expandedNodes = this.document.nodes.map((n) => ({
      ...n,
      isInitial: this.document.getInitialState() === n.id,
      isFinal: this.document.isFinalState(n.id),
    }));

    let expandedEdges = [];
    let hiddenIdCounter = 0;

    // 2. UTILISATION DE this.document.edges
    this.document.edges.forEach((edge) => {
      const parts = edge.label
        .split(",")
        .map((s) => s.trim())
        .filter((s) => s !== "");

      parts.forEach((part) => {
        if (edge.isSequence && part.length > 1 && part !== "ε") {
          const chars = part.split("");
          let currentFrom = edge.from;

          for (let i = 0; i < chars.length; i++) {
            let nextTo;
            if (i === chars.length - 1) {
              nextTo = edge.to;
            } else {
              nextTo = `hidden_${edge.from}_${edge.to}_${hiddenIdCounter++}`;
              // Les noeuds cachés ne sont ni initiaux ni finaux
              expandedNodes.push({ id: nextTo, isInitial: false, isFinal: false, isHidden: true });
            }

            expandedEdges.push({ from: currentFrom, to: nextTo, label: chars[i] });
            currentFrom = nextTo;
          }
        } else {
          expandedEdges.push({ from: edge.from, to: edge.to, label: part });
        }
      });
    });

    return { nodes: expandedNodes, edges: expandedEdges };
  }

  resetAllColors() {
    // Remplacement de this.nodes par this.document.nodes
    this.document.nodes.forEach((n) => {
      const el = document.getElementById(`auto-node-${n.id}`);
      if (el) {
        el.className.baseVal = "";
        el.style.fill = "var(--container-bg, #FFFFFF)";
        el.style.stroke = "var(--circle-stroke, #334155)";
        el.style.strokeWidth = "3px";
      }
      const inner = document.getElementById(`auto-node-inner-${n.id}`);
      if (inner) inner.style.stroke = "var(--circle-stroke, #334155)";
    });
  }

  async highlightMultipleNodes(nodeIds, className, fallbackFill, fallbackStroke) {
    nodeIds.forEach((nodeId) => {
      const circle = document.getElementById(`auto-node-${nodeId}`);
      if (circle) {
        circle.className.baseVal = className;
        circle.style.fill = fallbackFill;
        circle.style.stroke = fallbackStroke;
        circle.style.strokeWidth = "4px";

        const inner = document.getElementById(`auto-node-inner-${nodeId}`);
        if (inner) inner.style.stroke = fallbackStroke;
      }
    });
  }

  async testWord(word) {
    this.resetAllColors();

    const expandedGraph = this.getExpandedGraph();

    // Le simulateur recevra bien les noeuds avec isInitial = true/false
    const simulator = new NFASimulator(expandedGraph.nodes, expandedGraph.edges);
    const result = simulator.simulateStepByStep(word);

    if (result.trace.length === 0) {
      return { accepted: false, error: result.error };
    }

    for (let i = 0; i < result.trace.length; i++) {
      const step = result.trace[i];
      await this.highlightMultipleNodes(step.activeStates, "state-active", "#FEF3C7", "#F59E0B");
      await sleep(500);

      if (i < result.trace.length - 1) {
        this.resetAllColors();
      }
    }

    const finalActiveStates = result.finalActiveStates || [];

    if (result.accepted) {
      const winningStates = finalActiveStates.filter(
        // On interroge proprement le document
        (id) => this.document.isFinalState(id)
      );
      await this.highlightMultipleNodes(winningStates, "state-success", "#D1FAE5", "#10B981");
      return { accepted: true, message: result.message };
    }

    const failedStates = result.trace[result.trace.length - 1].activeStates;
    await this.highlightMultipleNodes(failedStates, "state-error", "#FECACA", "#EF4444");
    return { accepted: false, error: result.error || result.message };
  }
}
