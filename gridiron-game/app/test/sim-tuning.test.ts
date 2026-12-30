import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseRoster } from '../src/sim/roster';
import { simulateGame } from '../src/sim/simulate';
import type { TeamStats } from '../src/sim/stats';
import { UNVERIFIED_TARGETS } from '../src/sim/tuning';

const data = (f: string): string => readFileSync(new URL(`../../data/${f}`, import.meta.url), 'utf8');
const teams = parseRoster(data('roster.csv'));
const targets = JSON.parse(data('tuning-targets.json')) as { found: Record<string, number | string>; tolerance_pct: number };
const GAMES = 1500;

const sum = {} as TeamStats;
const scores: number[] = [];
let homeMargin = 0, homeWins = 0, ties = 0, overtimes = 0, strongWins = 0, mismatches = 0;
const strength = new Map((JSON.parse(data('teams.json')) as { id: string; strength: number }[]).map((t) => [t.id, t.strength]));
const started = performance.now();
for (let g = 0; g < GAMES; g++) {
  const h = (g * 7) % teams.length;
  const a = (h + 1 + (g % (teams.length - 1))) % teams.length;
  const r = simulateGame(teams[h]!, teams[a]!, { seed: 1000 + g, quarterMinutes: 15, injuries: 'off', playoff: false });
  for (const side of [r.home, r.away]) {
    scores.push(side.score);
    for (const [k, v] of Object.entries(side.stats) as [keyof TeamStats, number][]) sum[k] = (sum[k] ?? 0) + v;
  }
  homeMargin += r.home.score - r.away.score;
  if (r.winner === 'home') homeWins++;
  if (r.winner === 'tie') ties++;
  if (r.overtime) overtimes++;
  const gap = strength.get(r.home.id)! - strength.get(r.away.id)!;
  if (Math.abs(gap) >= 5 && r.winner !== 'tie') { mismatches++; if ((gap > 0) === (r.winner === 'home')) strongWins++; }
}
const msPerGame = (performance.now() - started) / GAMES;
const per = (k: keyof TeamStats): number => sum[k] / (GAMES * 2);

const actual: Record<string, number> = {
  points: per('points'), plays: per('plays'), yards: per('yards'), yards_per_play: per('yards') / per('plays'),
  rush_attempts: per('rushAttempts'), rush_yards: per('rushYards'), yards_per_carry: per('rushYards') / per('rushAttempts'),
  pass_attempts: per('passAttempts'), completions: per('completions'), completion_pct: (100 * per('completions')) / per('passAttempts'),
  pass_yards: per('passYards'), pass_td: per('passTd'), interceptions: per('interceptions'),
  fg_made: per('fgMade'), fg_attempts: per('fgAttempts'),
  sacks: per('sacks'), third_down_pct: (100 * per('thirdDownConversions')) / per('thirdDownAttempts'),
  penalties: per('penalties'), penalty_yards: per('penaltyYards'), fumbles_lost: per('fumblesLost'), punts: per('punts'),
};
const mean = scores.reduce((a, b) => a + b, 0) / scores.length;
const sd = Math.sqrt(scores.reduce((a, b) => a + (b - mean) ** 2, 0) / scores.length);

describe('tuning over many games', () => {
  const found = Object.entries(targets.found).filter((e): e is [string, number] => typeof e[1] === 'number');
  const rows = [...found, ...Object.entries(UNVERIFIED_TARGETS)].map(([k, t]) => ({
    stat: k, target: t, actual: Number(actual[k]!.toFixed(2)), off_pct: Number((((actual[k]! - t) / t) * 100).toFixed(1)),
  }));
  it('prints the table', () => {
    console.table(rows);
    console.log({ scoreSd: sd.toFixed(2), homeEdge: (homeMargin / GAMES).toFixed(2), homeWinPct: ((100 * homeWins) / GAMES).toFixed(1),
      strongerWinPct: ((100 * strongWins) / mismatches).toFixed(1), ties, overtimes, msPerGame: msPerGame.toFixed(2) });
  });
  it.each(found)('%s is within tolerance', (k, t) => {
    expect(Math.abs(actual[k]! - t) / t).toBeLessThanOrEqual(targets.tolerance_pct / 100);
  });
  it('unverified numbers stay close', () => {
    for (const [k, t] of Object.entries(UNVERIFIED_TARGETS)) expect(Math.abs(actual[k]! - t) / t, k).toBeLessThanOrEqual(0.15);
  });
  it('has believable spread, upsets and home edge', () => {
    expect(sd).toBeGreaterThan(7);
    expect(sd).toBeLessThan(13);
    expect(homeMargin / GAMES).toBeGreaterThan(0.8);
    expect(homeMargin / GAMES).toBeLessThan(3.5);
    expect(strongWins / mismatches).toBeGreaterThan(0.6);
    expect(strongWins / mismatches).toBeLessThan(0.93);
  });
  it('is fast', () => expect(msPerGame).toBeLessThan(20));
});
