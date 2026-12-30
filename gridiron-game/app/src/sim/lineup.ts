/** Who plays. */
import type { GameOptions, Player, Position, Team } from './types';

export interface Lineup {
  QB: Player[]; RB: Player[]; FB: Player; WR: Player[]; TE: Player[];
  OL: Player[];   // LT, LG, C, RG, RT
  DE: Player[]; DT: Player[]; OLB: Player[]; ILB: Player[]; CB: Player[]; FS: Player; SS: Player;
  K: Player; P: Player; LS: Player; KR: Player;
}

const NEAREST: Record<Position, Position[]> = {
  QB: ['WR','RB','P','TE'], RB: ['FB','WR','TE','SS'], FB: ['TE','RB','ILB'], WR: ['RB','TE','CB'], TE: ['FB','WR','OT'],
  OT: ['OG','C','TE','DE'], OG: ['C','OT','DT'], C: ['OG','OT','LS'], DE: ['OLB','DT','ILB'], DT: ['DE','OLB','OG'],
  OLB: ['ILB','DE','SS'], ILB: ['OLB','SS','FB'], CB: ['FS','SS','WR'], FS: ['SS','CB','OLB'], SS: ['FS','CB','ILB'],
  K: ['P','QB','WR'], P: ['K','QB','WR'], LS: ['C','TE','OG'],
};

export function lineup(team: Team, options: { injuries: GameOptions['injuries'] }): Lineup {
  const real = options.injuries === 'real';
  const rank = (a: Player, b: Player): number =>
    (real ? (a.chartToday ?? 99) - (b.chartToday ?? 99) : 0) || a.depth - b.depth || b.overall - a.overall || (a.id < b.id ? -1 : 1);
  const healthy = (p: Player): boolean => (real ? p.status === 'active' : p.status !== 'practice');
  const pools = [
    team.players.filter(healthy).sort(rank),
    team.players.filter((p) => p.status === 'practice').sort(rank),
    team.players.filter((p) => !healthy(p) && p.status !== 'practice').sort(rank), // emergency only, so a game can always start
  ];
  if (!team.players.length) throw new Error(`team ${team.id} has no players`);
  // Slots in priority order: starters first, so a shortage never steals a starter.
  const order: [Position, number][] = [
    ['QB', 1], ['RB', 1], ['WR', 3], ['TE', 1], ['OT', 2], ['OG', 2], ['C', 1], ['DE', 2], ['DT', 2], ['OLB', 2], ['ILB', 2],
    ['CB', 3], ['FS', 1], ['SS', 1], ['K', 1], ['P', 1], ['LS', 1], ['FB', 1],
    ['QB', 1], ['RB', 2], ['WR', 2], ['TE', 2], ['DE', 2], ['DT', 2], ['CB', 2],
  ];
  const slots = order.flatMap(([pos, n]) => Array.from({ length: n }, () => ({ pos, player: undefined as Player | undefined })));
  const used = new Set<string>();
  const take = (slot: (typeof slots)[number], p: Player | undefined): void => {
    if (p && !slot.player) { slot.player = p; used.add(p.id); }
  };
  const free = (pool: Player[], pos?: Position): Player | undefined => pool.find((x) => !used.has(x.id) && (!pos || x.position === pos));
  // everyone who can plays his own position before anyone is moved
  for (const s of slots) take(s, free(pools[0]!, s.pos));
  for (const pool of pools) {
    for (const s of slots) for (const pos of [s.pos, ...NEAREST[s.pos]]) if (!s.player) take(s, free(pool, pos));
    for (const s of slots) if (!s.player) take(s, free(pool));
  }
  const got: Partial<Record<Position, Player[]>> = {};
  for (const s of slots) (got[s.pos] ??= []).push(s.player ?? pools.flat()[0]!);
  const all = (pos: Position): Player[] => got[pos]!;
  const one = (pos: Position): Player => got[pos]![0]!;
  const [ot, og] = [all('OT'), all('OG')];
  const { QB, RB, WR, TE, DE, DT, OLB, ILB, CB } = { QB: all('QB'), RB: all('RB'), WR: all('WR'), TE: all('TE'), DE: all('DE'), DT: all('DT'), OLB: all('OLB'), ILB: all('ILB'), CB: all('CB') };
  const [FB, FS, SS, K, P, LS, c] = [one('FB'), one('FS'), one('SS'), one('K'), one('P'), one('LS'), one('C')];
  const KR = [...WR.slice(2), ...RB.slice(1), ...CB.slice(2)].reduce((a, b) => (b.r.speed > a.r.speed ? b : a));
  return { QB, RB, FB, WR, TE, OL: [ot[0]!, og[0]!, c, og[1]!, ot[1]!], DE, DT, OLB, ILB, CB, FS, SS, K, P, LS, KR };
}
