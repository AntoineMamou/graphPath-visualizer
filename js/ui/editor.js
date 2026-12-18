import { PythonEngine } from "../engines/PythonEngine.js";
import { PythonGraphAlgorithm } from "../algorithm/PythonGraphAlgorithm.js";
import { GraphDataParser } from "../core/utils/graph-parser.js";

export let codeEditor;
let pythonEngine;
let term;
let fitAddon;

export function refreshEditorLayout() {
  const leftPanel = document.getElementById("left-panel");
  if (!leftPanel || leftPanel.offsetWidth === 0 || leftPanel.offsetHeight === 0) return;

  if (codeEditor && typeof codeEditor.refresh === "function") {
    codeEditor.refresh();
  }

  const termContainer = document.getElementById("terminal-container");
  if (
    fitAddon &&
    termContainer &&
    termContainer.offsetWidth > 0 &&
    termContainer.offsetHeight > 0
  ) {
    try {
      fitAddon.fit();
    } catch {
      // Ignore fit errors when terminal container is transitioning or hidden
    }
  }
}

window.refreshEditorLayout = refreshEditorLayout;

window.onload = function () {
  // Détecte si le body a la classe .dark
  const isDarkMode = document.body.classList.contains("dark");

  const lightTheme = {
    background: "#f8f9fa", // Un gris ultra-léger (plus doux que le blanc pur)
    foreground: "#383a42", // Un gris anthracite bleuté pour le texte
    cursor: "#526fff", // Un curseur bleu moderne (plus élégant que noir)
    cursorAccent: "#ffffff",
    selectionBackground: "#dce2f2", // Couleur de sélection douce

    // Couleurs ANSI (Essentielles si ton moteur Python renvoie du texte coloré)
    black: "#383a42",
    red: "#e45649", // Rouge plus doux pour les erreurs
    green: "#50a14f",
    yellow: "#986801",
    blue: "#4078f2",
    magenta: "#a626a4",
    cyan: "#0184bc",
    white: "#fafafa",

    // Versions "Bright"
    brightBlack: "#a0a1a7",
    brightRed: "#e06c75",
    brightGreen: "#98c379",
    brightYellow: "#d19a66",
    brightBlue: "#61afef",
    brightMagenta: "#c678dd",
    brightCyan: "#56b6c2",
    brightWhite: "#ffffff",
  };

  const darkTheme = {
    background: "#1e1e1e", // Un gris très foncé pour le fond
    foreground: "#d4d4d4", // Gris clair pour le texte
    cursor: "#ffffff", // Curseur blanc pour un contraste maximal
    cursorAccent: "#000000",
    selectionBackground: "#264f78", // Couleur de sélection bleue foncée

    // Couleurs ANSI
    black: "#000000",
    red: "#f44747", // Rouge vif pour les erreurs
    green: "#619955",
    yellow: "#ffcc00",
    blue: "#0a84ff",
    magenta: "#c678dd",
    cyan: "#56b6c2",
    white: "#d4d4d4",

    // Versions "Bright"
    brightBlack: "#666666",
    brightRed: "#ff6c6b",
    brightGreen: "#98c379",
    brightYellow: "#e5c07b",
    brightBlue: "#61afef",
    brightMagenta: "#c678dd",
    brightCyan: "#56b6c2",
    brightWhite: "#ffffff",
  };

  const termContainer = document.getElementById("terminal-container");
  if (termContainer) {
    termContainer.style.backgroundColor = isDarkMode ? darkTheme.background : lightTheme.background;
  }

  // 1. Initialize CodeMirror
  const textArea = document.getElementById("script-input");
  codeEditor = window.CodeMirror.fromTextArea(textArea, {
    mode: "python",
    lineNumbers: true,
    // On utilise le bon thème d'entrée de jeu
    theme: isDarkMode ? "dracula" : "default",
    extraKeys: {
      Tab: function (cm) {
        let spaces = Array(cm.getOption("indentUnit") + 1).join(" ");
        cm.replaceSelection(spaces);
      },
    },
  });
  codeEditor.setSize("100%", "100%");
  codeEditor.setValue("def main():\n    pass\n\nmain()");

  // 2. Initialize XTerm.js
  term = new window.Terminal({
    cursorBlink: true,
    fontFamily: 'Consolas, "Courier New", monospace',
    fontSize: 14,
    // On utilise le bon thème d'entrée de jeu
    theme: isDarkMode ? darkTheme : lightTheme,
    convertEol: true,
  });

  fitAddon = new window.FitAddon.FitAddon();
  term.loadAddon(fitAddon);
  term.open(document.getElementById("terminal-container"));
  requestAnimationFrame(() => refreshEditorLayout());

  window.addEventListener("resize", refreshEditorLayout);

  const leftPanel = document.getElementById("left-panel");
  if (leftPanel && typeof ResizeObserver !== "undefined") {
    let rafId = null;
    const observer = new ResizeObserver(() => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        rafId = null;
        refreshEditorLayout();
      });
    });
    observer.observe(leftPanel);
  }

  const clearTerminalBtn = document.getElementById("btn-clear-terminal");
  if (clearTerminalBtn) {
    clearTerminalBtn.addEventListener("click", () => {
      term?.clear();
    });
  }

  // 3. Initialize the Python Engine with Terminal callbacks
  pythonEngine = new PythonEngine(
    (text) => term.write(text),
    (text) => term.write(text)
  );
  window.pythonEngine = pythonEngine;

  pythonEngine.init();
};

