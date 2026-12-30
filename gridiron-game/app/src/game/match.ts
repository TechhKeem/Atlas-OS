/** A whole game, one drive or practice: whose ball it is, who has to choose, the play being run and what each result means. No DOM, no drawing. */
import { createLivePlay, pickDef, pickOff, type DefPlay, type LivePlay, type LiveView, type OffPlay, type PlayInput } from '../play';
import { createLiveKick } from '../play/kick';
import type { KickInput, KickKind, LiveKick } from '../play/kick-types';
import { acceptPenalty, applyPlay, callOffence, GameLog, lineup, makeRng, newGame, other, resolvePlay, RULES, runOff, tempo, timeoutWanted, trySpot,
  type ApplyResult, type Detail, type GameEvent, type GameState, type Lineup, type OffCall, type PlayOutcome, type Rng, type Side, type Team } from '../sim';

export type MatchMode = 'game' | 'winning' | 'practice';
/** What the person has to choose now. null: nothing, the other team is about to act. */
export type Ask = 'offence' | 'defence' | 'kickoff' | 'try' | 'flag' | null;
export type Special = 'field_goal' | 'punt' | 'kneel' | 'spike' | 'timeout' | 'kickoff' | 'onside' | 'extra_point' | 'two_point';
export interface Report { big: string; small: string; good: boolean }
export interface DriveStats { plays: number; yards: number; completions: number; attempts: number; rushes: number; rushYards: number }

const START = 25, ORD = ['', '1st', '2nd', '3rd', '4th'];
const FAST = 20;        // clock seconds burned per real second while the other team lets time run
const KICKS = new Set<string>(['punt', 'field_goal', 'extra_point', 'kickoff', 'onside']);
interface Waiting { before: GameState; r: ApplyResult; o: PlayOutcome; d: Detail }

export class Match {
  state!: GameState; play: LivePlay | null = null; kick: LiveKick | null = null; called: OffPlay | DefPlay | null = null;
  phase: 'call' | 'play' | 'after' | 'over' = 'call'; ask: Ask = 'offence';
  report: Report | null = null; won = false; stats!: DriveStats; log!: GameLog;
  readonly me: Side = 'home';
  private gone = 0;               // seconds since the last play ended, as the clock counts them
  private burn = 0;               // clock seconds the offence still means to let run
  private wait = 0;               // real seconds until the other team acts by itself
  private warned = false; private count = 0; private forTwo = false;
  private cpu: OffCall | null = null; private waiting: Waiting | null = null; private news: Report[] = [];
  private readonly line: Record<Side, Lineup>;

  constructor(public mode: MatchMode, readonly home: Team, readonly away: Team, private seed: number, readonly difficulty: 0 | 1 | 2 | 3 = 1, public minutes = 4) {
    this.line = { home: lineup(home, { injuries: 'off' }), away: lineup(away, { injuries: 'off' }) };
    this.restart(mode);
  }
  restart(mode: MatchMode = this.mode) {
    this.mode = mode; this.drop(); this.report = null; this.won = false; this.gone = this.burn = 0; this.warned = this.forTwo = false; this.news = []; this.waiting = null;
    this.stats = { plays: 0, yards: 0, completions: 0, attempts: 0, rushes: 0, rushYards: 0 };
    this.log = new GameLog({ home: this.home, away: this.away });
    if (mode === 'game') {
      const receiver: Side = this.rng().chance(0.5) ? 'home' : 'away';
      this.state = newGame({ quarterMinutes: this.minutes, playoff: false, openingReceiver: receiver, otReceiver: this.rng().chance(0.5) ? 'home' : 'away' });
      this.report = { big: 'Kickoff', small: receiver === this.me ? 'You won the toss and take the ball first.' : `${this.away.name} won the toss. You kick first.`, good: true };
    } else {
      // four points behind late in the game: only a touchdown wins it
      this.state = { ...newGame({ quarterMinutes: 15, playoff: false }), quarter: 4, clock: 150, phase: 'scrimmage', possession: 'home', ballOn: START, down: 1, distance: 10,
        score: { home: 17, away: 21 }, byQuarter: { home: [3, 7, 0, 7], away: [7, 7, 7, 0] } };
    }
    this.ready();
  }

