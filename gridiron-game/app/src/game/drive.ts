/** One drive: the situation, the play being run, and what each result means. No DOM and no drawing. */
import { createLivePlay, pickDef, type LivePlay, type OffPlay } from '../play';
import { acceptPenalty, applyPlay, lineup, makeRng, newGame, resolvePlay, RULES, runOff, type ApplyResult, type Detail, type GameState, type Lineup, type PlayOutcome, type Team } from '../sim';
import { describePlay } from '../sim/text';
import type { PlayLogEntry } from '../sim/stats';

export type DriveMode = 'winning' | 'practice';
export type Special = 'field_goal' | 'spike' | 'timeout';
export interface Report { big: string; small: string; good: boolean }
export interface DriveStats { plays: number; yards: number; completions: number; attempts: number; rushes: number; rushYards: number }

const START = 25;
export class Drive {
  state!: GameState; play: LivePlay | null = null; called: OffPlay | null = null;
  phase: 'call' | 'play' | 'after' | 'over' = 'call';
  report: Report | null = null; won = false; stats!: DriveStats;
  private sinceDead = 0; private warned = false; private count = 0; private off: Lineup; private def: Lineup;

  constructor(public mode: DriveMode, readonly home: Team, readonly away: Team, private seed: number, readonly difficulty: 0 | 1 | 2 | 3 = 1) {
    this.off = lineup(home, { injuries: 'off' }); this.def = lineup(away, { injuries: 'off' });
    this.restart(mode);
  }
  restart(mode: DriveMode = this.mode) {
    this.mode = mode; this.phase = 'call'; this.play = null; this.report = null; this.won = false; this.sinceDead = 0; this.warned = false;
    this.stats = { plays: 0, yards: 0, completions: 0, attempts: 0, rushes: 0, rushYards: 0 };
    // four points behind late in the game: only a touchdown wins it
    this.state = { ...newGame({ quarterMinutes: 15, playoff: false }), quarter: 4, clock: 150, phase: 'scrimmage', possession: 'home', ballOn: START, down: 1, distance: 10,
      score: { home: 17, away: 21 }, byQuarter: { home: [3, 7, 0, 7], away: [7, 7, 7, 0] } };
  }
  /** Seconds left as the scoreboard shows them, counting down while the clock runs between plays and during one. */
  get clock(): number {
    if (this.mode === 'practice') return 0;
    const live = this.phase === 'play' && this.play?.view.phase === 'live' ? this.play.view.elapsed : 0;
    return Math.max(0, this.state.clock - this.runoff() - Math.floor(live));
  }
  /** Between plays the clock may not run past the two-minute warning. */
  private get toWarning(): number { const s = this.state; return s.clockRunning && !s.warningDone && s.clock > RULES.TWO_MINUTE ? s.clock - RULES.TWO_MINUTE : Infinity; }
  get qbId(): string { return this.off.QB[0]!.id; }
  get playClock(): number { return Math.max(0, Math.ceil(this.state.playClock - this.sinceDead)); }
  get canSpike(): boolean { return this.mode === 'winning' && this.state.clockRunning && this.state.down < 4; }
  get canKick(): boolean { return this.state.ballOn >= 55; }
  private runoff(): number { return this.mode === 'winning' && this.state.clockRunning ? Math.min(Math.floor(this.sinceDead), this.toWarning) : 0; }

  call(p: OffPlay) {
    if (this.phase !== 'call') return;
    const seed = this.seed + ++this.count * 7919, rng = makeRng(seed);
    this.called = p; this.report = null;
    this.play = createLivePlay({ seed, state: this.state, off: this.off, def: this.def, offSide: 'home', offPlay: p, defPlay: pickDef(this.state, rng), user: 'offence', difficulty: this.difficulty });
    this.phase = 'play';
  }
  special(k: Special) {
    if (this.phase !== 'call') return;
    if (k === 'timeout') { if (this.state.timeouts.home > 0) { this.settleClock(); if (this.phase === 'call') this.take(applyPlay(this.state, { type: 'timeout', team: 'home' }), null, {}); } return; }
    if (k === 'spike' ? !this.canSpike : !this.canKick) return;
    const r = resolvePlay({ rng: makeRng(this.seed + ++this.count * 104729), state: this.state, off: this.off, def: this.def, offSide: 'home', call: { type: k }, defence: { coverage: 'Cover 2', blitz: false } });
    this.take(applyPlay(this.state, { ...r.outcome, runoff: this.runoff() }), r.outcome, r.detail);
  }
  /** Time that has already run off between plays becomes official. */
  private settleClock() { const r = runOff(this.state, this.runoff()); this.state = r.state; this.sinceDead = 0; if (this.state.phase === 'over') this.finish('Time runs out', 'The clock beat you.', false); }