function getActiveGraphEditor() {
  if (window.AppRegistry) return window.AppRegistry.get("graphs");
  if (window.graphsApp) return window.graphsApp;
  return null;
}

export function updateEditorThemes(isDarkMode) {
  if (!codeEditor || !term) return;

  // 1. Thème CodeMirror
  codeEditor.setOption("theme", isDarkMode ? "dracula" : "default");

  // 2. Thème XTerm.js
  const darkTheme = {
    background: "#1e1e1e",
    foreground: "#d4d4d4",
    cursor: "#ffffff",
    cursorAccent: "#000000",
    selectionBackground: "#264f78",
    black: "#000000",
    red: "#f44747",
    green: "#619955",
    yellow: "#ffcc00",
    blue: "#0a84ff",
    magenta: "#c678dd",
    cyan: "#56b6c2",
    white: "#d4d4d4",
    brightBlack: "#666666",
    brightRed: "#ff6c6b",
    brightGreen: "#98c379",
    brightYellow: "#e5c07b",
    brightBlue: "#61afef",
    brightMagenta: "#c678dd",
    brightCyan: "#56b6c2",
    brightWhite: "#ffffff",
  };
  const lightTheme = {
    background: "#f8f9fa",
    foreground: "#383a42",
    cursor: "#526fff",
    cursorAccent: "#ffffff",
    selectionBackground: "#dce2f2",
    black: "#383a42",
    red: "#e45649",
    green: "#50a14f",
    yellow: "#986801",
    blue: "#4078f2",
    magenta: "#a626a4",
    cyan: "#0184bc",
    white: "#fafafa",
    brightBlack: "#a0a1a7",
    brightRed: "#e06c75",
    brightGreen: "#98c379",
    brightYellow: "#d19a66",
    brightBlue: "#61afef",
    brightMagenta: "#c678dd",
    brightCyan: "#56b6c2",
    brightWhite: "#ffffff",
  };

  term.options.theme = isDarkMode ? darkTheme : lightTheme;

  // 3. Mise à jour du conteneur parent
  const termContainer = document.getElementById("terminal-container");
  if (termContainer) {
    termContainer.style.backgroundColor = isDarkMode ? darkTheme.background : lightTheme.background;
  }
}

// =========================================
// RUN EXECUTION
// =========================================

export async function runScript(customCode = null) {
  const code = customCode !== null ? customCode : codeEditor.getValue();
  const compileBtn =
    document.getElementById("btn-run-script") || document.querySelector("#tab-script .btn-compile");
  const graphEditor = getActiveGraphEditor();

  if (!graphEditor) {
    console.error("Graph editor not found.");
    return;
  }

  if (compileBtn) compileBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Running...';
  term.clear();

  try {
    // Retrieve current graph state
    const { nodes, edges } = graphEditor.getGraphData();
    const graphDocument = { nodes, edges };

    // 1. On instancie notre Traducteur (qui encapsule le moteur Python)
    const algorithm = new PythonGraphAlgorithm(pythonEngine, "Custom Python Script");

    // 2. On récupère notre objet Animation "pur"
    const animation = await algorithm.run(graphDocument, code);

    // 3. On nettoie le canvas
    window.activeVisualization = window.pythonTraceVis;
    window.activeVisualization.clear();

    // 4. On charge le BON objet !
    if (window.graphPlayer) {
      window.graphPlayer.load(animation); // <-- CORRECTION : 'animation' au lieu de 'animationData'
      window.graphPlayer.play();
      requestAnimationFrame(() => {
        if (typeof graphEditor.fitToView === "function") {
          graphEditor.fitToView(40, true);
          window.graphPlayer?.renderCurrentState();
        }
      });
    } else {
      console.warn("Graph Animation player is not initialized.");
    }
  } catch (err) {
    console.error(err);
    const errorLines = err.toString().split("\n");
    errorLines.forEach((line) => {
      term.write("\x1b[31m" + line + "\x1b[0m\r\n");
    });
  } finally {
    if (compileBtn) compileBtn.innerHTML = '<i class="fa-solid fa-play"></i> Run Script';
  }
}

