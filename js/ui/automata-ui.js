import { GraphLayout } from "../core/GraphLayout.js";
import { RegexParser } from "../features/automata/RegexParser.js";
import { RegexCompiler } from "../features/automata/RegexCompiler.js";
import { EpsilonRemover } from "../features/automata/EpsilonRemover.js";
import { Determinizer } from "../features/automata/Determinizer.js";
import { RegexExtractor } from "../features/automata/RegexExtractor.js";
import { DFAMinimizer } from "../features/automata/DFAMinimizer.js";
import { NFASimulator } from "../features/automata/NFASimulator.js";
import { AutomataEquivalence } from "../features/automata/AutomataEquivalence.js";
import { AutomataCompleteness } from "../features/automata/AutomataCompleteness.js";

const getAutomataApp = () => window.automataApp;

function getSynchronizedNodes(doc) {
  return doc.nodes.map((node) => ({
    ...node,
    isInitial: doc.getInitialState() === node.id,
    isFinal: doc.isFinalState(node.id),
  }));
}

function hydrateAutomataDocument(automataApp, nodes, edges) {
  const doc = automataApp.document;
  doc.initialState = null;
  doc.finalStates = new Set();

  doc.nodes = (nodes || []).map((node) => {
    if (node.isInitial) {
      doc.initialState = node.id;
    }
    if (node.isFinal) {
      doc.finalStates.add(node.id);
    }
    const cleanNode = { ...node };
    delete cleanNode.isInitial;
    delete cleanNode.isFinal;
    return cleanNode;
  });

  doc.edges = (edges || []).map((edge, idx) => ({
    ...edge,
    id: edge.id || `e_${Date.now()}_${idx}`,
  }));

  automataApp.selectedStateForEdge = null;
  automataApp.selectedEdgeIndex = null;
}

export function relayoutAutomaton() {
  const automataApp = getAutomataApp();
  if (!automataApp || !automataApp.document || automataApp.document.nodes.length === 0) return;

  automataApp.saveState();
  GraphLayout.applyLayout(automataApp.document.nodes, automataApp.document.edges);
  automataApp.render();
}

// 1. Fonction pour tester le mot avec l'animation
export async function testAutomataWord() {
  const automataApp = getAutomataApp();
  if (!automataApp || automataApp.document.nodes.length === 0) {
    alert("Veuillez d'abord dessiner un automate !");
    return;
  }

  const word = document.getElementById("automata-word-input").value.trim();
  const badge = document.getElementById("test-result-badge");

  // Affiche l'état "En cours de calcul"
  badge.style.display = "block";
  badge.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Test en cours...';
  badge.style.color = "var(--text-muted)";
  badge.style.backgroundColor = "transparent";

  // Lance l'animation asynchrone depuis AutomataEditor.js
  const result = await automataApp.testWord(word);

  // Met à jour le badge selon le succès ou l'échec
  if (result.accepted) {
    badge.innerHTML = `<i class="fa-solid fa-check-circle"></i> ${result.message}`;
    badge.style.color = "#065F46"; // Texte Vert
    badge.style.backgroundColor = "#D1FAE5"; // Fond Vert
  } else {
    badge.innerHTML = `<i class="fa-solid fa-circle-xmark"></i> ${result.error}`;
    badge.style.color = "#991B1B"; // Texte Rouge
    badge.style.backgroundColor = "#FEE2E2"; // Fond Rouge
  }
}

// 2. Fonction pour nettoyer complètement le canvas de l'automate
export function clearAutomata() {
  const automataApp = getAutomataApp();
  if (automataApp) {
    automataApp.saveState();
    automataApp.document.clear(); // Utilise la méthode native du Document
    automataApp.nodeCounter = 0;
    automataApp.render();

    // Cache le badge de résultat
    document.getElementById("test-result-badge").style.display = "none";
    document.getElementById("automata-word-input").value = "";
  }
}