  /** Call every frame. The live play itself is stepped by the caller, which owns the controller. */
  tick(dt: number) {
    if (this.phase === 'over') return;
    const waiting = this.phase === 'call' || this.phase === 'after' || (this.phase === 'play' && this.play!.view.phase === 'presnap');
    if (waiting) this.sinceDead += dt;
    if (this.mode === 'winning' && waiting) {
      if (this.state.clockRunning && this.sinceDead >= this.state.clock) { this.settleClock(); return; }
      if (this.sinceDead >= this.toWarning) { this.settleClock(); this.warned = true; }
      if (this.phase !== 'after' && this.sinceDead >= this.state.playClock) {
        this.play = null;
        this.take(applyPlay(this.state, { type: 'presnap_penalty', runoff: this.runoff(), penalties: [{ on: 'offense', code: 'delay_of_game', yards: 5, preSnap: true }] }), null, {});
        return;
      }
    }
    if (this.phase === 'play' && this.play!.result) { const { outcome, detail } = this.play!.result; this.take(applyPlay(this.state, { ...outcome, runoff: this.runoff() }), outcome, detail); }
  }
  next() {
    if (this.phase !== 'after') return;
    this.phase = 'call'; this.play = null;
    if (this.warned) { this.warned = false; this.report = { big: 'Two-minute warning', small: 'The clock has stopped.', good: false }; }
  }

  private take(r: ApplyResult, o: PlayOutcome | null, d: Detail) {
    const before = this.state;
    if (r.state.phase === 'decision') r = applyPlay(r.state, { type: 'penalty_decision', accept: acceptPenalty(r.state) });
    this.state = r.state; this.sinceDead = 0;
    if (o && !r.nullified && r.played) {
      const s = this.stats; s.plays++; s.yards += r.gain;
      if (o.type === 'pass') { s.attempts++; if (o.end !== 'incomplete' && o.turnover?.type !== 'interception') s.completions++; }
      if (o.type === 'run') { s.rushes++; s.rushYards += r.gain; }
    }
    const entry = { type: o?.type ?? 'info', side: 'home', events: r.events, yards: r.gain, nullified: r.nullified } as unknown as PlayLogEntry;
    const small = describePlay(entry, o, d, this.home.name, this.away.name), has = (t: string, side?: string) => r.events.some((e) => e.type === t && (!side || e.side === side));
    const pen = r.events.find((e) => e.type === 'penalty');
    const big = has('touchdown', 'home') ? 'Touchdown' : has('touchdown') ? 'Returned for a touchdown' : has('safety') ? 'Safety'
      : o?.turnover ? (o.turnover.type === 'interception' ? 'Intercepted' : 'Fumble lost') : has('field_goal') ? 'Field goal' : has('missed_field_goal') ? 'No good'
      : has('turnover_on_downs') ? 'Stopped on fourth down' : has('timeout') ? 'Timeout' : pen ? 'Flag' : has('first_down') ? 'First down'
      : o?.type === 'sack' ? 'Sacked' : o?.type === 'spike' ? 'Clock stopped' : o?.end === 'incomplete' ? 'Incomplete' : r.gain > 0 ? `Gain of ${r.gain}` : r.gain < 0 ? `Loss of ${-r.gain}` : 'No gain';
    const good = has('touchdown', 'home') || has('first_down', 'home') || r.gain >= 4 || has('field_goal');
    this.report = { big, small, good };
    const s = this.state, mine = s.phase === 'scrimmage' && s.possession === 'home';
    if (this.mode === 'practice') {
      if (!mine) this.state = { ...before, ballOn: START, down: 1, distance: 10, phase: 'scrimmage', possession: 'home', clock: 150, score: { home: 17, away: 21 }, clockRunning: false };
      else this.state = { ...s, clock: 150, clockRunning: false };
      this.phase = 'after'; return;
    }
    if (has('touchdown', 'home')) { this.finish('Touchdown', small, true); return; }
    if (s.phase === 'over' || !mine) { this.finish(big, small, false); return; }
    this.phase = has('timeout') || pen ? 'call' : 'after';
    if (this.phase === 'call') this.play = null;
  }
  private finish(big: string, small: string, won: boolean) { this.report = { big, small, good: won }; this.won = won; this.phase = 'over'; }
}
