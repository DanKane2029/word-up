import { describe, expect, it } from "vitest";

import { mergeKeyboardStates, scoreGuess, type TileState } from "./scoring";

describe("scoreGuess", () => {
  it("marks an exact match all correct", () => {
    expect(scoreGuess("crane", "crane")).toEqual([
      "correct",
      "correct",
      "correct",
      "correct",
      "correct",
    ]);
  });

  it("marks a guess sharing no letters all absent", () => {
    expect(scoreGuess("crumb", "sleet")).toEqual([
      "absent",
      "absent",
      "absent",
      "absent",
      "absent",
    ]);
  });

  it("marks misplaced letters present", () => {
    // Anagrams: every letter is shared, and only the a happens to line up.
    expect(scoreGuess("stale", "least")).toEqual([
      "present", // s
      "present", // t
      "correct", // a
      "present", // l
      "present", // e
    ]);
  });

  describe("duplicate letters", () => {
    it("marks only as many copies present as the answer actually has", () => {
      // `lemon` has a single l, so exactly one of alley's two l tiles pays out.
      expect(scoreGuess("alley", "lemon")).toEqual([
        "absent", // a
        "present", // l — claims the answer's only l
        "absent", // l — nothing left to claim
        "present", // e
        "absent", // y
      ]);
    });

    it("does not mark a duplicate present when its only copy is already correct", () => {
      // This is the case the original single-pass logic got wrong: `those` has
      // one e, matched exactly at the last position, so the leading e's must
      // both be absent rather than yellow.
      expect(scoreGuess("eerie", "those")).toEqual([
        "absent", // e — the answer's only e is claimed below
        "absent", // e
        "absent", // r
        "absent", // i
        "correct", // e
      ]);
    });

    it("pays out both copies when the answer has two", () => {
      // `melee` has three e's; one is matched exactly, leaving enough for the
      // guess's leading e to come back present.
      expect(scoreGuess("eagle", "melee")).toEqual([
        "present", // e
        "absent", // a
        "absent", // g
        "present", // l
        "correct", // e
      ]);
    });

    it("resolves exact matches before misplaced ones regardless of position", () => {
      // b at index 2 and e at index 3 match exactly; the leading b and a then
      // claim the answer's remaining b and a.
      expect(scoreGuess("babes", "abbey")).toEqual([
        "present", // b
        "present", // a
        "correct", // b
        "correct", // e
        "absent", // s
      ]);
    });

    it("gives the answer's only copy to the exact match, not an earlier tile", () => {
      // `tulip` has a single l, at index 2. Pass 1 claims it for the guess's
      // matching l, so the l at index 0 has nothing left and must be absent —
      // even though it comes first.
      expect(scoreGuess("lolly", "tulip")).toEqual([
        "absent", // l
        "absent", // o
        "correct", // l
        "absent", // l
        "absent", // y
      ]);
    });
  });

  it("rejects a length mismatch rather than scoring nonsense", () => {
    expect(() => scoreGuess("four", "fives")).toThrow(/same length/);
  });
});

describe("mergeKeyboardStates", () => {
  const merge = (
    previous: Array<[string, TileState]>,
    guess: string,
    states: TileState[],
  ): Array<[string, TileState]> => [...mergeKeyboardStates(new Map(previous), guess, states)];

  it("records states for letters not seen before", () => {
    expect(merge([], "ab", ["correct", "absent"])).toEqual([
      ["a", "correct"],
      ["b", "absent"],
    ]);
  });

  it("upgrades absent to present to correct", () => {
    expect(merge([["a", "absent"]], "a", ["present"])).toEqual([["a", "present"]]);
    expect(merge([["a", "present"]], "a", ["correct"])).toEqual([["a", "correct"]]);
  });

  it("never downgrades a letter already known to be correct", () => {
    // A letter shown green must not revert when a later guess places it wrongly.
    expect(merge([["a", "correct"]], "a", ["present"])).toEqual([["a", "correct"]]);
    expect(merge([["a", "correct"]], "a", ["absent"])).toEqual([["a", "correct"]]);
    expect(merge([["a", "present"]], "a", ["absent"])).toEqual([["a", "present"]]);
  });

  it("takes the best state when a letter repeats within one guess", () => {
    // Order within the guess must not decide the outcome.
    expect(merge([], "aa", ["absent", "correct"])).toEqual([["a", "correct"]]);
    expect(merge([], "aa", ["correct", "absent"])).toEqual([["a", "correct"]]);
  });

  it("does not mutate the map it is given", () => {
    const previous = new Map<string, TileState>([["a", "absent"]]);
    mergeKeyboardStates(previous, "a", ["correct"]);
    expect(previous.get("a")).toBe("absent");
  });
});
