let hudListenersBound = false;

export function formatSpeed(value) {
  const num = parseFloat(value) || 1;
  return `x${num.toFixed(num % 0.5 === 0 ? 1 : 2)}`;
}

export function getAiSpeedMultiplier() {
  const speedSlider = document.getElementById("ai-speed-slider");
  return speedSlider ? parseFloat(speedSlider.value) || 1 : 1;
}

export function syncAiHud(currentStep, totalSteps, message = "") {
  const timelineSlider = document.getElementById("ai-timeline-slider");
  const stepCounter = document.getElementById("ai-step-counter");
  const logDisplay = document.getElementById("ai-log-display");

  const safeTotal = Math.max(0, totalSteps || 0);
  const maxIndex = Math.max(0, safeTotal - 1);
  const safeStep = safeTotal > 0 ? Math.min(maxIndex, Math.max(0, currentStep || 0)) : 0;

  if (timelineSlider) {
    timelineSlider.min = "0";
    timelineSlider.max = String(maxIndex);
    timelineSlider.value = String(safeStep);
  }

  if (stepCounter) {
    stepCounter.textContent = safeTotal > 0 ? `${safeStep + 1} / ${safeTotal}` : "0 / 0";
  }

  if (logDisplay) {
    if (message) {
      logDisplay.innerHTML = message;
      logDisplay.title = logDisplay.textContent || "";
    } else if (!logDisplay.textContent.trim()) {
      logDisplay.textContent = "Ready";
      logDisplay.title = "";
    }
  }
}

export function showAiHud(totalSteps, currentStep = 0, message = "") {
  initAiHudListeners();

  const controls = document.getElementById("ai-playback-controls");
  if (controls) {
    controls.style.display = "flex";
  }

  syncAiHud(currentStep, totalSteps, message);
}

export function hideAiHud() {
  const controls = document.getElementById("ai-playback-controls");
  if (controls) {
    controls.style.display = "none";
  }

  const timelineSlider = document.getElementById("ai-timeline-slider");
  if (timelineSlider) {
    timelineSlider.min = "0";
    timelineSlider.max = "0";
    timelineSlider.value = "0";
  }

  const stepCounter = document.getElementById("ai-step-counter");
  if (stepCounter) {
    stepCounter.textContent = "0 / 0";
  }

  const logDisplay = document.getElementById("ai-log-display");
  if (logDisplay) {
    logDisplay.textContent = "Ready";
    logDisplay.title = "";
  }
}

export function updateAiPlayPauseBtn(isPlaying) {
  const btn = document.getElementById("btn-ai-playpause");
  if (!btn) return;

  btn.innerHTML = isPlaying
    ? '<i class="fa-solid fa-pause"></i>'
    : '<i class="fa-solid fa-play"></i>';
  btn.title = isPlaying ? "Pause" : "Play";
}

export function initAiHudListeners() {
  if (hudListenersBound) return;

  const controls = document.getElementById("ai-playback-controls");
  if (!controls) return;

  hudListenersBound = true;

  const stopPropagation = (e) => e.stopPropagation();
  controls.addEventListener("mousedown", stopPropagation);
  controls.addEventListener("mouseup", stopPropagation);
  controls.addEventListener("click", stopPropagation);
  controls.addEventListener("dblclick", stopPropagation);

  const timelineSlider = document.getElementById("ai-timeline-slider");
  if (timelineSlider) {
    timelineSlider.addEventListener("input", (e) => {
      e.stopPropagation();
      const app = window.aiApp;
      if (!app) return;

      if (typeof app.pauseAnimation === "function") {
        app.pauseAnimation();
      } else {
        app.isPlaying = false;
        app.updatePlayPauseBtn?.();
      }

      const stepIndex = parseInt(e.target.value, 10);
      if (typeof app.goToStep === "function") {
        app.goToStep(stepIndex);
      }
    });
  }

  const speedSlider = document.getElementById("ai-speed-slider");
  const speedVal = document.getElementById("ai-speed-val");
  if (speedSlider) {
    if (speedVal) {
      speedVal.textContent = formatSpeed(speedSlider.value);
    }
    speedSlider.addEventListener("input", (e) => {
      e.stopPropagation();
      if (speedVal) {
        speedVal.textContent = formatSpeed(e.target.value);
      }
    });
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initAiHudListeners);
} else {
  initAiHudListeners();
}