export function generateAutomatonFromRegex() {
  const regexInput = document.getElementById("regex-input").value.trim();
  if (!regexInput) {
    alert("Please enter a Regular Expression.");
    return;
  }

  try {
    const postfix = RegexParser.toPostfix(regexInput);
    const compiler = new RegexCompiler();
    const generatedAutomaton = compiler.compile(postfix);

    const automataApp = getAutomataApp();
    if (automataApp) {
      automataApp.saveState();

      // Mise à jour via le document
      hydrateAutomataDocument(automataApp, generatedAutomaton.nodes, generatedAutomaton.edges);
      automataApp.nodeCounter = generatedAutomaton.nodes.length;

      automataApp.panX = 0;
      automataApp.panY = 0;
      automataApp.zoomLevel = 1;

      automataApp.render();
      document.getElementById("test-result-badge").style.display = "none";
    }
  } catch (error) {
    alert("Syntax Error in Regular Expression. Please check your parentheses and operators.");
    console.error(error);
  }
}

export function removeEpsilonFromAutomaton() {
  const automataApp = getAutomataApp();
  if (!automataApp || automataApp.document.nodes.length === 0) return;

  automataApp.saveState();

  // On passe les données synchronisées du document
  const result = EpsilonRemover.remove(
    getSynchronizedNodes(automataApp.document),
    automataApp.document.edges
  );

  hydrateAutomataDocument(automataApp, result.nodes, result.edges);
  automataApp.render();

  console.log("Epsilon transitions supprimées avec succès !");
}

export function determinizeAutomaton() {
  const automataApp = getAutomataApp();
  if (!automataApp || automataApp.document.nodes.length === 0) return;

  const hasEpsilon = automataApp.document.edges.some(
    (e) => (e.label || "").includes("ε") || e.label === ""
  );
  if (hasEpsilon) {
    alert(
      "Attention : Cet algorithme s'applique sur un NFA sans epsilon-transitions. Veuillez d'abord cliquer sur 'Remove ε-transitions'."
    );
    return;
  }

  automataApp.saveState();

  const result = Determinizer.determinize(
    getSynchronizedNodes(automataApp.document),
    automataApp.document.edges
  );

  hydrateAutomataDocument(automataApp, result.nodes, result.edges);

  automataApp.render();
  console.log("Automate déterminisé !");
}

export function switchAutomataTab(tabId, clickedBtn) {
  document.getElementById("tab-test").style.display = "none";
  document.getElementById("tab-batch").style.display = "none";
  document.getElementById("tab-build").style.display = "none";
  document.getElementById("tab-analyze").style.display = "none";

  const btns = document.querySelectorAll("#view-automata .tab-btn");
  btns.forEach((btn) => btn.classList.remove("active"));

  document.getElementById("tab-" + tabId).style.display = "block";
  clickedBtn.classList.add("active");
}

export function handleRevealRegex() {
  const automataApp = getAutomataApp();
  if (!automataApp || automataApp.document.nodes.length === 0) return;

  const extractor = new RegexExtractor(
    getSynchronizedNodes(automataApp.document),
    automataApp.document.edges
  );
  const regex = extractor.getRegex();

  const resultContainer = document.getElementById("regex-result-container");
  const outputElement = document.getElementById("regex-output");

  outputElement.textContent = regex;
  resultContainer.style.display = "block";
}

export function minimizeAutomaton() {
  const automataApp = getAutomataApp();
  if (!automataApp || automataApp.document.nodes.length === 0) return;

  automataApp.saveState();

  const result = DFAMinimizer.minimize(
    getSynchronizedNodes(automataApp.document),
    automataApp.document.edges
  );

  hydrateAutomataDocument(automataApp, result.nodes, result.edges);
  automataApp.render();

  setTimeout(() => {
    if (typeof relayoutAutomaton === "function") {
      relayoutAutomaton();
    }
  }, 400);
}

