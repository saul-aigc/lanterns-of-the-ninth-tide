// Lanterns of the Ninth Tide — game summary, card list validation and hand-in.
// Zero dependencies. Run with Node 22 (type stripping is built in):  node main.ts
// Besides printing the summary and validating the cards, it copies game/ and screenshots/ into the
// output directory (MAKEFUN_OUTPUT_DIR, /output by default) and writes dossier.json there through the
// vendored library. Exit code 0 means every check passed and the dossier was written.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve, sep } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

type Kind = 'creature' | 'spell';
type School = 'moon' | 'sun' | 'neutral';
type Rarity = 'common' | 'rare' | 'epic' | 'legendary';
type Keyword = 'swift' | 'guard';
type Phase = 'New' | 'Waxing' | 'Full' | 'Waning';

interface CardEffect {
  type: 'damage' | 'heal' | 'draw' | 'buff' | 'aoe' | 'shield' | 'allbuff';
  amount?: number;
  amountFull?: number; // used instead of amount during Full Moon
  amountNew?: number;  // used instead of amount during New Moon
  target?: 'any' | 'creature' | 'friendly' | 'hero';
  power?: number;
  health?: number;
  swift?: boolean;
  shield?: number;
}

interface CardDef {
  id: string;
  name: string;
  kind: Kind;
  school: School;
  rarity: Rarity;
  cost: number;
  power?: number;
  health?: number;
  keywords: Keyword[];
  text: string;
  flavor: string;
  effect?: CardEffect;  // spells: what the card does
  arrival?: CardEffect; // creatures: when played
  chain?: CardEffect;   // any card: when it is the third (or later) card of the turn
  lantern?: CardEffect; // creatures: when they die
  copies: number;       // copies in the draft pool
}

const RULES = {
  players: 2, life: 20, deckSize: 20, openingHand: 4, handLimit: 7,
  energyPerTurn: 1, maxEnergy: 8, boardSlots: 4, chainAt: 3, minDistinctCards: 22,
  moonCycle: ['New', 'Waxing', 'Full', 'Waning'] as Phase[],
  moonDiscountPhase: 'Full' as Phase, sunDiscountPhase: 'New' as Phase, discount: 1
};

