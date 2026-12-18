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
  type: 'damage' | 'heal' | 'draw' | 'buff' | 'aoe';
  amount?: number;
  amountFull?: number; // used instead of amount during Full Moon
  amountNew?: number;  // used instead of amount during New Moon
  target?: 'any' | 'creature' | 'friendly';
  power?: number;
  health?: number;
  swift?: boolean;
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
  effect?: CardEffect;  // spells
  arrival?: CardEffect;  // creatures: triggers when played
}

const RULES = {
  players: 2, life: 20, deckSize: 20, openingHand: 4, handLimit: 7,
  energyPerTurn: 1, maxEnergy: 8, boardSlots: 4,
  moonCycle: ['New', 'Waxing', 'Full', 'Waning'] as Phase[],
  moonDiscountPhase: 'Full' as Phase, sunDiscountPhase: 'New' as Phase, discount: 1
};

const CARDS: CardDef[] = [
  { id: 'sprite', name: 'Tidepool Sprite', kind: 'creature', school: 'moon', rarity: 'common', cost: 1, power: 1, health: 2, keywords: [], text: '', flavor: 'It sips the sea and exhales moonbeams.' },
  { id: 'gull', name: 'Ember Gull', kind: 'creature', school: 'sun', rarity: 'common', cost: 1, power: 2, health: 1, keywords: ['swift'], text: 'Swift — can attack immediately.', flavor: 'It steals sparks from unwatched lanterns.' },
  { id: 'ferryman', name: 'Reedlight Ferryman', kind: 'creature', school: 'neutral', rarity: 'common', cost: 2, power: 2, health: 3, keywords: [], text: '', flavor: 'He never asks your destination; the current does.' },
  { id: 'serpent', name: 'Mistvine Serpent', kind: 'creature', school: 'moon', rarity: 'common', cost: 2, power: 1, health: 4, keywords: ['guard'], text: 'Guard — enemies must attack this first.', flavor: 'Older than any map, and far less lost.' },
  { id: 'keeper', name: 'Lantern Keeper', kind: 'creature', school: 'sun', rarity: 'rare', cost: 3, power: 2, health: 3, keywords: [], text: 'Arrival: restore 3 life to your hero.', flavor: 'Every light she tends is a promise kept.', arrival: { type: 'heal', amount: 3 } },
  { id: 'dancer', name: 'Shoal Dancer', kind: 'creature', school: 'moon', rarity: 'rare', cost: 3, power: 3, health: 2, keywords: ['swift'], text: 'Swift — can attack immediately.', flavor: 'Between two waves there is room to dance.' },
  { id: 'heron', name: 'Duskheron', kind: 'creature', school: 'neutral', rarity: 'rare', cost: 4, power: 3, health: 4, keywords: [], text: 'Arrival: draw a card.', flavor: 'It fishes the dark with a lantern tied to its bill.', arrival: { type: 'draw', amount: 1 } },
  { id: 'guardian', name: 'Saltplate Guardian', kind: 'creature', school: 'sun', rarity: 'rare', cost: 4, power: 3, health: 5, keywords: ['guard'], text: 'Guard — enemies must attack this first.', flavor: 'The tide breaks. The plate holds.' },
  { id: 'leviathan', name: 'Ninth Tide Leviathan', kind: 'creature', school: 'moon', rarity: 'legendary', cost: 6, power: 6, health: 6, keywords: [], text: 'Arrival: deal 2 damage to all enemy creatures.', flavor: 'When the ninth tide rises, it gathers every lost lantern.', arrival: { type: 'aoe', amount: 2 } },
  { id: 'moonbeam', name: 'Moonbeam', kind: 'spell', school: 'moon', rarity: 'common', cost: 1, keywords: [], text: 'Deal 2 damage to any target. Full Moon: 3 instead.', flavor: 'A thin silver thread, pulled tight.', effect: { type: 'damage', amount: 2, amountFull: 3, target: 'any' } },
  { id: 'emberlash', name: 'Emberlash', kind: 'spell', school: 'sun', rarity: 'common', cost: 2, keywords: [], text: 'Deal 3 damage to a creature. New Moon: 4 instead.', flavor: 'A whip of coals, borrowed from the sun.', effect: { type: 'damage', amount: 3, amountNew: 4, target: 'creature' } },
  { id: 'tidalmend', name: 'Tidal Mend', kind: 'spell', school: 'moon', rarity: 'common', cost: 1, keywords: [], text: 'Restore 4 life to your hero. Full Moon: 6 instead.', flavor: 'The sea returns what it borrows.', effect: { type: 'heal', amount: 4, amountFull: 6 } },
  { id: 'scroll', name: 'Driftwood Scroll', kind: 'spell', school: 'neutral', rarity: 'common', cost: 2, keywords: [], text: 'Draw 2 cards.', flavor: 'Salt-stained, and still legible.', effect: { type: 'draw', amount: 2 } },
  { id: 'gildedwick', name: 'Gilded Wick', kind: 'spell', school: 'sun', rarity: 'rare', cost: 2, keywords: [], text: 'Give a friendly creature +2/+2 and Swift.', flavor: 'Trim the wick and the flame leaps.', effect: { type: 'buff', power: 2, health: 2, swift: true, target: 'friendly' } },
  { id: 'riptide', name: 'Riptide', kind: 'spell', school: 'moon', rarity: 'epic', cost: 3, keywords: [], text: 'Deal 2 damage to all enemy creatures.', flavor: "The sea's answer, all at once.", effect: { type: 'aoe', amount: 2 } },
  { id: 'daybreak', name: 'Daybreak Lance', kind: 'spell', school: 'sun', rarity: 'epic', cost: 4, keywords: [], text: 'Deal 5 damage to any target. New Moon: 6 instead.', flavor: 'Dawn arrives like a thrown spear.', effect: { type: 'damage', amount: 5, amountNew: 6, target: 'any' } }
];