  // ---------------------------------------------------------------- what the screen reads
  get view(): LiveView | null { return this.kick?.view ?? this.play?.view ?? null; }
  /** Seconds left as the scoreboard shows them, counting down while the clock runs between plays and during one. */
  get clock(): number {
    if (this.mode === 'practice') return 0;
    const v = this.view, live = this.phase === 'play' && v?.phase === 'live' && this.state.phase !== 'try' ? v.elapsed : 0;
    const held = this.waiting && this.state.pending?.phase !== 'try' ? this.waiting.o.duration ?? 0 : 0; // a play waiting on a flag has used its time already
    return Math.max(0, this.state.clock - this.runoff() - Math.floor(live) - held);
  }
  get playClock(): number { return Math.max(0, Math.ceil(this.state.playClock - this.gone)); }
  /** A play clock only matters before a snap from scrimmage that the person's team has to make. */
  get rushed(): boolean { return this.mode !== 'practice' && this.state.phase === 'scrimmage' && this.state.possession === this.me && this.before; }
  get mine(): boolean { return this.state.possession === this.me; }
  get qbId(): string { return this.line[this.me].QB[0]!.id; }
  get canSpike(): boolean { return this.mode !== 'practice' && this.ask === 'offence' && !this.forTwo && this.state.clockRunning && this.state.down < 4; }
  get canKick(): boolean { return this.ask === 'offence' && !this.forTwo && this.state.ballOn >= 55; }
  get canPunt(): boolean { return this.mode === 'game' && this.ask === 'offence' && !this.forTwo; }
  get canKneel(): boolean { return this.mode === 'game' && this.ask === 'offence' && !this.forTwo; }
  get canOnside(): boolean { return this.ask === 'kickoff' && (!RULES.ONSIDE_ONLY_WHEN_TRAILING || this.state.score[this.me] < this.state.score[other(this.me)]); }
  get canTimeout(): boolean { return this.mode !== 'practice' && (this.phase === 'call' || this.phase === 'after') && this.ask !== 'flag' && this.state.phase === 'scrimmage' && this.state.clockRunning && this.state.timeouts[this.me] > 0; }
  get goingForTwo(): boolean { return this.forTwo; }
  /** The two ways the person can answer a flag, in words. */
  get choices(): [string, string] | null {
    if (this.ask !== 'flag') return null;
    const to = (accept: boolean) => { const r = applyPlay(this.state, { type: 'penalty_decision', accept }).state; return this.where(r); };
    return [to(true), to(false)];
  }
  /** "2nd & 7 at Dallas 41", from anyone's point of view. */
  where(s: GameState = this.state): string {
    const name = (side: Side) => (side === 'home' ? this.home : this.away).name;
    if (s.phase === 'over') return 'The game ends';
    if (s.phase === 'kickoff' || s.phase === 'freekick') return `${name(s.possession)} to kick off`;
    if (s.phase === 'try') return `${name(s.possession)} to try for the extra point`;
    const spot = s.ballOn === 50 ? 'midfield' : s.ballOn < 50 ? `${name(s.possession)} ${s.ballOn}` : `${name(other(s.possession))} ${100 - s.ballOn}`;
    return `${s.possession === this.me ? '' : `${name(s.possession)} ball, `}${ORD[s.down]} & ${s.ballOn + s.distance >= 100 ? 'goal' : s.distance} at ${spot}`;
  }

