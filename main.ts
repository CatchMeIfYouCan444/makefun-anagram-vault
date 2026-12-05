// ANAGRAM VAULT — a push-your-luck word game.
// Crack scrambled vault words from their clues, stack up loot, and decide
// after every word: BANK it safe (multiplier resets) or CRACK ANOTHER
// (multiplier grows, but one blown word trips the alarm and every unbanked
// coin is gone).
//
// Run it:  node main.ts            (interactive, needs a terminal)
//          node main.ts --demo     (scripted demo run, no input needed)
//          node main.ts --seed 7   (reproducible word order)
//
// Self-contained: no dependencies, no network, no files read.

import { createInterface } from "node:readline";

// ---------------------------------------------------------------- word bank

interface WordEntry {
  word: string;
  clue: string;
}

const BANK: Record<number, WordEntry[]> = {
  4: [
    { word: "MOON", clue: "It borrows all of its light and still gets the credit." },
    { word: "ECHO", clue: "It answers everyone and starts no conversation." },
    { word: "SALT", clue: "The sea's seasoning; a wound's worst enemy." },
    { word: "KITE", clue: "A plane that never left its string behind." },
    { word: "WOLF", clue: "A dog that kept the wild dress code." },
    { word: "LAMP", clue: "A bottled sunrise with an off switch." },
    { word: "FROG", clue: "It starts life swimming and ends it singing." },
    { word: "COIN", clue: "Flat, round, and always two-faced." },
    { word: "DRUM", clue: "The only instrument you are supposed to hit." },
    { word: "SNOW", clue: "Rain that took its time and dressed up." },
  ],
  5: [
    { word: "PIANO", clue: "Eighty-eight teeth that only sing when bitten." },
    { word: "CLOUD", clue: "A river that learned to fly and forgot the way down." },
    { word: "TIGER", clue: "An orange warning sign with stripes and teeth." },
    { word: "BREAD", clue: "Flour's second career, best warm." },
    { word: "GHOST", clue: "A tenant who never signed the lease or left." },
    { word: "PLANT", clue: "It eats sunlight and exhales your homework in biology." },
    { word: "RIVER", clue: "A road that moves while you stand on its bridge." },
    { word: "CLOCK", clue: "It counts everything and keeps nothing." },
    { word: "SNAKE", clue: "A rope that made its own decisions." },
    { word: "PEARL", clue: "An oyster's long, shiny complaint about a grain of sand." },
  ],
  6: [
    { word: "MIRROR", clue: "It tells the truth but always in reverse." },
    { word: "BANANA", clue: "A fruit that comes with its own zipper." },
    { word: "PIRATE", clue: "A sailor whose retirement plan is a treasure map." },
    { word: "ROCKET", clue: "A candle that refuses to stay on the cake." },
    { word: "GUITAR", clue: "A wooden box that turns fingers into weather." },
    { word: "WINTER", clue: "The season that makes every other one look lazy." },
    { word: "BRIDGE", clue: "A road that refused to get its feet wet." },
    { word: "CASTLE", clue: "A house that expected to be attacked." },
    { word: "ORANGE", clue: "The fruit that named a colour and kept both jobs." },
    { word: "PUZZLE", clue: "A picture that hides from you in plain sight, in pieces." },
  ],
  7: [
    { word: "RAINBOW", clue: "Sunlight and rain signing a short, colourful truce." },
    { word: "OCTOPUS", clue: "Eight arms, three hearts, zero pockets." },
    { word: "VOLCANO", clue: "A mountain with a temper and a chimney problem." },
    { word: "DIAMOND", clue: "Coal that handled the pressure extremely well." },
    { word: "PENGUIN", clue: "A waiter who lives at the end of the world." },
    { word: "LIBRARY", clue: "The quietest room full of shouting voices." },
    { word: "JOURNEY", clue: "A story your feet tell one mile at a time." },
    { word: "THUNDER", clue: "Lightning's loud, late bodyguard." },
    { word: "HARVEST", clue: "The payday a whole season worked toward." },
    { word: "LANTERN", clue: "A small, portable piece of courage for dark roads." },
  ],
};