const DECK_LIST: string[] = [
  'sprite', 'sprite', 'gull', 'gull', 'ferryman', 'ferryman', 'moonbeam', 'moonbeam',
  'serpent', 'keeper', 'dancer', 'heron', 'guardian', 'leviathan',
  'emberlash', 'tidalmend', 'scroll', 'gildedwick', 'riptide', 'daybreak'
];

function effectiveCost(card: CardDef, phase: Phase): number {
  const off = (card.school === 'moon' && phase === RULES.moonDiscountPhase) || (card.school === 'sun' && phase === RULES.sunDiscountPhase);
  return Math.max(0, card.cost - (off ? RULES.discount : 0));
}

function validate(): { ok: boolean; lines: string[] } {
  const errors: string[] = [];
  const notes: string[] = [];
  const check = (cond: boolean, msg: string) => { (cond ? notes : errors).push((cond ? 'PASS  ' : 'FAIL  ') + msg); };

  check(CARDS.length >= 14, `at least 14 distinct cards (found ${CARDS.length})`);
  check(DECK_LIST.length === RULES.deckSize, `deck holds exactly ${RULES.deckSize} cards (found ${DECK_LIST.length})`);
  const names = CARDS.map(c => c.name);
  check(new Set(names).size === names.length, 'every card name is unique');
  const ids = CARDS.map(c => c.id);
  check(new Set(ids).size === ids.length, 'every card id is unique');
  check(DECK_LIST.every(id => ids.includes(id)), 'every deck entry refers to a known card');
  check(CARDS.every(c => ids.includes(c.id) && DECK_LIST.includes(c.id)), 'every card appears at least once in the deck');
  check(CARDS.every(c => Number.isInteger(c.cost) && c.cost >= 1 && c.cost <= RULES.maxEnergy), 'base costs are integers between 1 and the 8-energy cap');
  check(CARDS.every(c => ['New', 'Waxing', 'Full', 'Waning'].every(p => effectiveCost(c, p) >= 0 && effectiveCost(c, p) <= RULES.maxEnergy)), 'discounted costs stay within 0..8 in every moon phase');
  check(CARDS.filter(c => c.kind === 'creature').every(c => (c.power ?? 0) > 0 && (c.health ?? 0) > 0), 'creatures have positive power and health');
  check(CARDS.filter(c => c.kind === 'spell').every(c => !!c.effect && !('power' in c && c.power !== undefined)), 'spells define an effect and no combat stats');
  check(CARDS.every(c => (c.kind === 'creature' ? !c.effect : !c.arrival) && (c.arrival ? c.kind === 'creature' : true)), 'creatures only use Arrival effects, spells only use spell effects');
  check(CARDS.every(c => c.flavor.trim().length > 0 && !c.flavor.includes('\n')), 'every card has one line of flavor text');
  check(CARDS.every(c => c.keywords.every(k => k === 'swift' || k === 'guard')), 'only the keywords Swift and Guard are used');
  const spellTypes = new Set(CARDS.filter(c => c.kind === 'spell').map(c => c.effect!.type));
  check(['damage', 'heal', 'draw', 'buff'].every(t => spellTypes.has(t as CardEffect['type'])), 'spells cover damage, heal, draw and buff roles');
  const copies: Record<string, number> = {};
  for (const id of DECK_LIST) copies[id] = (copies[id] || 0) + 1;
  check(Object.values(copies).every(n => n <= 2), 'no card appears more than twice in a deck');
  const avgCost = DECK_LIST.reduce((s, id) => s + CARDS.find(c => c.id === id)!.cost, 0) / DECK_LIST.length;
  check(avgCost >= 1.5 && avgCost <= 4, `average deck cost is playable (${avgCost.toFixed(2)})`);

  return { ok: errors.length === 0, lines: [...notes, ...errors] };
}