  // ---------------------------------------------------------------- what the person does
  /** Runs the offence's play. */
  call(p: OffPlay, flip = false) {
    if (this.phase !== 'call' || this.ask !== 'offence') return;
    this.snapUp(p, pickDef(this.state, this.rng()), 'offence', flip);
  }
  defend(p: DefPlay, flip = false) {
    if (this.phase !== 'call' || this.ask !== 'defence') return;
    const rng = this.rng(), want = this.cpu!, at = this.scene();
    let off = pickOff(at, rng);
    for (let i = 0; i < 40 && want.type !== 'two_point' && (off.kind !== want.type || (want.type === 'run' && (off.concept === 'QB Sneak') !== (want.concept === 'QB Sneak'))); i++) off = pickOff(at, rng);
    this.burn = Math.max(0, tempo(this.state, rng) * this.pace - this.gone);
    this.snapUp(off, p, 'defence', rng.chance(0.5), flip);
  }
  special(k: Special) {
    if (k === 'timeout') { if (this.canTimeout) this.timeout(this.me); return; }
    if (this.phase !== 'call') return;
    if (k === 'two_point') { if (this.ask === 'try') { this.forTwo = true; this.ask = 'offence'; this.report = null; } return; }
    const ok = k === 'spike' ? this.canSpike : k === 'kneel' ? this.canKneel : k === 'field_goal' ? this.canKick : k === 'punt' ? this.canPunt : k === 'onside' ? this.canOnside
      : k === 'kickoff' ? this.ask === 'kickoff' : this.ask === 'try';
    if (!ok) return;
    if (KICKS.has(k)) this.boot(k as KickKind); else this.quick(k as 'spike' | 'kneel');
  }
  /** Answers a flag. */
  decide(accept: boolean) {
    const w = this.waiting; if (!w || this.ask !== 'flag') return;
    this.waiting = null;
    const r = applyPlay(this.state, { type: 'penalty_decision', accept });
    this.settle(w.before, { ...r, events: [...w.r.events, ...r.events] }, w.o, w.d);
  }
  step(dt: number, input: KickInput) { if (this.kick) this.kick.step(dt, input); else this.play?.step(dt, input as PlayInput); }

  // ---------------------------------------------------------------- time
  private get before(): boolean { return this.phase === 'call' || (this.phase === 'play' && this.view!.phase === 'presnap'); }
  private get pace(): number { return Math.min(1, this.minutes / 15); } // short quarters: the other team lets less of the clock go, too
  /** Between plays the clock may not run past the two-minute warning. */
  private get toWarning(): number {
    const s = this.state, late = s.quarter % 2 === 0 || (s.quarter > 4 && !s.options.playoff);
    return s.clockRunning && !s.warningDone && late && s.clock > RULES.TWO_MINUTE ? s.clock - RULES.TWO_MINUTE : Infinity;
  }
  private runoff(): number { const s = this.state; return this.mode !== 'practice' && s.clockRunning && !s.untimedDown && s.phase === 'scrimmage' ? Math.min(Math.floor(this.gone), s.playClock, this.toWarning) : 0; }
  /** Time that has already run off between plays becomes official. */
  private settleClock() {
    const was = this.state, r = runOff(this.state, this.runoff());
    this.state = r.state; this.gone = this.burn = 0;
    if (r.events.some((e) => e.type === 'period_end')) {
      if (this.mode !== 'game') { this.finish('Time runs out', 'The clock beat you.', false); return; }
      this.log.add(was, { ...r, played: false, nullified: false, gain: 0 }, null, {});
      this.bulletins(r.events);
      if (this.state.phase === 'over') this.final(); else this.next();
    }
  }
  /** Call every frame, after `step`. */
  tick(dt: number) {
    if (this.phase === 'over' || this.ask === 'flag') return;
    if (this.before || this.phase === 'after') {
      const fast = this.before && this.burn > 0 ? Math.min(this.burn, dt * FAST) : 0;
      this.burn -= fast; this.gone += dt + fast;
      if (this.mode !== 'practice' && this.state.phase === 'scrimmage') {
        // a foul as time ran out gives one more down at 0:00, and the clock has no say in it
        if (this.state.clockRunning && !this.state.untimedDown && this.gone >= this.state.clock && this.state.clock <= this.state.playClock) { this.drop(); this.settleClock(); return; }
        if (this.gone >= this.toWarning) { const left = this.gone - this.toWarning; this.settleClock(); this.gone = this.state.clockRunning ? left : 0; this.warned = true; }
        if (this.phase !== 'after' && this.gone >= this.state.playClock) {
          if (this.mine) { this.delay(); return; }
          if (this.phase === 'call' && this.ask === 'defence') this.defend(pickDef(this.state, this.rng()));
        }
      }
      if (this.phase === 'call') {
        if (this.ask === null && (this.wait -= dt) <= 0) { const k = this.cpu!.type; if (KICKS.has(k)) this.boot(k as KickKind); else this.quick(k as 'spike' | 'kneel'); return; }
        // out of patience: the other team is about to snap, so the coach sends something in
        if (this.ask === 'defence' && this.mode === 'game' && this.state.phase === 'scrimmage' && this.playClock <= 5) this.defend(pickDef(this.state, this.rng()));
      }
    }
    const done = this.phase === 'play' ? (this.kick ?? this.play)!.result : null;
    if (done) this.take(done.outcome, done.detail);
  }
  next() {
    if (this.phase !== 'after') return;
    this.drop(); this.phase = 'call';
    const n = this.news.shift();
    if (n) { this.report = n; this.phase = 'after'; return; }
    if (this.warned) { this.warned = false; this.report = { big: 'Two-minute warning', small: 'The clock has stopped.', good: false }; } else this.report = null;
    this.ready();
  }