export const runBatchWordTests = () => {
  const automataApp = getAutomataApp();
  const textarea = document.getElementById("batch-words-input");
  const resultsContainer = document.getElementById("batch-results-container");
  const tbody = document.getElementById("batch-results-body");

  const rawText = textarea.value;
  if (!rawText.trim()) return;

  const words = rawText.split("\n").map((w) => w.trim());

  // L'appel à getExpandedGraph() doit aussi être mis à jour dans AutomataEditor.js
  const expandedGraph = automataApp.getExpandedGraph();

  const simulator = new NFASimulator(expandedGraph.nodes, expandedGraph.edges);
  tbody.innerHTML = "";

  words.forEach((word) => {
    if (word === "" && words.length > 1 && !rawText.includes("\n\n")) {
      return;
    }

    const result = simulator.simulateStepByStep(word);

    const tr = document.createElement("tr");
    tr.style.borderBottom = "1px solid var(--border-color)";

    const tdWord = document.createElement("td");
    tdWord.style.padding = "8px 4px";
    tdWord.style.fontFamily = "monospace";
    tdWord.textContent = word === "" ? "ε (empty)" : word;

    const tdResult = document.createElement("td");
    tdResult.style.padding = "8px 4px";
    tdResult.style.fontWeight = "bold";

    if (result.accepted) {
      tdResult.style.color = "#10B981";
      tdResult.innerHTML = '<i class="fa-solid fa-check-circle"></i> Accepted';
    } else {
      tdResult.style.color = "#EF4444";
      tdResult.innerHTML = '<i class="fa-solid fa-times-circle"></i> Rejected';
    }

    tr.appendChild(tdWord);
    tr.appendChild(tdResult);
    tbody.appendChild(tr);
  });

  resultsContainer.style.display = "block";
};

window.referenceAutomatonData = null;
window.referenceAutomatonVisual = null;

export const setReferenceAutomaton = () => {
  const automataApp = getAutomataApp();
  window.referenceAutomatonData = automataApp.getExpandedGraph();

  const mainSvg = document.getElementById("auto-svg-main");
  window.referenceAutomatonVisual = mainSvg.innerHTML;

  const btnSave = document.getElementById("btn-save-ref");
  btnSave.innerHTML = '<i class="fa-solid fa-rotate"></i> Update Ref (A)';

  const btnCompare = document.getElementById("btn-compare-automata");
  btnCompare.disabled = false;
  btnCompare.style.opacity = "1";
  btnCompare.style.cursor = "pointer";

  const btnView = document.getElementById("btn-view-ref");
  btnView.style.display = "flex";

  const resultBox = document.getElementById("equiv-result-container");
  resultBox.style.display = "block";
  resultBox.style.backgroundColor = "var(--bg-main)";
  resultBox.style.color = "var(--text-primary)";
  resultBox.innerHTML =
    '<i class="fa-solid fa-check"></i> Automaton A saved in memory. You can now modify the canvas to build Automaton B.';
};

export const compareWithReference = () => {
  if (!window.referenceAutomatonData) return;

  const automataApp = getAutomataApp();
  const currentAutomatonData = automataApp.getExpandedGraph();
  const resultBox = document.getElementById("equiv-result-container");

  const result = AutomataEquivalence.check(window.referenceAutomatonData, currentAutomatonData);

  resultBox.style.display = "block";

  if (result.equivalent) {
    resultBox.style.backgroundColor = "#D1FAE5";
    resultBox.style.color = "#065F46";
    resultBox.innerHTML =
      '<strong><i class="fa-solid fa-check-double"></i> Equivalent!</strong><br>Both automata accept exactly the same language.';
  } else {
    resultBox.style.backgroundColor = "#FEE2E2";
    resultBox.style.color = "#991B1B";

    const statusA = result.acceptedByA
      ? '<span style="color: #10B981; font-weight: bold;"><i class="fa-solid fa-check"></i> Accepted</span>'
      : '<span style="color: #EF4444; font-weight: bold;"><i class="fa-solid fa-xmark"></i> Rejected</span>';

    const statusB = result.acceptedByB
      ? '<span style="color: #10B981; font-weight: bold;"><i class="fa-solid fa-check"></i> Accepted</span>'
      : '<span style="color: #EF4444; font-weight: bold;"><i class="fa-solid fa-xmark"></i> Rejected</span>';

    resultBox.innerHTML = `
            <strong><i class="fa-solid fa-triangle-exclamation"></i> Not Equivalent</strong><br>
            Counter-example found: <span style="font-family: monospace; background: rgba(255,255,255,0.6); padding: 2px 6px; border-radius: 4px; font-weight: bold; margin-left: 4px;">${result.counterExample}</span>
            
            <div style="margin-top: 10px; background: rgba(255,255,255,0.4); padding: 8px 12px; border-radius: 6px; border: 1px solid rgba(153, 27, 27, 0.2); display: flex; flex-direction: column; gap: 6px;">
                <div style="display: flex; justify-content: space-between;">
                    <span><strong>Automaton A</strong> (Reference):</span>
                    <span>${statusA}</span>
                </div>
                <div style="height: 1px; background: rgba(153, 27, 27, 0.1);"></div>
                <div style="display: flex; justify-content: space-between;">
                    <span><strong>Automaton B</strong> (Current):</span>
                    <span>${statusB}</span>
                </div>
            </div>
        `;
  }
};