function pad(s: string, n: number): string { return s.length >= n ? s : s + ' '.repeat(n - s.length); }

function printSummary(): void {
  const out = console.log;
  out('LANTERNS OF THE NINTH TIDE');
  out('=========================');
  out('A duel between two tide-keepers on a moonlit sea. You against the AI keeper Niora.');
  out('');
  out('Rules summary');
  out(`  Life ${RULES.life} each · deck of ${RULES.deckSize} cards · opening hand ${RULES.openingHand} · hand limit ${RULES.handLimit}`);
  out(`  +${RULES.energyPerTurn} energy every turn (refills each turn, max ${RULES.maxEnergy}) · ${RULES.boardSlots} creature slots per side`);
  out(`  Creatures attack from the turn after they arrive; Swift creatures attack at once; Guard must be attacked first.`);
  out(`  Moon cycle ${RULES.moonCycle.join(' -> ')} (one step per round)`);
  out(`  ${RULES.moonDiscountPhase} Moon: Moon cards cost ${RULES.discount} less · ${RULES.sunDiscountPhase} Moon: Sun cards cost ${RULES.discount} less`);
  out('');
  const { ok, lines } = validate();
  out('Card list');
  const head = `  ${pad('Cost', 5)}${pad('Type', 9)}${pad('School', 8)}${pad('Rarity', 10)}${pad('Name', 24)}${pad('P/H', 6)}${pad('#', 3)}Text`;
  out(head);
  out('  ' + '-'.repeat(head.length - 2));
  for (const c of CARDS) {
    const copies = DECK_LIST.filter(id => id === c.id).length;
    const stats = c.kind === 'creature' ? `${c.power}/${c.health}` : '-';
    const cost = effectiveCost(c, 'Full') < c.cost ? `${c.cost}->${effectiveCost(c, 'Full')}` : effectiveCost(c, 'New') < c.cost ? `${c.cost}->${effectiveCost(c, 'New')}` : String(c.cost);
    out(`  ${pad(cost, 5)}${pad(c.kind, 9)}${pad(c.school, 8)}${pad(c.rarity, 10)}${pad(c.name, 24)}${pad(stats, 6)}${pad(String(copies), 3)}${c.text || '(no ability)'}  "${c.flavor}"`);
  }
  out('');
  out('Validation');
  for (const l of lines) out(`  ${l}`);
  out('');
  out(`Result: ${ok ? 'PASS' : 'FAIL'} - ${CARDS.length} distinct cards, ${DECK_LIST.length} cards per deck.`);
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
