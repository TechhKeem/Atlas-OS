/** Writes down every play, simulated or played by a person, so both kinds of game share one log and one box score. */
import type { Side, Team, Player } from './types';
import type { Detail } from './playmodel';
import { other, type ApplyResult, type GameState, type PlayOutcome } from './rules';
import { boxScore, type PlayLogEntry } from './stats';
import { describePlay } from './text';

const SNAPS = new Set(['run', 'pass', 'sack', 'kneel', 'spike']);

export class GameLog {
  readonly entries: PlayLogEntry[] = [];
  private names = new Map<string, { name: string; team: Side }>();
  constructor(private teams: Record<Side, Team>) {}

  private key(p: Player | undefined, side: Side): string | undefined {
    if (!p) return undefined;
    const id = side === 'away' && this.teams.home.id === this.teams.away.id ? `${p.id}@away` : p.id;
    if (!this.names.has(id)) this.names.set(id, { name: `${p.first} ${p.last}`.trim(), team: side });
    return id;
  }

  /** `before` is the state the play started from; `o` is null for a timeout. */
  add(before: GameState, res: ApplyResult, o: PlayOutcome | null, d: Detail): PlayLogEntry {
    const side = before.possession, def = other(side), after = res.state;
    const live = res.played && !res.nullified && o !== null;
    const entry: PlayLogEntry = {
      quarter: before.quarter, clock: before.clock, side, down: before.down, distance: before.distance, ballOn: before.ballOn,
      type: o && (live || res.nullified) ? o.type : 'info', text: '', yards: live ? res.gain : 0,
      points: { home: after.score.home - before.score.home, away: after.score.away - before.score.away },
      seconds: after.quarter === before.quarter ? before.clock - after.clock : before.clock,
      nullified: res.nullified,
      scrimmage: live && SNAPS.has(o.type),
      events: res.events,
    };
    if (live) {
      const kicking = o.type === 'kickoff' || o.type === 'punt' || o.type === 'onside';
      entry.passer = this.key(d.passer, side); entry.rusher = this.key(d.rusher, side); entry.receiver = this.key(d.receiver, side);
      entry.kicker = this.key(d.kicker, side);
      // on kicks the kicking team covers, so tacklers come from `side`
      entry.tackler = this.key(d.tackler, kicking ? side : def);
      entry.sacker = this.key(d.sacker, def);
      entry.interceptor = this.key(d.interceptor, def);
      entry.recoverer = this.key(d.recoverer, kicking ? side : def);
      entry.complete = o.type === 'pass' && o.end !== 'incomplete' && o.turnover?.type !== 'interception';
      entry.kickDistance = o.type === 'punt' || o.type === 'field_goal' ? d.distance ?? 0 : d.distance;
      entry.kickGood = o.kick?.result === 'good';
    }
    entry.text = describePlay(entry, o, d, this.teams[side].name, this.teams[def].name);
    this.entries.push(entry);
    return entry;
  }
  box() { return boxScore(this.entries, this.names); }
}