export const viewReferenceAutomaton = () => {
  if (!window.referenceAutomatonVisual) return;
  const svgContainer = document.getElementById("ref-automaton-svg");
  svgContainer.innerHTML = window.referenceAutomatonVisual;
  document.getElementById("ref-automaton-modal").style.display = "flex";
};

export const extractAlphabetFromGraph = () => {
  const automataApp = getAutomataApp();
  let alphabet = new Set();

  automataApp.document.edges.forEach((e) => {
    if (e.label && e.label !== "ε") {
      e.label.split(",").forEach((char) => {
        const cleanChar = char.trim();
        if (cleanChar.length > 0) alphabet.add(cleanChar);
      });
    }
  });

  const input = document.getElementById("alphabet-input");
  input.value = Array.from(alphabet).sort().join(", ");

  input.style.backgroundColor = "#D1FAE5";
  setTimeout(() => (input.style.backgroundColor = "var(--editor-bg)"), 300);
};

const getSymbolsOnCanvas = (edges) => {
  let symbols = new Set();
  edges.forEach((e) => {
    if (e.label && e.label !== "ε") {
      e.label.split(",").forEach((char) => {
        const cleanChar = char.trim();
        if (cleanChar.length > 0) symbols.add(cleanChar);
      });
    }
  });
  return Array.from(symbols);
};

export const checkCompleteness = () => {
  const automataApp = getAutomataApp();
  const alphabetStr = document.getElementById("alphabet-input").value;
  const alphabet = AutomataCompleteness.parseAlphabet(alphabetStr);
  const resultBox = document.getElementById("completeness-result");

  if (alphabet.length === 0) {
    resultBox.style.display = "block";
    resultBox.style.backgroundColor = "#FEF3C7";
    resultBox.style.color = "#B45309";
    resultBox.innerHTML =
      '<i class="fa-solid fa-triangle-exclamation"></i> Please define the alphabet (Σ) first.';
    return;
  }

  const canvasSymbols = getSymbolsOnCanvas(automataApp.document.edges);
  const alienSymbols = canvasSymbols.filter((sym) => !alphabet.includes(sym));

  if (alienSymbols.length > 0) {
    automataApp.resetAllColors();
    resultBox.style.display = "block";
    resultBox.style.backgroundColor = "#FEE2E2";
    resultBox.style.color = "#991B1B";
    resultBox.innerHTML = `<strong><i class="fa-solid fa-ban"></i> Invalid Alphabet</strong><br>Found symbols on the canvas that are not in your defined alphabet Σ: <span style="font-family: monospace; font-weight: bold;">${alienSymbols.join(", ")}</span>`;
    return;
  }

  const { isComplete, incompleteStates } = AutomataCompleteness.check(
    automataApp.document.nodes,
    automataApp.document.edges,
    alphabet
  );

  automataApp.resetAllColors();
  resultBox.style.display = "block";

  if (isComplete) {
    resultBox.style.backgroundColor = "#D1FAE5";
    resultBox.style.color = "#065F46";
    resultBox.innerHTML =
      '<strong><i class="fa-solid fa-check-circle"></i> Complete!</strong><br>Every state has a transition for all symbols in Σ.';
  } else {
    resultBox.style.backgroundColor = "#FEE2E2";
    resultBox.style.color = "#991B1B";

    let missingHtml =
      '<strong><i class="fa-solid fa-circle-exclamation"></i> Incomplete Automaton</strong><br><ul style="margin: 5px 0 0 20px; padding: 0;">';

    const nodeIdsToHighlight = [];
    incompleteStates.forEach((state) => {
      missingHtml += `<li>State <b>${state.id}</b> is missing: <span style="font-family: monospace;">${state.missing.join(", ")}</span></li>`;
      nodeIdsToHighlight.push(state.id);
    });
    missingHtml += "</ul>";
    resultBox.innerHTML = missingHtml;

    automataApp.highlightMultipleNodes(nodeIdsToHighlight, "state-error", "#FECACA", "#EF4444");
  }
};