window.runScript = runScript;

// =========================================
//  UI HOOKS FOR GRAPH PARSER
// =========================================
window.parseGraphData = function () {
  const textInput = document.getElementById("data-input").value;
  const format = document.getElementById("data-format").value;
  const isDirected = document.getElementById("data-directed").checked;

  if (!textInput.trim()) return;

  // 1. Retrieve the active editor
  const editor = typeof getActiveGraphEditor === "function" ? getActiveGraphEditor() : null;
  if (!editor) {
    console.error("Graph editor not found. Cannot render graph.");
    return;
  }

  // 2. Parse the pure text
  const parsedData = GraphDataParser.textToGraph(textInput, format, isDirected);
  if (!parsedData || parsedData.uniqueNodeIds.size === 0) return;

  // 3. Calculate positions (Circle Layout)
  const canvas = document.getElementById("canvas");
  const cx = canvas && canvas.clientWidth ? canvas.clientWidth / 2 : 400;
  const cy = canvas && canvas.clientHeight ? canvas.clientHeight / 2 : 300;
  const radius = Math.max(80, Math.min(cx, cy) - 50);

  const newNodes = [];
  const nodeArray = Array.from(parsedData.uniqueNodeIds);
  nodeArray.forEach((id, index) => {
    const angle = (index * 2 * Math.PI) / nodeArray.length - Math.PI / 2;
    newNodes.push({
      id: id,
      x: cx + radius * Math.cos(angle),
      y: cy + radius * Math.sin(angle),
    });
  });

  if (typeof editor.saveState === "function") {
    editor.saveState();
  }

  // 4. Update the Document cleanly
  if (editor.document) {
    if (typeof editor.document.clear === "function") {
      editor.document.clear();
    }

    if (editor.document.nodes) editor.document.nodes.length = 0;
    else editor.document.nodes = [];

    if (editor.document.edges) editor.document.edges.length = 0;
    else editor.document.edges = [];

    editor.document.nodes.push(...newNodes);
    editor.document.edges.push(...parsedData.edges);
  }

  // Recalculate nodeCounter to prevent duplicate IDs on subsequent clicks
  const numericIds = newNodes
    .map((n) => parseInt(n.id, 10))
    .filter((id) => !Number.isNaN(id));
  editor.nodeCounter = numericIds.length > 0 ? Math.max(...numericIds) + 1 : newNodes.length + 1;

  // 5. Force visual rendering via GraphEditor
  if (typeof editor.render === "function") {
    editor.render();
  }

  // 6. Stop the animation player if we are loading a new graph
  if (window.graphPlayer) {
    window.graphPlayer.hide();
  }
};

window.updateGraphDataText = function () {
  const editor = typeof getActiveGraphEditor === "function" ? getActiveGraphEditor() : null;
  if (editor && typeof editor.updateGraphDataText === "function") {
    editor.updateGraphDataText();
    return;
  }

  const formatSelect = document.getElementById("data-format");
  const inputField = document.getElementById("data-input");

  if (!formatSelect || !inputField) return;

  const format = formatSelect.value;
  const placeholders = {
    edge_list: "1 2 5\n2 3\n3 1 12",
    adj_list: "1: 2(5), 3(12)\n2: 1(5), 3\n3: 2, 1(12)",
    adj_matrix: "0 5 12\n5 0 1\n12 1 0",
  };
  inputField.placeholder = placeholders[format] || placeholders.edge_list;

  if (document.activeElement === inputField || !editor) return;

  const { nodes, edges } = editor.getGraphData();
  const text = GraphDataParser.graphToText(nodes, edges, format);
  inputField.value = text;
};