// The card pool. Every duel drafts the same 20 cards for both keepers out of it.
const CARDS: CardDef[] = [
  { id: 'sprite', name: 'Tidepool Sprite', kind: 'creature', school: 'moon', rarity: 'common', cost: 1, power: 1, health: 2, keywords: [], text: 'Lantern: gain 1 shield.', flavor: 'It sips the sea and exhales moonbeams.', lantern: { type: 'shield', amount: 1 }, copies: 2 },
  { id: 'gull', name: 'Ember Gull', kind: 'creature', school: 'sun', rarity: 'common', cost: 1, power: 2, health: 1, keywords: ['swift'], text: 'Swift — can attack immediately.', flavor: 'It steals sparks from unwatched lanterns.', copies: 2 },
  { id: 'ferryman', name: 'Reedlight Ferryman', kind: 'creature', school: 'neutral', rarity: 'common', cost: 2, power: 2, health: 3, keywords: [], text: '', flavor: 'He never asks your destination; the current does.', copies: 2 },
  { id: 'serpent', name: 'Mistvine Serpent', kind: 'creature', school: 'moon', rarity: 'common', cost: 2, power: 1, health: 4, keywords: ['guard'], text: 'Guard — enemies must attack this first.', flavor: 'Older than any map, and far less lost.', copies: 2 },
  { id: 'wickwright', name: 'Wickwright', kind: 'creature', school: 'sun', rarity: 'common', cost: 2, power: 1, health: 3, keywords: [], text: 'Lantern: gain 2 shield.', flavor: 'He trims every wick but his own.', lantern: { type: 'shield', amount: 2 }, copies: 2 },
  { id: 'bellfounder', name: 'Bellfounder', kind: 'creature', school: 'neutral', rarity: 'common', cost: 3, power: 3, health: 3, keywords: [], text: 'Arrival: gain 2 shield.', flavor: 'One strike and the whole bay wakes.', arrival: { type: 'shield', amount: 2 }, copies: 2 },
  { id: 'keeper', name: 'Lantern Keeper', kind: 'creature', school: 'sun', rarity: 'rare', cost: 3, power: 2, health: 3, keywords: [], text: 'Arrival: restore 3 life.', flavor: 'Every light she tends is a promise kept.', arrival: { type: 'heal', amount: 3 }, copies: 1 },
  { id: 'dancer', name: 'Shoal Dancer', kind: 'creature', school: 'moon', rarity: 'rare', cost: 3, power: 3, health: 2, keywords: ['swift'], text: 'Swift — can attack immediately.', flavor: 'Between two waves there is room to dance.', copies: 1 },
  { id: 'lurker', name: 'Undertow Lurker', kind: 'creature', school: 'moon', rarity: 'rare', cost: 3, power: 2, health: 5, keywords: [], text: 'Chain: deal 2 damage to the enemy hero.', flavor: 'It only moves when the third wave turns.', chain: { type: 'damage', amount: 2, target: 'hero' }, copies: 1 },
  { id: 'heron', name: 'Duskheron', kind: 'creature', school: 'neutral', rarity: 'rare', cost: 4, power: 3, health: 4, keywords: [], text: 'Arrival: draw a card.', flavor: 'It fishes the dark with a lantern tied to its bill.', arrival: { type: 'draw', amount: 1 }, copies: 1 },
  { id: 'guardian', name: 'Saltplate Guardian', kind: 'creature', school: 'sun', rarity: 'rare', cost: 4, power: 3, health: 5, keywords: ['guard'], text: 'Guard — enemies must attack this first.', flavor: 'The tide breaks. The plate holds.', copies: 1 },
  { id: 'oracle', name: 'Moonlit Oracle', kind: 'creature', school: 'moon', rarity: 'epic', cost: 5, power: 4, health: 5, keywords: [], text: 'Lantern: draw 2 cards.', flavor: 'She reads the tide like a letter already sent.', lantern: { type: 'draw', amount: 2 }, copies: 1 },
  { id: 'leviathan', name: 'Ninth Tide Leviathan', kind: 'creature', school: 'moon', rarity: 'legendary', cost: 6, power: 6, health: 6, keywords: [], text: 'Arrival: deal 2 damage to all enemy creatures.', flavor: 'When the ninth tide rises, it gathers every lost lantern.', arrival: { type: 'aoe', amount: 2 }, copies: 1 },
  { id: 'moonbeam', name: 'Moonbeam', kind: 'spell', school: 'moon', rarity: 'common', cost: 1, keywords: [], text: 'Deal 2 damage to any target. Full Moon: 3 instead.', flavor: 'A thin silver thread, pulled tight.', effect: { type: 'damage', amount: 2, amountFull: 3, target: 'any' }, copies: 2 },
  { id: 'emberlash', name: 'Emberlash', kind: 'spell', school: 'sun', rarity: 'common', cost: 2, keywords: [], text: 'Deal 3 damage to a creature. New Moon: 4 instead.', flavor: 'A whip of coals, borrowed from the sun.', effect: { type: 'damage', amount: 3, amountNew: 4, target: 'creature' }, copies: 2 },
  { id: 'tidalmend', name: 'Tidal Mend', kind: 'spell', school: 'moon', rarity: 'common', cost: 1, keywords: [], text: 'Restore 4 life to your hero. Full Moon: 6 instead.', flavor: 'The sea returns what it borrows.', effect: { type: 'heal', amount: 4, amountFull: 6 }, copies: 2 },
  { id: 'scroll', name: 'Driftwood Scroll', kind: 'spell', school: 'neutral', rarity: 'common', cost: 2, keywords: [], text: 'Draw 2 cards.', flavor: 'Salt-stained, and still legible.', effect: { type: 'draw', amount: 2 }, copies: 2 },
  { id: 'ward', name: 'Warding Light', kind: 'spell', school: 'sun', rarity: 'common', cost: 1, keywords: [], text: 'Gain 3 shield. Chain: draw a card.', flavor: 'A lantern held against the dark.', effect: { type: 'shield', amount: 3 }, chain: { type: 'draw', amount: 1 }, copies: 2 },
  { id: 'surge', name: 'Tide Surge', kind: 'spell', school: 'moon', rarity: 'rare', cost: 2, keywords: [], text: 'Deal 1 damage to all enemy creatures. Chain: draw a card.', flavor: 'The third wave is always the hungry one.', effect: { type: 'aoe', amount: 1 }, chain: { type: 'draw', amount: 1 }, copies: 1 },
  { id: 'gildedwick', name: 'Gilded Wick', kind: 'spell', school: 'sun', rarity: 'rare', cost: 2, keywords: [], text: 'Give a friendly creature +2/+2 and Swift.', flavor: 'Trim the wick and the flame leaps.', effect: { type: 'buff', power: 2, health: 2, swift: true, target: 'friendly' }, copies: 1 },
  { id: 'tidecaller', name: "Tidecaller's Flute", kind: 'spell', school: 'neutral', rarity: 'rare', cost: 3, keywords: [], text: 'Give all your creatures +1/+1.', flavor: 'The sea has never learned to sit still.', effect: { type: 'allbuff', power: 1, health: 1 }, copies: 1 },
  { id: 'riptide', name: 'Riptide', kind: 'spell', school: 'moon', rarity: 'epic', cost: 3, keywords: [], text: 'Deal 2 damage to all enemy creatures.', flavor: "The sea's answer, all at once.", effect: { type: 'aoe', amount: 2 }, copies: 1 },
  { id: 'daybreak', name: 'Daybreak Lance', kind: 'spell', school: 'sun', rarity: 'epic', cost: 4, keywords: [], text: 'Deal 5 damage to any target. New Moon: 6 instead.', flavor: 'Dawn arrives like a thrown spear.', effect: { type: 'damage', amount: 5, amountNew: 6, target: 'any' }, copies: 1 },
  { id: 'lastlight', name: 'Last Light', kind: 'spell', school: 'sun', rarity: 'legendary', cost: 5, keywords: [], text: 'Deal 3 damage to all enemy creatures and gain 3 shield.', flavor: 'When the ninth lantern gutters, the sea itself remembers.', effect: { type: 'aoe', amount: 3, shield: 3 }, copies: 1 }
];