  // ---------------------------------------------------------------- setting up a play
  private rng(): Rng { return makeRng(this.seed + ++this.count * 7919); }
  private drop() { this.play = null; this.kick = null; }
  /** The state as a live play sees it: a two-point try is a play from the two. */
  private scene(): GameState {
    if (this.state.phase !== 'try') return this.state;
    const ballOn = trySpot('two_point', this.state.tryOffset);
    return { ...this.state, phase: 'scrimmage', ballOn, down: 4, distance: 100 - ballOn };
  }
  /** Works out who has to choose, or what the other team is about to do. */
  private ready() {
    this.phase = 'call'; this.forTwo = false; this.cpu = null; this.burn = 0;
    const s = this.state, them = other(this.me);
    if (this.mode === 'game' && timeoutWanted(s) === them) this.timeout(them);
    if (this.mine) { this.ask = s.phase === 'try' ? 'try' : s.phase === 'scrimmage' ? 'offence' : 'kickoff'; return; }
    const c = this.cpu = callOffence(this.state, this.line[them], this.rng());
    if (c.type === 'run' || c.type === 'pass' || c.type === 'two_point') { this.ask = 'defence'; if (c.type === 'two_point') this.report = { big: 'Going for two', small: `${this.away.name} line up at the two.`, good: false }; return; }
    this.ask = null; this.wait = this.state.clockRunning ? 2.5 : 1.4; // long enough to spend a timeout
    const says: Record<string, string> = { punt: 'Punt', field_goal: 'Field goal try', extra_point: 'Extra point', kickoff: 'Kickoff', onside: 'Onside kick', kneel: 'Kneeling it out', spike: 'Rushing to spike it' };
    if (this.report?.big !== 'Kickoff') this.report ??= { big: says[c.type] ?? '', small: `${this.away.name} ${c.type === 'kneel' || c.type === 'spike' ? 'line up' : 'send out the kicking team'}.`, good: false };
  }
  private snapUp(off: OffPlay, def: DefPlay, user: 'offence' | 'defence', flip: boolean, flipDef = false) {
    const side = this.state.possession;
    this.called = user === 'offence' ? off : def; this.report = null;
    this.play = createLivePlay({ seed: this.seed + ++this.count * 7919, state: this.scene(), off: this.line[side], def: this.line[other(side)], offSide: side, offPlay: off, defPlay: def, flip, flipDef, user, difficulty: this.difficulty });
    this.phase = 'play';
  }
  private boot(kind: KickKind) {
    const side = this.state.possession; this.report = null; this.called = null;
    this.kick = createLiveKick({ seed: this.seed + ++this.count * 7919, kind, state: this.state, kicking: this.line[side], receiving: this.line[other(side)], kickingSide: side,
      user: side === this.me ? 'kicking' : 'receiving', difficulty: this.difficulty });
    this.phase = 'play';
  }
  /** Plays with nothing to control. A kneel uses all the time it can. */
  private quick(type: 'spike' | 'kneel') {
    const side = this.state.possession;
    const r = resolvePlay({ rng: this.rng(), state: this.state, off: this.line[side], def: this.line[other(side)], offSide: side, call: { type }, defence: { coverage: 'Cover 2', blitz: false } });
    if (type === 'kneel' && this.state.clockRunning) this.gone = Math.max(this.gone, this.state.playClock - 1);
    this.take(r.outcome, r.detail);
  }
  private timeout(team: Side) {
    this.settleClock(); if (this.phase === 'over' || this.state.phase !== 'scrimmage' || this.state.timeouts[team] < 1) return;
    const was = this.state, r = applyPlay(was, { type: 'timeout', team });
    this.state = r.state; this.log.add(was, r, null, {});
    const t: Report = { big: 'Timeout', small: `${(team === 'home' ? this.home : this.away).name}, ${r.state.timeouts[team]} left.`, good: team === this.me };
    if (this.phase === 'after') { this.news.unshift(t); this.next(); } else this.report = t;
  }
  private delay() {
    this.drop();
    const was = this.state, r = applyPlay(was, { type: 'presnap_penalty', runoff: this.runoff(), penalties: [{ on: 'offense', code: 'delay_of_game', yards: 5, preSnap: true }] });
    this.settle(was, r, null, {});
  }

