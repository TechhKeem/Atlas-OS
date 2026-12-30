import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { lineup } from '../src/sim/lineup';
import { parseRoster } from '../src/sim/roster';
import { simulateGame } from '../src/sim/simulate';
import type { Team } from '../src/sim/types';

const teams = parseRoster(readFileSync(new URL('../../data/roster.csv', import.meta.url), 'utf8'));
const opts = { quarterMinutes: 15, injuries: 'off' as const, playoff: false };

describe('whole games', () => {
  it('same seed, same game', () => {
    const a = simulateGame(teams[0]!, teams[1]!, { ...opts, seed: 42 });
    expect(simulateGame(teams[0]!, teams[1]!, { ...opts, seed: 42 })).toEqual(a);
    expect(simulateGame(teams[0]!, teams[1]!, { ...opts, seed: 43 }).log).not.toEqual(a.log);
  });

  it('300 seeded games hold their invariants', () => {
    for (let seed = 0; seed < 300; seed++) {
      const playoff = seed % 5 === 0;
      const r = simulateGame(teams[seed % 32]!, teams[(seed + 9) % 32]!, {
        seed, playoff, quarterMinutes: [15, 5, 2][seed % 3]!, injuries: 'off',
      });
      const tag = `seed ${seed}`;
      let quarter = 1, clock = Infinity;
      const total = { home: 0, away: 0 };
      for (const e of r.log) {
        expect([1, 2, 3, 4], tag).toContain(e.down);
        expect(e.ballOn >= 0 && e.ballOn <= 100, tag).toBe(true);
        expect(e.quarter >= quarter, tag).toBe(true);
        if (e.quarter !== quarter) { quarter = e.quarter; clock = Infinity; }
        expect(e.clock <= clock && e.clock >= 0 && e.seconds >= 0, `${tag} q${e.quarter} ${e.clock} after ${clock}`).toBe(true);
        clock = e.clock;
        for (const side of ['home', 'away'] as const) {
          expect([0, 1, 2, 3, 6], tag).toContain(e.points[side]);
          total[side] += e.points[side];
        }
        expect(e.text.length, tag).toBeGreaterThan(0);
      }
      if (playoff) expect(r.winner, tag).not.toBe('tie');
      for (const side of ['home', 'away'] as const) {
        const t = r[side];
        const mine = r.players.filter((p) => p.team === side);
        const sum = (f: (p: (typeof mine)[number]) => number): number => mine.reduce((n, p) => n + f(p), 0);
        const logged = r.log.filter((e) => e.side === side && e.scrimmage);
        expect(total[side], tag).toBe(t.score);
        expect(t.byQuarter.reduce((a, b) => a + b, 0), tag).toBe(t.score);
        expect(t.stats.points, tag).toBe(t.score);
        expect(t.stats.plays, tag).toBe(logged.length);
        expect(t.stats.plays, tag).toBe(t.stats.rushAttempts + t.stats.passAttempts + t.stats.sacks);
        expect(t.stats.yards, tag).toBe(logged.reduce((n, e) => n + e.yards, 0));
        expect(t.stats.yards, tag).toBe(t.stats.rushYards + t.stats.passYards);
        expect(sum((p) => p.rushing.yards), tag).toBe(t.stats.rushYards);
        expect(sum((p) => p.passing.yards) - t.stats.sackYards, tag).toBe(t.stats.passYards);
        expect(sum((p) => p.receiving.yards), tag).toBe(sum((p) => p.passing.yards));
        expect(sum((p) => p.receiving.catches), tag).toBe(t.stats.completions);
        expect(sum((p) => p.passing.td), tag).toBe(t.stats.passTd);
        expect(sum((p) => p.rushing.td), tag).toBe(t.stats.rushTd);
        expect(sum((p) => p.kicking.fgMade), tag).toBe(t.stats.fgMade);
        const other = side === 'home' ? 'away' : 'home';
        const theirs = r.players.filter((p) => p.team === other);
        expect(theirs.reduce((n, p) => n + p.defence.interceptions, 0), tag).toBe(t.stats.interceptions);
        expect(theirs.reduce((n, p) => n + p.defence.sacks, 0), tag).toBe(t.stats.sacks);
      }
    }
  });
});

const wide = (rows: string[]): string =>
  ['player_id,team,first,last,number,position,depth,age,height_in,weight_lb,status,injury,injury_date,chart_today,listed_position,experience,college,salary,signed_through,overall,speed,accel,agility,strength,awareness,stamina,throw_power,throw_acc,catch,route,carry,break_tackle,pass_block,run_block,tackle,block_shed,zone_cov,man_cov,kick_power,kick_acc', ...rows].join('\n');
const row = (id: string, pos: string, depth: number, status: string, chart = ''): string =>
  [id, 'AAA', 'A', id, '', pos, depth, '', 72, 200, status, '', '', chart, '"QB, backup"', 1, 'State', '', '', 70, ...Array(20).fill(70)].join(',');

describe('roster loader and lineup', () => {
  it('reads the narrow file', () => {
    expect(teams).toHaveLength(32);
    expect(teams[0]!.players[0]).toMatchObject({ position: 'QB', status: 'active', chartToday: null });
  });
  it('reads the wide file with blanks and quotes, in any column order', () => {
    const t = parseRoster(wide([row('q1', 'QB', 1, 'injured')]), { AAA: 'Test City' })[0]!;
    expect(t).toMatchObject({ name: 'Test City' });
    expect(t.players[0]).toMatchObject({ number: '', age: null, chartToday: null, status: 'injured' });
    const lines = wide([row('q1', 'QB', 1, 'active')]).replace('"QB, backup"', 'x').split('\n').map((l) => l.split(',').reverse().join(','));
    expect(parseRoster(lines.join('\r\n'))[0]!.players[0]!.id).toBe('q1');
  });
  it('gives line numbers in errors', () => {
    expect(() => parseRoster(wide([row('a', 'QB', 1, 'active'), row('b', 'XX', 1, 'active')]))).toThrow(/line 3.*position/);
    expect(() => parseRoster('player_id,team\n')).toThrow(/line 1: missing/);
    expect(() => parseRoster(wide(['a,b']))).toThrow(/line 2/);
  });
  it('honours injuries, depth and practice squads', () => {
    const team: Team = parseRoster(wide([
      row('hurt', 'QB', 1, 'injured'), row('two', 'QB', 2, 'active', '2'), row('three', 'QB', 3, 'active', '1'),
      row('ps', 'K', 1, 'practice'), row('p', 'P', 1, 'active'),
      ...Array.from({ length: 40 }, (_, i) => row(`x${i}`, 'WR', i + 1, 'active')),
    ]))[0]!;
    expect(lineup(team, { injuries: 'off' }).QB[0]!.id).toBe('hurt');
    expect(lineup(team, { injuries: 'real' }).QB[0]!.id).toBe('three');
    expect(lineup(team, { injuries: 'real' }).P.id).toBe('p'); // a player keeps his own position
    expect(lineup(team, { injuries: 'real' }).K.id).not.toBe('ps'); // anyone active beats the practice squad
  });
});
