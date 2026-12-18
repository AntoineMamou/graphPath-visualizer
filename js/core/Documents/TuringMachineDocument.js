import { AutomataDocument } from "./AutomataDocument.js";

export class TuringMachineDocument extends AutomataDocument {
  constructor() {
    super(); // Récupère nodes, edges, initialState, finalStates
    this.blankSymbol = "#";
  }

  // --- SPÉCIALISATION DES TRANSITIONS ---

  /**
   * Ajoute une transition spécifique à la Machine de Turing.
   * L'arête embarque un objet "turingData" pour séparer la logique de l'affichage.
   */
  addTransition(
    fromId,
    toId,
    readSymbol = this.blankSymbol,
    writeSymbol = this.blankSymbol,
    direction = "R"
  ) {
    const edge = {
      id: `e${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      from: fromId,
      to: toId,
      // On conserve un label "string" pour l'affichage visuel ou l'export
      label: `${readSymbol} → ${writeSymbol}, ${direction}`,
      turingData: {
        read: readSymbol,
        write: writeSymbol,
        direction: direction.toUpperCase(),
      },
    };
    this.addEdge(edge);
  }

  /**
   * Cœur du simulateur : détermine quelle arête suivre depuis un état en lisant un symbole.
   */
  getTransition(stateId, readSymbol) {
    const edgesFromState = this.getTransitionsFrom(stateId);

    // On cherche l'arête qui exige de lire le symbole exact actuellement sous la tête
    return edgesFromState.find((edge) => edge.turingData && edge.turingData.read === readSymbol);
  }

  // --- SURCHARGE DES UTILITAIRES ---

  /**
   * Calcule dynamiquement l'alphabet du ruban (Γ).
   * Remplace getAlphabet() de l'AutomataDocument pour inclure les symboles écrits.
   */
  getAlphabet() {
    const alphabet = new Set();
    alphabet.add(this.blankSymbol); // Le symbole blanc fait toujours partie du ruban

    this.edges.forEach((edge) => {
      if (edge.turingData) {
        alphabet.add(edge.turingData.read);
        alphabet.add(edge.turingData.write);
      }
    });

    return Array.from(alphabet);
  }

  /**
   * S'assure que la machine est valide avant de lancer une simulation.
   */
  validateMachine() {
    if (!this.initialState) {
      return { isValid: false, error: "La machine n'a pas d'état initial." };
    }

    // Vérification du déterminisme (indispensable pour une machine de Turing standard)
    for (const node of this.nodes) {
      const transitions = this.getTransitionsFrom(node.id);
      const seenSymbols = new Set();

      for (const edge of transitions) {
        if (!edge.turingData) continue;

        if (seenSymbols.has(edge.turingData.read)) {
          return {
            isValid: false,
            error: `L'état ${node.id} est non-déterministe. Il possède plusieurs transitions lisant le symbole '${edge.turingData.read}'.`,
          };
        }
        seenSymbols.add(edge.turingData.read);
      }
    }

    return { isValid: true };
  }
}
