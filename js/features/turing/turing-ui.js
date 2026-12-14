const getTuringApp = () => window.turingApp;

export function testTuringWord() {
  const turingApp = getTuringApp();
  if (!turingApp || turingApp.nodes.length === 0) {
    alert("Create a Turing machine first.");
    return;
  }

  const input = document.getElementById("turing-word-input");
  const badge = document.getElementById("turing-test-result");
  const word = (input ? input.value : "").trim();

  if (!badge) return;

  badge.style.display = "block";
  badge.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Testing...';
  badge.style.color = "var(--text-muted)";
  badge.style.backgroundColor = "transparent";

  const result = turingApp.startSimulation
    ? turingApp.startSimulation(word)
    : turingApp.testWord(word);

  if (result.accepted) {
    badge.innerHTML = `<i class="fa-solid fa-check-circle"></i> ${result.message}`;
    badge.style.color = "#065F46";
    badge.style.backgroundColor = "#D1FAE5";
  } else {
    badge.innerHTML = `<i class="fa-solid fa-circle-xmark"></i> ${result.message || result.error}`;
    badge.style.color = "#991B1B";
    badge.style.backgroundColor = "#FEE2E2";
  }
}

export function stepTuringWord() {
  const turingApp = getTuringApp();
  if (!turingApp) return;

  const step = turingApp.stepSimulation ? turingApp.stepSimulation() : null;
  if (!step) return;

  const badge = document.getElementById("turing-test-result");
  if (badge) {
    badge.style.display = "block";
    badge.innerHTML = `<i class="fa-solid fa-step-forward"></i> ${step.message}`;
    badge.style.color = "#1D4ED8";
    badge.style.backgroundColor = "#DBEAFE";
  }
}

export function runTuringWord() {
  const turingApp = getTuringApp();
  if (!turingApp) return;

  const result = turingApp.runSimulation
    ? turingApp.runSimulation()
    : turingApp.testWord((document.getElementById("turing-word-input") || {}).value || "");
  const badge = document.getElementById("turing-test-result");
  if (!badge) return;

  badge.style.display = "block";
  badge.innerHTML = `<i class="fa-solid fa-${result && result.accepted ? "check-circle" : "circle-xmark"}"></i> ${result.message || "Simulation complete."}`;
  badge.style.color = result && result.accepted ? "#065F46" : "#991B1B";
  badge.style.backgroundColor = result && result.accepted ? "#D1FAE5" : "#FEE2E2";
}

export function clearTuringMachine() {
  const turingApp = getTuringApp();
  if (!turingApp) return;

  turingApp.nodes = [];
  turingApp.edges = [];
  turingApp.nodeCounter = 0;
  turingApp.tape = ["#", "#", "#"];
  turingApp.headPosition = 1;
  turingApp.currentState = "q0";
  turingApp.render();

  const input = document.getElementById("turing-word-input");
  const badge = document.getElementById("turing-test-result");
  if (input) input.value = "";
  if (badge) badge.style.display = "none";
}

export function switchTuringTab(tabId, clickedBtn) {
  document
    .querySelectorAll("#view-turing .tab-btn")
    .forEach((btn) => btn.classList.remove("active"));
  document.querySelectorAll("#view-turing .tab-content").forEach((panel) => {
    panel.style.display = "none";
  });

  const target = document.getElementById(`turing-tab-${tabId}`);
  if (target) target.style.display = "block";
  if (clickedBtn) clickedBtn.classList.add("active");
}

window.testTuringWord = testTuringWord;
window.stepTuringWord = stepTuringWord;
window.runTuringWord = runTuringWord;
window.clearTuringMachine = clearTuringMachine;
window.switchTuringTab = switchTuringTab;
