import { GraphDocument } from "./GraphDocuments.js";

export class AutomataDocument extends GraphDocument {
  constructor() {
    super(); // Initialise this.nodes et this.edges du GraphDocument parent
    this.initialState = null;
    this.finalStates = new Set();
    this.epsilonSymbol = "ε";
  }

  // --- GESTION DE L'ÉTAT INITIAL ---

  setInitialState(nodeId) {
    if (!this.getNode(nodeId)) {
      console.warn(`Node ${nodeId} n'existe pas.`);
      return;
    }
    this.initialState = nodeId;
  }

  getInitialState() {
    return this.initialState;
  }

  // --- GESTION DES ÉTATS FINAUX ---

  toggleFinalState(nodeId) {
    if (!this.getNode(nodeId)) return;

    if (this.finalStates.has(nodeId)) {
      this.finalStates.delete(nodeId);
    } else {
      this.finalStates.add(nodeId);
    }
  }

  isFinalState(nodeId) {
    return this.finalStates.has(nodeId);
  }

  // --- SURCHARGE DES MÉTHODES PARENTES (Nettoyage) ---

  // Si on supprime un noeud, il faut s'assurer qu'il ne reste pas
  // défini comme état initial ou final.
  removeNode(nodeId) {
    super.removeNode(nodeId); // Appelle la suppression du GraphDocument

    if (this.initialState === nodeId) {
      this.initialState = null;
    }
    this.finalStates.delete(nodeId);
  }

  clear() {
    super.clear();
    this.initialState = null;
    this.finalStates.clear();
  }

  // --- UTILITAIRES D'AUTOMATES ---

  getTransitionsFrom(nodeId) {
    // Retourne toutes les arêtes partant de cet état
    return this.edges.filter((edge) => edge.from === nodeId);
  }

  getAlphabet() {
    // Déduit l'alphabet utilisé en lisant toutes les étiquettes des transitions
    const alphabet = new Set();
    this.edges.forEach((edge) => {
      // Si on utilise des labels séparés par des virgules (ex: "a, b")
      const symbols = edge.label ? edge.label.split(",").map((s) => s.trim()) : [];
      symbols.forEach((sym) => {
        if (sym !== this.epsilonSymbol && sym !== "") {
          alphabet.add(sym);
        }
      });
    });
    return Array.from(alphabet);
  }
}