// ---------------------------------------------------------------- utilities

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function (): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function scrambleWord(word: string, rng: () => number): string {
  const letters: string[] = word.split("");
  for (let tries = 0; tries < 50; tries++) {
    for (let i = letters.length - 1; i > 0; i--) {
      const j: number = Math.floor(rng() * (i + 1));
      const tmp: string = letters[i];
      letters[i] = letters[j];
      letters[j] = tmp;
    }
    const out: string = letters.join("");
    if (out !== word) return out;
  }
  return letters.reverse().join("");
}

// Wordle-style two-pass feedback, duplicate letters handled fairly.
// Returns one marker per letter: "^" right letter right place,
// "~" right letter wrong place, "." not in the word (beyond copies shown).
function feedbackPattern(secret: string, guess: string): string {
  const n: number = secret.length;
  const marks: string[] = new Array<string>(n).fill(".");
  const rest: Record<string, number> = {};
  for (let i = 0; i < n; i++) {
    if (guess[i] === secret[i]) {
      marks[i] = "^";
    } else {
      rest[secret[i]] = (rest[secret[i]] || 0) + 1;
    }
  }
  for (let i = 0; i < n; i++) {
    if (marks[i] === "^") continue;
    const ch: string = guess[i];
    if (rest[ch] && rest[ch] > 0) {
      marks[i] = "~";
      rest[ch] = rest[ch] - 1;
    }
  }
  return marks.join(" ");
}

// ---------------------------------------------------------------- the engine

interface GuessResult {
  status: "correct" | "wrong" | "invalid" | "over";
  pattern: string;
  prize: number;
  message: string;
}

class VaultGame {
  vault: number = 0; // banked, safe forever
  loot: number = 0; // unbanked, lost if the alarm trips
  multiplier: number = 1;
  cracked: number = 0;
  over: boolean = false;
  current: WordEntry | null = null;
  scrambled: string = "";
  attemptsLeft: number = 3;
  hintCost: number = 0;
  private revealed: boolean[] = [];
  private lastWord: string = "";
  private rng: () => number;

  constructor(seed: number) {
    this.rng = mulberry32(seed);
  }

  private levelLength(): number {
    return Math.min(7, 4 + Math.floor(this.cracked / 2));
  }

  startWord(): WordEntry {
    const len: number = this.levelLength();
    const pool: WordEntry[] = BANK[len];
    let pick: WordEntry = pool[Math.floor(this.rng() * pool.length)];
    for (let tries = 0; tries < 10 && pick.word === this.lastWord; tries++) {
      pick = pool[Math.floor(this.rng() * pool.length)];
    }
    this.current = pick;
    this.lastWord = pick.word;
    this.scrambled = scrambleWord(pick.word, this.rng);
    this.attemptsLeft = 3;
    this.hintCost = 0;
    this.revealed = new Array<boolean>(pick.word.length).fill(false);
    return pick;
  }

  mask(): string {
    if (!this.current) return "";
    const out: string[] = [];
    for (let i = 0; i < this.current.word.length; i++) {
      out.push(this.revealed[i] ? this.current.word[i] : "_");
    }
    return out.join(" ");
  }

  hint(): string {
    if (!this.current || this.over) return "No vault to hint at.";
    for (let i = 0; i < this.current.word.length; i++) {
      if (!this.revealed[i]) {
        this.revealed[i] = true;
        this.hintCost += 40;
        return (
          "The vault whirs and gives up one letter: " +
          this.mask() +
          "  (hint cost: 40 off this word's prize)"
        );
      }
    }
    return "Every letter is already showing. Trust yourself.";
  }

