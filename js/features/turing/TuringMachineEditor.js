import { GenericAutomataEditor } from "../automata/GenericAutomataEditor.js";
import { TuringMachineDocument } from "../../core/Documents/TuringMachineDocument.js";

export class TuringMachineEditor extends GenericAutomataEditor {
  constructor(svgId) {
    super(svgId);

    // 1. INJECTION DU DOCUMENT SPÉCIALISÉ TURING
    this.document = new TuringMachineDocument();

    // 2. INITIALISATION DE LA MODALE TURING
    this.initTransitionModal();
  }

  // --- MODALE SPÉCIFIQUE MACHINE DE TURING ---
  initTransitionModal() {
    if (document.getElementById("tm-transition-modal")) return;

    const modalHtml = `
      <div id="tm-transition-modal" class="modal-overlay" style="display: none; z-index: 10000;">
        <div class="modal-content" style="max-width: 400px">
          
          <div class="modal-header">
            <h3><i class="fa-solid fa-tape"></i> Transition Turing</h3>
            <button id="tm-btn-close" class="icon-btn"><i class="fa-solid fa-xmark"></i></button>
          </div>
          
          <div class="modal-body">
            <p style="font-size: 13.5px; color: var(--text-muted); margin-bottom: 15px">
              Configurez les symboles pour cette transition. Laissez vide pour <b>#</b>.
            </p>

            <div style="margin-bottom: 15px">
              <span style="font-size: 13.5px; font-weight: 600; color: var(--text-primary); margin-bottom: 5px; display: block;">Symbole lu :</span>
              <input type="text" id="tm-read-symbol" autocomplete="off" placeholder="ex: a" maxlength="1" style="width: 100%; padding: 8px 12px; border-radius: 6px; border: 1px solid var(--canvas-border, #cbd5e1); background: var(--editor-bg, #ffffff); color: var(--text-primary); font-family: monospace; font-size: 1rem; box-sizing: border-box; outline: none;" />
            </div>

            <div style="margin-bottom: 20px">
              <span style="font-size: 13.5px; font-weight: 600; color: var(--text-primary); margin-bottom: 5px; display: block;">Symbole à écrire :</span>
              <input type="text" id="tm-write-symbol" autocomplete="off" placeholder="ex: b" maxlength="1" style="width: 100%; padding: 8px 12px; border-radius: 6px; border: 1px solid var(--canvas-border, #cbd5e1); background: var(--editor-bg, #ffffff); color: var(--text-primary); font-family: monospace; font-size: 1rem; box-sizing: border-box; outline: none;" />
            </div>

            <!-- Nouveaux boutons de Direction (Remplacent le Select buggé) -->
            <div style="margin-bottom: 20px; display: flex; align-items: center; justify-content: space-between; padding: 12px; background: var(--bg-main, #f8fafc); border: 1px solid var(--border-color, #e2e8f0); border-radius: 8px;">
              <div style="display: flex; flex-direction: column; padding-right: 15px">
                <span style="font-size: 13.5px; font-weight: 600; color: var(--text-primary); margin-bottom: 2px;">Direction</span>
                <span style="font-size: 11.5px; color: var(--text-muted, #64748b); line-height: 1.3">Déplacement de la tête</span>
              </div>
              <div style="display: flex; gap: 8px;">
                <button type="button" id="tm-dir-L" style="padding: 6px 12px; border: 2px solid var(--border-color); background: var(--editor-bg); border-radius: 6px; cursor: pointer; font-weight: bold; color: var(--text-muted);">L (Gauche)</button>
                <button type="button" id="tm-dir-R" style="padding: 6px 12px; border: 2px solid var(--brand-main); background: var(--brand-light); border-radius: 6px; cursor: pointer; font-weight: bold; color: var(--brand-main);">R (Droite)</button>
              </div>
            </div>

            <div style="text-align: right">
              <button id="tm-btn-cancel" class="player-btn" style="margin-right: 10px">Annuler</button>
              <button id="tm-btn-save" class="player-btn btn-play-active">Enregistrer</button>
            </div>
          </div>
          
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML("beforeend", modalHtml);
  }

  async openLabelModal(defaultRead = "", defaultWrite = "", defaultDir = "R") {
    return new Promise((resolve) => {
      const modal = document.getElementById("tm-transition-modal");
      const readInput = document.getElementById("tm-read-symbol");
      const writeInput = document.getElementById("tm-write-symbol");
      const btnSave = document.getElementById("tm-btn-save");
      const btnCancel = document.getElementById("tm-btn-cancel");
      const btnClose = document.getElementById("tm-btn-close");

      const btnL = document.getElementById("tm-dir-L");
      const btnR = document.getElementById("tm-dir-R");

      let currentDir = defaultDir;

      // Fonction pour mettre à jour l'apparence des boutons de direction
      const updateDirButtons = () => {
        if (currentDir === "L") {
          btnL.style.borderColor = "var(--brand-main)";
          btnL.style.background = "var(--brand-light)";
          btnL.style.color = "var(--brand-main)";
          btnR.style.borderColor = "var(--border-color)";
          btnR.style.background = "var(--editor-bg)";
          btnR.style.color = "var(--text-muted)";
        } else {
          btnR.style.borderColor = "var(--brand-main)";
          btnR.style.background = "var(--brand-light)";
          btnR.style.color = "var(--brand-main)";
          btnL.style.borderColor = "var(--border-color)";
          btnL.style.background = "var(--editor-bg)";
          btnL.style.color = "var(--text-muted)";
        }
      };

      btnL.onclick = () => {
        currentDir = "L";
        updateDirButtons();
      };
      btnR.onclick = () => {
        currentDir = "R";
        updateDirButtons();
      };

      modal.style.display = "flex";
      readInput.value = defaultRead === "#" ? "" : defaultRead;
      writeInput.value = defaultWrite === "#" ? "" : defaultWrite;
      updateDirButtons();

      readInput.focus();

      const cleanup = () => {
        modal.style.display = "none";
        btnSave.onclick = null;
        btnCancel.onclick = null;
        btnClose.onclick = null;
        btnL.onclick = null;
        btnR.onclick = null;
        modal.onmousedown = null;
        readInput.onkeydown = null;
        writeInput.onkeydown = null;
      };

      const confirm = () => {
        cleanup();
        resolve({
          read: readInput.value.trim() || "#",
          write: writeInput.value.trim() || "#",
          direction: currentDir,
        });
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

      const handleKey = (e) => {
        if (e.key === "Enter") confirm();
        if (e.key === "Escape") cancel();
      };

      readInput.onkeydown = handleKey;
      writeInput.onkeydown = handleKey;
    });
  }

  async createEdge(fromId, toId) {
    const result = await this.openLabelModal();

    if (result !== null) {
      this.saveState();
      this.document.addTransition(fromId, toId, result.read, result.write, result.direction);
      this.render();
    }
  }

  async editEdgeLabel(edgeIndex) {
    const edge = this.document.edges[edgeIndex];
    if (!edge) return;

    const tData = edge.turingData || { read: "#", write: "#", direction: "R" };
    const result = await this.openLabelModal(tData.read, tData.write, tData.direction);

    if (result === null) return;

    this.saveState();
    edge.turingData = { read: result.read, write: result.write, direction: result.direction };
    edge.label = `${result.read} → ${result.write}, ${result.direction}`;

    this.render();
  }
}