  // ---------------------------------------------------------------- what a result means
  private take(o: PlayOutcome, d: Detail) {
    const before = this.state;
    if (before.phase === 'try' && !KICKS.has(o.type)) {
      const back = o.turnover ? o.turnover.at - (o.turnover.returnYards ?? 0) <= 0 : false;
      o = { ...o, type: 'two_point', attempt: 'two_point', good: !o.turnover && o.end !== 'incomplete' && o.type !== 'sack' && (o.yards ?? 0) >= 100 - this.scene().ballOn, defenseScores: back };
      delete o.turnover;
    }
    const r = applyPlay(before, { ...o, runoff: this.runoff() });
    if (r.state.phase !== 'decision') { this.settle(before, r, o, d); return; }
    const flag = r.state.pending!.outcome.penalties![0]!, on = flag.on === 'offense' ? r.state.possession : other(r.state.possession);
    if (on !== this.me && this.mode !== 'practice') {
      this.state = r.state; this.gone = this.burn = 0; this.waiting = { before, r, o, d }; this.phase = 'call'; this.ask = 'flag';
      const far = flag.enforce === 'spot' && flag.spot !== undefined ? Math.abs(flag.spot - before.ballOn) : flag.yards;
      this.report = { big: 'Flag', small: `${flag.code[0]!.toUpperCase()}${flag.code.slice(1).replaceAll('_', ' ')} on ${this.away.name}, ${far} ${far === 1 ? 'yard' : 'yards'}.`, good: true };
      return;
    }
    const r2 = applyPlay(r.state, { type: 'penalty_decision', accept: acceptPenalty(r.state) });
    this.settle(before, { ...r2, events: [...r.events, ...r2.events] }, o, d);
  }
  private settle(before: GameState, r: ApplyResult, o: PlayOutcome | null, d: Detail) {
    this.state = r.state; this.gone = this.burn = 0; this.ask = null;
    const entry = this.log.add(before, r, o, d), ev = r.events, me = this.me, off = before.possession;
    if (o && !r.nullified && r.played && off === me) {
      const s = this.stats; s.plays++; s.yards += r.gain;
      if (o.type === 'pass') { s.attempts++; if (o.end !== 'incomplete' && o.turnover?.type !== 'interception') s.completions++; }
      if (o.type === 'run') { s.rushes++; s.rushYards += r.gain; }
    }
    const has = (t: GameEvent['type'], side?: Side) => ev.some((e) => e.type === t && (!side || e.side === side)), k = o?.kick, scored = ev.find((e) => e.type === 'touchdown');
    const big = scored ? (scored.side === off || o?.type === 'kickoff' ? 'Touchdown' : 'Returned for a touchdown') : has('safety') ? 'Safety' : has('two_point') ? 'Two points' : has('extra_point') ? 'Good' : has('try_failed') ? 'No good'
      : r.nullified || (has('penalty') && !o) ? 'Flag' : o?.turnover ? (o.turnover.type === 'interception' ? 'Intercepted' : 'Fumble lost') : has('field_goal') ? 'Field goal' : k?.result === 'blocked' ? 'Blocked' : has('missed_field_goal') ? 'No good'
      : has('turnover_on_downs') ? 'Stopped on fourth down' : has('timeout') ? 'Timeout' : has('touchback') ? 'Touchback' : k?.result === 'fair_catch' ? 'Fair catch' : k?.result === 'downed' ? 'Downed' : k?.result === 'recovered' ? 'Kicking team ball' : k?.result === 'out_of_bounds' ? 'Out of bounds'
      : k ? ((k.returnYards ?? 0) > 0 ? `${k.returnYards}-yard return` : 'No return') : has('first_down') ? 'First down' : o?.type === 'sack' ? 'Sacked' : o?.type === 'spike' ? 'Clock stopped' : o?.type === 'kneel' ? 'Kneel down' : o?.end === 'incomplete' ? 'Incomplete'
      : r.gain > 0 ? `Gain of ${r.gain}` : r.gain < 0 ? `Loss of ${-r.gain}` : 'No gain';
    const plus = (r.state.score[me] - before.score[me]) - (r.state.score[other(me)] - before.score[other(me)]);
    this.report = { big, small: entry.text, good: plus !== 0 ? plus > 0 : (has('first_down', off) || r.gain >= 4) === (off === me) };
    const s = this.state, mine = s.phase === 'scrimmage' && s.possession === me;
    if (this.mode === 'practice') {
      this.state = mine ? { ...s, clock: 150, clockRunning: false } : { ...before, ballOn: START, down: 1, distance: 10, phase: 'scrimmage', possession: me, clock: 150, score: { home: 17, away: 21 }, clockRunning: false };
      this.phase = 'after'; return;
    }
    if (this.mode === 'winning') {
      if (has('touchdown', me)) { this.finish('Touchdown', entry.text, true); return; }
      if (s.phase === 'over' || !mine) { this.finish(big, entry.text, false); return; }
    } else {
      this.bulletins(ev);
      if (s.phase === 'over') { this.news = []; this.final(); return; }
    }
    if (has('two_minute_warning')) this.warned = true;
    this.phase = 'after';
    if (!o) { const rep = this.report, held = this.news.length > 0; this.next(); if (!held) this.report = rep; } // nothing was played, so go straight back to the call sheet
  }
  private scoreLine(): string { const s = this.state.score; return `${this.home.name} ${s.home}, ${this.away.name} ${s.away}.`; }
  private bulletins(ev: GameEvent[]) {
    if (!ev.some((e) => e.type === 'period_end') || this.state.phase === 'over') return;
    this.warned = false;
    this.news.push(ev.some((e) => e.type === 'half_end') ? { big: 'Halftime', small: this.scoreLine(), good: true } : ev.some((e) => e.type === 'overtime') ? { big: 'Overtime', small: this.scoreLine(), good: true }
      : { big: `Quarter ${this.state.quarter}`, small: this.scoreLine(), good: true });
    if (this.phase !== 'after') this.phase = 'after';
  }
  private final() {
    const s = this.state.score, d = s[this.me] - s[other(this.me)];
    this.finish(d > 0 ? 'You win' : d < 0 ? 'You lose' : 'A tie', this.scoreLine(), d > 0);
  }
  private finish(big: string, small: string, won: boolean) { this.report = { big, small, good: won }; this.won = won; this.ask = null; this.phase = 'over'; }
}