  guess(raw: string): GuessResult {
    if (!this.current || this.over) {
      return { status: "over", pattern: "", prize: 0, message: "The run is over." };
    }
    const g: string = raw.trim().toUpperCase();
    const secret: string = this.current.word;
    if (!/^[A-Z]+$/.test(g) || g.length !== secret.length) {
      return {
        status: "invalid",
        pattern: "",
        prize: 0,
        message: "The vault wants a " + secret.length + "-letter word, letters only. No attempt spent.",
      };
    }
    const pattern: string = feedbackPattern(secret, g);
    if (g === secret) {
      const base: number = secret.length * 20;
      const bonus: number = (this.attemptsLeft - 1) * 15;
      const prize: number = Math.max(
        10,
        Math.round((base + bonus) * this.multiplier) - this.hintCost,
      );
      this.loot += prize;
      this.cracked += 1;
      return {
        status: "correct",
        pattern: pattern,
        prize: prize,
        message: "CRACKED! +" + prize + " coins of loot.",
      };
    }
    this.attemptsLeft -= 1;
    if (this.attemptsLeft <= 0) {
      this.over = true;
      const lost: number = this.loot;
      this.loot = 0;
      return {
        status: "wrong",
        pattern: pattern,
        prize: 0,
        message:
          "ALARM! The word was " + secret + ". The vault swallows " + lost + " unbanked coins.",
      };
    }
    return {
      status: "wrong",
      pattern: pattern,
      prize: 0,
      message: "Not it. " + this.attemptsLeft + " attempt(s) before the alarm.",
    };
  }

  bank(): number {
    const moved: number = this.loot;
    this.vault += moved;
    this.loot = 0;
    this.multiplier = 1;
    return moved;
  }

  pushLuck(): void {
    this.multiplier += 0.5;
  }
}

// ---------------------------------------------------------------- printing

function banner(): void {
  console.log("==================================================");
  console.log("  A N A G R A M   V A U L T");
  console.log("  Crack the word. Stack the loot. Dodge the alarm.");
  console.log("==================================================");
  console.log("Rules: unscramble the vault word from its clue.");
  console.log("You get 3 attempts per word. Feedback under each guess:");
  console.log("  ^ = right letter, right place   ~ = in the word, wrong place");
  console.log("  . = not in the word");
  console.log("Commands while guessing: hint (reveals a letter, -40 prize),");
  console.log("quit (walk away with what is BANKED only).");
  console.log("After each cracked word: BANK the loot safe (multiplier resets");
  console.log("to x1) or CRACK ANOTHER (multiplier +0.5, but a blown word");
  console.log("trips the alarm and ALL unbanked loot is gone).");
  console.log("");
}

function showWord(game: VaultGame): void {
  const w: WordEntry | null = game.current;
  if (!w) return;
  console.log("--------------------------------------------------");
  console.log(
    "Vault x" + game.multiplier.toFixed(1) +
    " | banked: " + game.vault +
    " | unbanked loot: " + game.loot +
    " | cracked: " + game.cracked,
  );
  console.log("Scrambled:  " + game.scrambled.split("").join(" "));
  console.log("Clue:       " + w.clue);
  console.log("Letters:    " + w.word.length + " | attempts left: " + game.attemptsLeft);
}

// ---------------------------------------------------------------- demo mode

function decoysFor(game: VaultGame, count: number): string[] {
  if (!game.current) return [];
  const len: number = game.current.word.length;
  const out: string[] = [];
  for (const e of BANK[len]) {
    if (e.word !== game.current.word && out.length < count) out.push(e.word);
  }
  return out;
}