function effectiveCost(card: CardDef, phase: Phase): number {
  const off = (card.school === 'moon' && phase === RULES.moonDiscountPhase) || (card.school === 'sun' && phase === RULES.sunDiscountPhase);
  return Math.max(0, card.cost - (off ? RULES.discount : 0));
}

function validate(): { ok: boolean; lines: string[] } {
  const errors: string[] = [];
  const notes: string[] = [];
  const check = (cond: boolean, msg: string) => { (cond ? notes : errors).push((cond ? 'PASS  ' : 'FAIL  ') + msg); };
  const pool = CARDS.reduce((s, c) => s + c.copies, 0);
  const names = CARDS.map(c => c.name), ids = CARDS.map(c => c.id);
  const creatures = CARDS.filter(c => c.kind === 'creature'), spells = CARDS.filter(c => c.kind === 'spell');

  check(CARDS.length >= RULES.minDistinctCards, `at least ${RULES.minDistinctCards} distinct cards (found ${CARDS.length})`);
  check(RULES.deckSize === 20, `each duel drafts a deck of ${RULES.deckSize} cards`);
  check(pool >= RULES.deckSize + 5, `the draft pool is larger than a deck (${pool} cards)`);
  check(new Set(names).size === names.length, 'every card name is unique');
  check(new Set(ids).size === ids.length, 'every card id is unique');
  check(CARDS.every(c => c.copies === 1 || c.copies === 2), 'every card has one or two copies in the pool');
  check(CARDS.every(c => Number.isInteger(c.cost) && c.cost >= 1 && c.cost <= RULES.maxEnergy), 'base costs are integers between 1 and the 8-energy cap');
  check(CARDS.every(c => RULES.moonCycle.every(p => effectiveCost(c, p) >= 0 && effectiveCost(c, p) <= RULES.maxEnergy)), 'discounted costs stay within 0..8 in every moon phase');
  check(creatures.every(c => (c.power ?? 0) > 0 && (c.health ?? 0) > 0), 'creatures have positive power and health');
  check(spells.every(c => !!c.effect && c.power === undefined && c.health === undefined), 'spells define an effect and no combat stats');
  check(CARDS.every(c => (c.kind === 'creature' ? !c.effect : !c.arrival && !c.lantern)), 'creatures only use Arrival and Lantern lines, spells only use spell effects');
  check(CARDS.every(c => c.flavor.trim().length > 0 && !c.flavor.includes('\n')), 'every card has one line of flavor text');
  check(CARDS.every(c => c.keywords.every(k => k === 'swift' || k === 'guard')), 'only the keywords Swift and Guard are used');
  const spellTypes = new Set(spells.map(c => c.effect!.type));
  check(['damage', 'heal', 'draw', 'buff'].every(t => spellTypes.has(t as CardEffect['type'])), 'spells cover damage, heal, draw and buff roles');
  check(CARDS.filter(c => c.chain).length >= 2, 'Tide Chain appears on at least two cards');
  check(CARDS.filter(c => c.lantern).length >= 2, 'Lantern appears on at least two cards');
  check(CARDS.every(c => !c.chain || c.text.includes('Chain')), 'every Chain effect is spelled out on its card');
  check(CARDS.every(c => !c.lantern || c.text.includes('Lantern')), 'every Lantern effect is spelled out on its card');
  const avgCost = CARDS.reduce((s, c) => s + c.cost * c.copies, 0) / pool;
  check(avgCost >= 1.5 && avgCost <= 4, `average pool cost is playable (${avgCost.toFixed(2)})`);
  check(creatures.reduce((s, c) => s + c.copies, 0) >= 8 && spells.reduce((s, c) => s + c.copies, 0) >= 6, 'the pool holds enough creatures and spells for a balanced draft');

  return { ok: errors.length === 0, lines: [...notes, ...errors] };
}

