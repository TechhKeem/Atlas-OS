/** The play log and the box score built from it. Nothing else feeds the box score. */
import type { Side } from './types';
import type { GameEvent, PlayType } from './rules';

export interface PlayLogEntry {
  quarter: number; clock: number; side: Side; down: number; distance: number; ballOn: number;
  type: PlayType | 'info';
  text: string;
  yards: number;                  // official gain from scrimmage
  points: Record<Side, number>;   // scored on this entry
  seconds: number;                // clock used, credited to `side`
  nullified: boolean;
  scrimmage: boolean;             // a live snap that counts
  events: GameEvent[];
  passer?: string; rusher?: string; receiver?: string; tackler?: string; sacker?: string;
  interceptor?: string; recoverer?: string; kicker?: string;
  complete?: boolean;
  kickDistance?: number;
  kickGood?: boolean;
}

export interface TeamStats {
  points: number; firstDowns: number; plays: number; yards: number;
  rushAttempts: number; rushYards: number; rushTd: number;
  passAttempts: number; completions: number; passYards: number; passTd: number;
  interceptions: number; sacks: number; sackYards: number; fumblesLost: number;
  penalties: number; penaltyYards: number; thirdDownAttempts: number; thirdDownConversions: number;
  punts: number; puntYards: number; fgMade: number; fgAttempts: number; xpMade: number; xpAttempts: number;
  possessionSeconds: number;
}
export interface PlayerStats {
  id: string; team: Side; name: string;
  passing: { attempts: number; completions: number; yards: number; td: number; interceptions: number; sacked: number };
  rushing: { attempts: number; yards: number; td: number };
  receiving: { targets: number; catches: number; yards: number; td: number };
  defence: { tackles: number; sacks: number; interceptions: number; fumbleRecoveries: number };
  kicking: { fgMade: number; fgAttempts: number; xpMade: number; xpAttempts: number; punts: number; puntYards: number; long: number };
}

export const emptyTeamStats = (): TeamStats => ({
  points: 0, firstDowns: 0, plays: 0, yards: 0, rushAttempts: 0, rushYards: 0, rushTd: 0, passAttempts: 0, completions: 0,
  passYards: 0, passTd: 0, interceptions: 0, sacks: 0, sackYards: 0, fumblesLost: 0, penalties: 0, penaltyYards: 0,
  thirdDownAttempts: 0, thirdDownConversions: 0, punts: 0, puntYards: 0, fgMade: 0, fgAttempts: 0, xpMade: 0, xpAttempts: 0,
  possessionSeconds: 0,
});

export function boxScore(log: readonly PlayLogEntry[], names: Map<string, { name: string; team: Side }>):
  { teams: Record<Side, TeamStats>; players: PlayerStats[] } {
  const teams: Record<Side, TeamStats> = { home: emptyTeamStats(), away: emptyTeamStats() };
  const players = new Map<string, PlayerStats>();
  const who = (id: string): PlayerStats => {
    let p = players.get(id);
    if (!p) {
      const n = names.get(id)!;
      p = { id, team: n.team, name: n.name,
        passing: { attempts: 0, completions: 0, yards: 0, td: 0, interceptions: 0, sacked: 0 },
        rushing: { attempts: 0, yards: 0, td: 0 }, receiving: { targets: 0, catches: 0, yards: 0, td: 0 },
        defence: { tackles: 0, sacks: 0, interceptions: 0, fumbleRecoveries: 0 },
        kicking: { fgMade: 0, fgAttempts: 0, xpMade: 0, xpAttempts: 0, punts: 0, puntYards: 0, long: 0 } };
      players.set(id, p);
    }
    return p;
  };

  for (const e of log) {
    const t = teams[e.side];
    teams.home.points += e.points.home;
    teams.away.points += e.points.away;
    t.possessionSeconds += e.seconds;
    for (const ev of e.events) if (ev.type === 'penalty') { teams[ev.side!].penalties++; teams[ev.side!].penaltyYards += ev.yards ?? 0; }
    if (e.nullified) {
      if (e.events.some((v) => v.type === 'first_down')) t.firstDowns++;
      continue;
    }
    const td = e.events.some((v) => v.type === 'touchdown' && v.side === e.side);
    const lostFumble = e.recoverer !== undefined && e.events.some((v) => v.type === 'turnover');
    if (lostFumble) { teams[e.events.find((v) => v.type === 'turnover')!.side!].fumblesLost++; who(e.recoverer!).defence.fumbleRecoveries++; }
    if (e.tackler && !e.sacker) who(e.tackler).defence.tackles++;

    if (e.scrimmage) {
      t.plays++;
      t.yards += e.yards;
      if (td || e.events.some((v) => v.type === 'first_down' && v.side === e.side)) t.firstDowns++;
      if (e.down === 3) { t.thirdDownAttempts++; if (td || e.events.some((v) => v.type === 'first_down' && v.side === e.side)) t.thirdDownConversions++; }
    }
    if (e.type === 'run' || e.type === 'kneel') {
      t.rushAttempts++; t.rushYards += e.yards;
      const r = who(e.rusher!).rushing;
      r.attempts++; r.yards += e.yards;
      if (td) { r.td++; t.rushTd++; }
    } else if (e.type === 'pass' || e.type === 'spike') {
      const p = who(e.passer!).passing;
      t.passAttempts++; p.attempts++;
      if (e.receiver) who(e.receiver).receiving.targets++;
      if (e.complete) {
        t.completions++; p.completions++; t.passYards += e.yards; p.yards += e.yards;
        const c = who(e.receiver!).receiving;
        c.catches++; c.yards += e.yards;
        if (td) { t.passTd++; p.td++; c.td++; }
      }
      if (e.interceptor) { t.interceptions++; p.interceptions++; who(e.interceptor).defence.interceptions++; }
    } else if (e.type === 'sack') {
      t.sacks++; t.sackYards -= e.yards; t.passYards += e.yards;
      who(e.passer!).passing.sacked++;
      who(e.sacker!).defence.sacks++;
      who(e.sacker!).defence.tackles++;
    } else if (e.type === 'punt') {
      t.punts++; t.puntYards += e.kickDistance ?? 0;
      const k = who(e.kicker!).kicking;
      k.punts++; k.puntYards += e.kickDistance ?? 0;
    } else if (e.type === 'field_goal') {
      t.fgAttempts++;
      const k = who(e.kicker!).kicking;
      k.fgAttempts++;
      if (e.kickGood) { t.fgMade++; k.fgMade++; k.long = Math.max(k.long, e.kickDistance ?? 0); }
    } else if (e.type === 'extra_point') {
      t.xpAttempts++;
      const k = who(e.kicker!).kicking;
      k.xpAttempts++;
      if (e.points[e.side] === 1) { t.xpMade++; k.xpMade++; }
    }
  }
  return { teams, players: [...players.values()] };
}
