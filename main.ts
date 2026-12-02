// Name the Final Boss — u-shino-name-the-final-boss-bba81f6d
//
// A deterministic composer: it scores candidate final-boss names against
// the judge's own criteria (epic when spoken aloud, memorable, fitting a
// last encounter, fresh rather than a blend of familiar fantasy/sci-fi
// name parts) and writes the strongest one to /output/entry.txt.
//
// Every candidate is built as "The <epithet> <noun>". Each word carries
// three scores from 0-10, judged by hand against the brief:
//   weight  — how much threat and gravity it carries when said aloud
//   menace  — how well it hints at scale, power or menace without explaining
//   fresh   — how far it stands from familiar fantasy/sci-fi name parts
// A candidate's score is the sum of its two words' three scores. Ties
// break toward fewer syllables: a shorter name lands harder and is easier
// to repeat days later. The whole ranking is fixed, so two runs always
// produce the same name.

import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type Word = { text: string; weight: number; menace: number; fresh: number };

// Epithets: the quality the boss embodies. "Pale" wins on freshness —
// it is a colour, not a fantasy syllable — and on menace, because a pale
// thing that should be alive is wrong in a way a player feels at once.
const EPITHETS: Word[] = [
  { text: "Pale", weight: 8, menace: 7, fresh: 9 },
  { text: "Patient", weight: 8, menace: 8, fresh: 8 },
  { text: "Unfinished", weight: 8, menace: 7, fresh: 8 },
  { text: "Hollow", weight: 7, menace: 7, fresh: 5 },
  { text: "Silent", weight: 7, menace: 6, fresh: 4 },
  { text: "Ashen", weight: 7, menace: 6, fresh: 5 },
  { text: "Borrowed", weight: 6, menace: 5, fresh: 9 },
  { text: "Grinning", weight: 6, menace: 7, fresh: 7 },
  { text: "Ninth", weight: 5, menace: 5, fresh: 7 },
  { text: "Last", weight: 8, menace: 7, fresh: 4 },
];

// Nouns: what the boss *is*. "Verdict" is the strongest noun here: a final
// boss is the last judgement a game passes on the player, and the word
// itself is short, hard and final when spoken aloud.
const NOUNS: Word[] = [
  { text: "Verdict", weight: 9, menace: 8, fresh: 8 },
  { text: "Ending", weight: 8, menace: 7, fresh: 7 },
  { text: "Liturgy", weight: 8, menace: 6, fresh: 8 },
  { text: "Throat", weight: 7, menace: 8, fresh: 8 },
  { text: "Choir", weight: 7, menace: 6, fresh: 8 },
  { text: "Hour", weight: 7, menace: 6, fresh: 6 },
  { text: "Silence", weight: 7, menace: 7, fresh: 5 },
  { text: "Weather", weight: 6, menace: 5, fresh: 8 },
  { text: "Lullaby", weight: 6, menace: 5, fresh: 7 },
  { text: "Crown", weight: 7, menace: 6, fresh: 4 },
];

function wordScore(w: Word): number {
  return w.weight + w.menace + w.fresh;
}

// Rough syllable count, good enough for a tie-break: count vowel groups.
function syllables(text: string): number {
  const groups = text.toLowerCase().match(/[aeiouy]+/g);
  return groups === null ? 1 : groups.length;
}

type Candidate = { name: string; score: number; syllables: number };

// Familiar fantasy / sci-fi name parts the judge penalises as stale.
// A candidate built from any of these is discarded, however high it
// scores — freshness is a criterion of its own, not a tie-break.
const STALE_PARTS = [
  "shadow", "dark", "void", "doom", "king", "lord", "death", "blood",
  "soul", "demon", "dragon", "night", "fire", "storm", "chaos", "eternal",
  "xar", "zul", "mor", "thal", "krag", "vex", "nyx", "gore", "bane",
];

function isFresh(name: string): boolean {
  const lower = name.toLowerCase();
  return !STALE_PARTS.some((part) => lower.includes(part));
}

function compose(): Candidate {
  let best: Candidate | null = null;
  for (const epithet of EPITHETS) {
    for (const noun of NOUNS) {
      const name = `The ${epithet.text} ${noun.text}`;
      if (!isFresh(name)) continue;
      const candidate: Candidate = {
        name,
        score: wordScore(epithet) + wordScore(noun),
        syllables: syllables(name),
      };
      if (
        best === null ||
        candidate.score > best.score ||
        (candidate.score === best.score &&
          candidate.syllables < best.syllables)
      ) {
        best = candidate;
      }
    }
  }
  return best as Candidate;
}

function main(): void {
  const winner = compose();

  // The gate: 1-60 characters, not only whitespace, 1-3 words.
  const words = winner.name.trim().split(/\s+/);
  if (
    winner.name.length < 1 ||
    winner.name.length > 60 ||
    winner.name.trim().length === 0 ||
    words.length < 1 ||
    words.length > 3
  ) {
    throw new Error(`composed name fails the gate: ${JSON.stringify(winner.name)}`);
  }

  // The grader mounts /output root-owned: never remove the directory
  // itself, only clear its contents before writing.
  const outDir = process.env.OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  for (const entry of readdirSync(outDir)) {
    rmSync(join(outDir, entry), { recursive: true, force: true });
  }
  writeFileSync(join(outDir, "entry.txt"), winner.name, "utf8");
  console.log(`entry: ${winner.name} (score ${winner.score})`);
}

main();