function pad(s: string, n: number): string { return s.length >= n ? s : s + ' '.repeat(n - s.length); }

function printSummary(): void {
  const out = console.log;
  const pool = CARDS.reduce((s, c) => s + c.copies, 0);
  out('LANTERNS OF THE NINTH TIDE');
  out('=========================');
  out('A duel between two tide-keepers on a moonlit sea. You against the AI keeper Niora.');
  out('');
  out('Rules summary');
  out(`  Life ${RULES.life} each · ${RULES.deckSize} cards drafted from a ${pool}-card pool · opening hand ${RULES.openingHand} · hand limit ${RULES.handLimit}`);
  out(`  +${RULES.energyPerTurn} energy every turn (refills each turn, max ${RULES.maxEnergy}) · ${RULES.boardSlots} creature slots per side`);
  out('  Creatures attack from the turn after they arrive; Swift creatures attack at once; Guard must be attacked first.');
  out(`  Tide Chain: a card played as the ${RULES.chainAt}rd (or later) card of a turn fires its Chain line · Lantern: creatures light a lantern when they die`);
  out(`  Moon cycle ${RULES.moonCycle.join(' -> ')} (one step per round)`);
  out(`  ${RULES.moonDiscountPhase} Moon: Moon cards cost ${RULES.discount} less · ${RULES.sunDiscountPhase} Moon: Sun cards cost ${RULES.discount} less`);
  out('');
  const { ok, lines } = validate();
  out('Card list');
  const head = `  ${pad('Cost', 5)}${pad('Type', 9)}${pad('School', 8)}${pad('Rarity', 10)}${pad('Name', 24)}${pad('P/H', 6)}${pad('#', 3)}Text`;
  out(head);
  out('  ' + '-'.repeat(head.length - 2));
  for (const c of CARDS) {
    const stats = c.kind === 'creature' ? `${c.power}/${c.health}` : '-';
    const cost = effectiveCost(c, 'Full') < c.cost ? `${c.cost}->${effectiveCost(c, 'Full')}` : effectiveCost(c, 'New') < c.cost ? `${c.cost}->${effectiveCost(c, 'New')}` : String(c.cost);
    out(`  ${pad(cost, 5)}${pad(c.kind, 9)}${pad(c.school, 8)}${pad(c.rarity, 10)}${pad(c.name, 24)}${pad(stats, 6)}${pad(String(c.copies), 3)}${c.text || '(no ability)'}  "${c.flavor}"`);
  }
  out('');
  out('Validation');
  for (const l of lines) out(`  ${l}`);
  out('');
  out(`Result: ${ok ? 'PASS' : 'FAIL'} - ${CARDS.length} distinct cards, ${pool} cards in the pool, ${RULES.deckSize} drafted per deck.`);
}