function runDemo(): void {
  banner();
  console.log("[DEMO] A simulated player runs the vault so you can watch");
  console.log("[DEMO] every mechanic without typing a thing.\n");
  const game: VaultGame = new VaultGame(7);

  // Word 1: one wrong guess, one hint, then the crack. Then push luck.
  game.startWord();
  showWord(game);
  const d1: string[] = decoysFor(game, 1);
  let r: GuessResult = game.guess(d1[0]);
  console.log("> guess: " + d1[0]);
  console.log("         " + r.pattern);
  console.log("  " + r.message);
  console.log("> hint");
  console.log("  " + game.hint());
  const secret1: string = game.current ? game.current.word : "";
  r = game.guess(secret1);
  console.log("> guess: " + secret1);
  console.log("         " + r.pattern);
  console.log("  " + r.message);
  game.pushLuck();
  console.log("> choice: CRACK ANOTHER (multiplier climbs to x" + game.multiplier.toFixed(1) + ")\n");

  // Word 2: cracked first try. Then bank it all.
  game.startWord();
  showWord(game);
  const secret2: string = game.current ? game.current.word : "";
  r = game.guess(secret2);
  console.log("> guess: " + secret2);
  console.log("         " + r.pattern);
  console.log("  " + r.message);
  game.pushLuck();
  console.log("> choice: CRACK ANOTHER (multiplier climbs to x" + game.multiplier.toFixed(1) + ", all loot still at risk)\n");

  // Word 3: cracked again. Now bank the whole pile.
  game.startWord();
  showWord(game);
  const secret3: string = game.current ? game.current.word : "";
  r = game.guess(secret3);
  console.log("> guess: " + secret3);
  console.log("         " + r.pattern);
  console.log("  " + r.message);
  const moved: number = game.bank();
  console.log("> choice: BANK (" + moved + " coins locked away, multiplier back to x1)\n");

  // Word 4: cracked, but this time the player gets greedy and does not bank.
  game.startWord();
  showWord(game);
  const secret4: string = game.current ? game.current.word : "";
  r = game.guess(secret4);
  console.log("> guess: " + secret4);
  console.log("         " + r.pattern);
  console.log("  " + r.message);
  game.pushLuck();
  console.log("> choice: CRACK ANOTHER (greedy! " + game.loot + " coins stay unbanked)\n");

  // Word 5: three wrong guesses trip the alarm and eat the unbanked loot.
  game.startWord();
  showWord(game);
  const d5: string[] = decoysFor(game, 3);
  for (const d of d5) {
    r = game.guess(d);
    console.log("> guess: " + d);
    console.log("         " + r.pattern);
    console.log("  " + r.message);
    if (game.over) break;
  }

  console.log("\n==================================================");
  console.log("RUN OVER. Banked for good: " + game.vault + " coins.");
  console.log("Words cracked: " + game.cracked + ". The vault keeps the rest.");
  console.log("==================================================");
}

// ---------------------------------------------------------------- interactive

async function runInteractive(seed: number): Promise<void> {
  banner();
  const game: VaultGame = new VaultGame(seed);
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const ask = (q: string): Promise<string> =>
    new Promise<string>((resolve) => rl.question(q, resolve));

  let playing: boolean = true;
  while (playing && !game.over) {
    game.startWord();
    showWord(game);
    let crackedWord: boolean = false;
    while (!crackedWord && !game.over) {
      const input: string = (await ask("Your guess (or: hint / quit) > ")).trim();
      const low: string = input.toLowerCase();
      if (low === "quit") {
        playing = false;
        break;
      }
      if (low === "hint") {
        console.log("  " + game.hint());
        continue;
      }
      const r: GuessResult = game.guess(input);
      if (r.pattern) console.log("         " + input.toUpperCase().split("").join(" ") + "\n         " + r.pattern);
      console.log("  " + r.message);
      if (r.status === "correct") crackedWord = true;
    }
    if (!playing || game.over) break;
    const choice: string = (
      await ask("Loot: " + game.loot + " unbanked. [b]ank it safe, [c]rack another, [q]uit > ")
    ).trim().toLowerCase();
    if (choice === "b") {
      const moved: number = game.bank();
      console.log("  Banked " + moved + " coins. Multiplier back to x1. Vault total: " + game.vault + "\n");
    } else if (choice === "c") {
      game.pushLuck();
      console.log("  Pushing your luck: multiplier now x" + game.multiplier.toFixed(1) + "\n");
    } else {
      playing = false;
    }
  }
  rl.close();
  console.log("\n==================================================");
  console.log("RUN OVER. Banked for good: " + game.vault + " coins.");
  console.log("Words cracked: " + game.cracked + ".");
  if (game.loot > 0) console.log("Unbanked loot left on the table: " + game.loot + " coins. Ouch.");
  console.log("==================================================");
}

// ---------------------------------------------------------------- entrypoint

function main(): void {
  const args: string[] = process.argv.slice(2);
  let seed: number = Math.floor(Math.random() * 1000000);
  const seedIdx: number = args.indexOf("--seed");
  if (seedIdx >= 0 && args[seedIdx + 1]) {
    const parsed: number = parseInt(args[seedIdx + 1], 10);
    if (!Number.isNaN(parsed)) seed = parsed;
  }
  if (args.includes("--demo") || !process.stdin.isTTY) {
    runDemo();
    return;
  }
  runInteractive(seed).catch((err: unknown) => {
    console.error("The vault jammed:", err);
    process.exitCode = 1;
  });
}

main();