export const makeAutomatonComplete = () => {
  const automataApp = getAutomataApp();
  const alphabetStr = document.getElementById("alphabet-input").value;
  const alphabet = AutomataCompleteness.parseAlphabet(alphabetStr);
  const resultBox = document.getElementById("completeness-result");

  if (alphabet.length === 0) {
    resultBox.style.display = "block";
    resultBox.style.backgroundColor = "#FEF3C7";
    resultBox.style.color = "#B45309";
    resultBox.innerHTML =
      '<i class="fa-solid fa-triangle-exclamation"></i> Please define the alphabet (Σ) first.';
    return;
  }

  const canvasSymbols = getSymbolsOnCanvas(automataApp.document.edges);
  const alienSymbols = canvasSymbols.filter((sym) => !alphabet.includes(sym));

  if (alienSymbols.length > 0) {
    automataApp.resetAllColors();
    resultBox.style.display = "block";
    resultBox.style.backgroundColor = "#FEE2E2";
    resultBox.style.color = "#991B1B";
    resultBox.innerHTML = `<strong><i class="fa-solid fa-ban"></i> Invalid Alphabet</strong><br>Cannot complete automaton. Unknown symbols found: <span style="font-family: monospace; font-weight: bold;">${alienSymbols.join(", ")}</span>`;
    return;
  }

  automataApp.saveState();

  const result = AutomataCompleteness.makeComplete(
    getSynchronizedNodes(automataApp.document),
    automataApp.document.edges,
    alphabet
  );

  if (result.trapAdded) {
    hydrateAutomataDocument(automataApp, result.nodes, result.edges);
    automataApp.render();
    checkCompleteness();
  } else {
    checkCompleteness();
  }
};

// expose automata handlers to inline HTML
window.relayoutAutomaton = relayoutAutomaton;
window.testAutomataWord = testAutomataWord;
window.clearAutomata = clearAutomata;
window.generateAutomatonFromRegex = generateAutomatonFromRegex;
window.removeEpsilonFromAutomaton = removeEpsilonFromAutomaton;
window.determinizeAutomaton = determinizeAutomaton;
window.switchAutomataTab = switchAutomataTab;
window.handleRevealRegex = handleRevealRegex;
window.minimizeAutomaton = minimizeAutomaton;
window.runBatchWordTests = runBatchWordTests;
window.setReferenceAutomaton = setReferenceAutomaton;
window.compareWithReference = compareWithReference;
window.viewReferenceAutomaton = viewReferenceAutomaton;
window.extractAlphabetFromGraph = extractAlphabetFromGraph;
window.checkCompleteness = checkCompleteness;
window.makeAutomatonComplete = makeAutomatonComplete;

document.addEventListener("DOMContentLoaded", () => {
  const defaultTabBtn = document.querySelector(".tabs-header .tab-btn");
  if (defaultTabBtn) {
    switchAutomataTab("test", defaultTabBtn);
  }
});