function canonical(value: unknown): string {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    return '{' + Object.keys(obj).sort().map(k => `${k}:${canonical(obj[k])}`).join(',') + '}';
  }
  return JSON.stringify(value);
}

function crossCheckHtml(): void {
  const here = dirname(fileURLToPath(import.meta.url));
  const file = join(here, 'game', 'index.html');
  if (!existsSync(file)) { console.log('Note: game/index.html not found next to main.ts; skipped cross-check.'); return; }
  const html = readFileSync(file, 'utf8');
  const match = html.match(/id="card-db">([\s\S]*?)<\/script>/);
  if (!match) { console.log('Note: no embedded card database found in game/index.html; skipped cross-check.'); return; }
  const embedded = JSON.parse(match[1]) as CardDef[];
  const same = embedded.length === CARDS.length && CARDS.every(c => canonical(c) === canonical(embedded.find(e => e.id === c.id)));
  console.log(same ? 'PASS  game/index.html embeds the same card database as main.ts.' : 'FAIL  game/index.html card database differs from main.ts.');
  if (!same) process.exitCode = 1;
}

/* ================= HAND-IN ================= */
// The bounty's caps: the dossier text's size, the screenshot count and byte limits, and the game/ limits.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000
} as const;

function countFiles(dir: string): number {
  let n = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) n += entry.isDirectory() ? countFiles(join(dir, entry.name)) : 1;
  return n;
}

/**
 * Copies game/ and screenshots/ from beside main.ts into outDir, then writes outDir/dossier.json with the
 * vendored buildDossier under CAPS. Returns false (after saying why) when something the scorer would refuse
 * is wrong, so the exit code fails here first.
 */
function handIn(outDir: string): boolean {
  console.log('Hand-in');
  const here = resolve(dirname(fileURLToPath(import.meta.url)));
  const out = resolve(outDir);
  const same = (a: string, b: string) => (process.platform === 'win32' ? a.toLowerCase() === b.toLowerCase() : a === b);
  const inside = (a: string, b: string) => (process.platform === 'win32' ? a.toLowerCase().startsWith(b.toLowerCase() + sep) : a.startsWith(b + sep));
  if (inside(here, out) && !same(out, here)) {
    console.log(`FAIL  output directory ${out} contains this project; refusing to copy into it.`);
    return false;
  }
  const folders = ['game', 'screenshots'];
  for (const name of folders) {
    if (!existsSync(join(here, name))) { console.log(`FAIL  ${name}/ is missing beside main.ts.`); return false; }
  }
  try {
    mkdirSync(out, { recursive: true });
    for (const name of folders) {
      const from = join(here, name), dest = join(out, name);
      if (same(dest, from)) continue; // already in place
      if (existsSync(dest)) rmSync(dest, { recursive: true, force: true }); // no stale file may ride along
      cpSync(from, dest, { recursive: true });
    }
    const shots = readdirSync(join(out, 'screenshots')).sort();
    console.log(`PASS  copied game/ (${countFiles(join(out, 'game'))} files) and screenshots/ (${shots.length} files: ${shots.join(', ')}) to ${out}`);
    const dossier = buildDossier(out, CAPS);
    const file = join(out, 'dossier.json');
    writeFileSync(file, dossier);
    console.log(`PASS  dossier.json written (${dossier.length} bytes) with caps ${JSON.stringify(CAPS)}.`);
    return true;
  } catch (err) {
    console.log(`FAIL  hand-in: ${(err as Error).message}`);
    return false;
  }
}

printSummary();
crossCheckHtml();
const result = validate();
const handed = handIn(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
if (!result.ok || !handed) process.exitCode = 1;
