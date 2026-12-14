import { describe, it, expect } from "vitest";
import { TuringMachineEditor } from "../js/features/turing/TuringMachineEditor.js";

describe("TuringMachineEditor", () => {
  it("parses read/write/move transitions and treats empty word as #", () => {
    const editor = new TuringMachineEditor("turing-svg-main");

    expect(editor.normalizeTransition("0/1/R")).toMatchObject({
      read: "0",
      write: "1",
      move: "R",
    });

    expect(editor.normalizeTransition("#/0/L")).toMatchObject({
      read: "#",
      write: "0",
      move: "L",
    });

    expect(editor.normalizeTransition(" ")).toMatchObject({
      read: "#",
      write: "#",
      move: "R",
    });
  });

  it("accepts a word when the machine reaches a final state with a valid transition", () => {
    const editor = new TuringMachineEditor("turing-svg-main");
    editor.nodes = [
      { id: "q0", x: 0, y: 0, isInitial: true, isFinal: false },
      { id: "q1", x: 120, y: 0, isInitial: false, isFinal: true },
    ];
    editor.edges = [{ from: "q0", to: "q1", read: "0", write: "1", move: "R", label: "0/1/R" }];
    editor.currentState = "q0";

    const result = editor.testWord("0");

    expect(result.accepted).toBe(true);
    expect(result.finalState).toBe("q1");
  });
});
