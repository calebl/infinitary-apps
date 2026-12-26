import { PrivateDetailFinder } from "@shared/privateDetails";
import { describe, expect, it } from "vitest";
import { detailsIn, hideIn } from "./privateDetails";

/**
 * The ask: "In a shared card, a computer's name is hidden whether its apostrophe is written curly or straight." macOS
 * names a computer Sam’s MacBook Pro, and a card that said Sam's MacBook Pro kept a person's first name readable.
 *
 * Formal verification, bounded check. The rule: however the computer and the card each write a name's apostrophes, a
 * shared card hides the name whole, leaves the words around it readable, and lists it once, which shows it again as the
 * card wrote it. Every pair of writings runs, for a name with one apostrophe and a name with two, at seven places in a card.
 */

const MARK = "•••••";
const APOSTROPHES = ["'", "’", "‘", "‛", "‚", "ʼ"];
/** A script writes a straight apostrophe inside its own quotes with a backslash before it. */
const IN_A_CARD = [...APOSTROPHES, "\\'"];
/** Two names, cut where their apostrophes go. */
const NAMES = [
  ["Sam", "s MacBook Pro"],
  ["Sam O", "Brien", "s Mac"],
];

/** Words an author may hide, cut the same way. */
const WORDS = [
  ["Sam O", "Brien"],
  ["Sam O", "Brien", "s Bakery"],
];

/** Every way to write `parts` with one of `apostrophes` between each two. */
function writings([first = "", ...rest]: readonly string[], apostrophes: readonly string[]) {
  return rest.reduce(
    (written, part) =>
      written.flatMap((start) => apostrophes.map((apostrophe) => start + apostrophe + part)),
    [first],
  );
}

/** One card's text naming a computer at seven places, once as the computer writes the name itself. */
const card = (name: string, held: string) =>
  [
    name,
    held,
    `It runs on ${name}, as before.`,
    `Read ${name}'s log.`,
    `It’s ‘${name}’ now.`,
    `say('${name}');`,
    `Open /Volumes/${name}.`,
  ].join("\n");
const HIDDEN = [
  MARK,
  MARK,
  `It runs on ${MARK}, as before.`,
  `Read ${MARK}'s log.`,
  `It’s ‘${MARK}’ now.`,
  `say('${MARK}');`,
  `Open ${MARK}.`,
].join("\n");

describe("a computer's name in a shared copy", () => {
  it("is hidden whole, listed once and shown again as written, for every pair of apostrophes", () => {
    for (const parts of NAMES)
      for (const held of writings(parts, APOSTROPHES)) {
        const finder = new PrivateDetailFinder([held]);
        for (const name of writings(parts, IN_A_CARD)) {
          const text = card(name, held);
          const said = `the computer named ${held}, the card saying ${name}`;
          expect(hideIn(finder, text, new Set(), []), said).toBe(HIDDEN);
          const details = detailsIn(finder, [text], new Set());
          expect(
            details.map(({ kind, count }) => [kind, count]),
            said,
          ).toEqual([
            ["computer", 6],
            ["path", 1],
          ]);
          expect(hideIn(finder, text, new Set(details.map(({ id }) => id)), []), said).toBe(text);
        }
      }
  });

  it("stays apart from words that only resemble it, whichever apostrophe the computer writes", () => {
    for (const held of writings(["Sam", "s MacBook Pro"], APOSTROPHES)) {
      const finder = new PrivateDetailFinder([held]);
      for (const text of [
        "Sams MacBook Pro",
        "Sam s MacBook Pro",
        'Sam"s MacBook Pro',
        "Sam's MacBook Prose",
        "Osam's MacBook Pro",
        "Sam's MacBook Air",
      ])
        expect(hideIn(finder, text, new Set(), []), `the computer named ${held}`).toBe(text);
    }
  });

  it("stays shown in a saved link whose author showed it", () => {
    const finder = new PrivateDetailFinder(["Sam’s MacBook Pro"]);
    // As links kept it while only the computer's own writing was found: the first 16 digits of its SHA-256.
    const kept = new Set(["computer-7ee146d67ea9c15b"]);
    expect(hideIn(finder, "Print on Sam’s MacBook Pro.", kept, [])).toBe(
      "Print on Sam’s MacBook Pro.",
    );
  });
});

/**
 * The ask: "In a shared card, a word its author types under Words to hide is hidden whether its apostrophe is written
 * curly or straight." With O'Brien typed, a card that said O’Brien kept the name readable.
 *
 * Formal verification, bounded check. The rule: however the author and the card each write the apostrophes in a word the
 * author hides, a shared card hides the word whole everywhere it appears, in any case, and leaves the words around it as
 * the card wrote them. Every pair of writings runs, for words with one apostrophe and with two, at seven places.
 */
describe("a word its author hides in a shared copy", () => {
  const finder = new PrivateDetailFinder([]);
  const hiding = (text: string, words: string[]) => hideIn(finder, text, new Set(), words);

  it("is hidden whole everywhere, for every pair of apostrophes", () => {
    for (const parts of WORDS)
      for (const typed of writings(parts, APOSTROPHES))
        for (const written of writings(parts, IN_A_CARD)) {
          const text = [
            written,
            `Ask ${written}, or don’t.`,
            `Read ${written}'s "late" order.`,
            `It’s ‘${written}’ and “${written}” now.`,
            `say('${written}');`,
            written.toUpperCase(),
          ].join("\n");
          const hidden = [
            MARK,
            `Ask ${MARK}, or don’t.`,
            `Read ${MARK}'s "late" order.`,
            `It’s ‘${MARK}’ and “${MARK}” now.`,
            `say('${MARK}');`,
            MARK,
          ].join("\n");
          const said = `the author typing ${typed}, the card saying ${written}`;
          expect(hiding(text, [typed]), said).toBe(hidden);
          // A shorter word that starts this one never leaves the rest of it readable.
          expect(hiding(text, ["Sam", typed]), said).toBe(hidden);
        }
  });

  it("stays apart from words that only resemble it, whichever apostrophe the author types", () => {
    for (const typed of writings(["O", "Brien"], APOSTROPHES))
      for (const text of ["OBrien", "O Brien", 'O"Brien', "O’Brian", "O'Bri"])
        expect(hiding(text, [typed]), `the author typing ${typed}`).toBe(text);
  });
});
