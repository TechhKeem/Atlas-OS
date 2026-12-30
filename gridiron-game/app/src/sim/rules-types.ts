/** Types for the rules state machine. The rules never see ratings or players. */
import type { Side } from './types';

export type Phase = 'kickoff' | 'freekick' | 'scrimmage' | 'try' | 'decision' | 'over';

export interface RulesOptions {
  quarterMinutes: number;
  playoff: boolean;
  openingReceiver?: Side;   // default 'away'
  otReceiver?: Side;        // default 'home'
}

export interface GameState {
  options: Required<RulesOptions>;
  quarter: number;          // 1-4, 5+ is overtime
  clock: number;            // seconds left in the period
  phase: Phase;
  possession: Side;         // offence; on a kickoff or free kick, the kicking team
  ballOn: number;           // yards from the possessing team's own goal line
  down: number;
  distance: number;
  score: Record<Side, number>;
  byQuarter: Record<Side, number[]>;
  timeouts: Record<Side, number>;
  clockRunning: boolean;    // does the clock run before the next snap
  playClock: number;        // 40 or 25
  warningDone: boolean;
  untimedDown: boolean;
  tryOffset: number;        // penalty yards applied to the next try (+ = closer); see trySpot()
  otHad: Record<Side, boolean>;
  pending: { outcome: PlayOutcome; phase: Phase } | null;
}

export type PlayType =
  | 'run' | 'pass' | 'sack' | 'spike' | 'kneel' | 'punt' | 'field_goal'
  | 'kickoff' | 'onside' | 'extra_point' | 'two_point'
  | 'presnap_penalty' | 'penalty_decision' | 'timeout';

export type KickResult =
  | 'good' | 'missed' | 'blocked'
  | 'returned' | 'fair_catch' | 'downed' | 'out_of_bounds'
  | 'touchback'            // kickoff: into the end zone in the air; punt: any
  | 'rolled_touchback'     // kickoff that bounces in play first, then goes into the end zone
  | 'recovered' | 'lost';  // onside, from the kicking team's point of view

export interface KickInfo {
  result: KickResult;
  distance?: number;       // yards from the line of scrimmage / kick spot to where the ball is caught or dies
  returnYards?: number;
  outOfEndZone?: boolean;  // blocked kick goes out of the back of the kicker's own end zone
}

export interface Turnover {
  type: 'interception' | 'fumble';
  at: number;              // spot of the takeaway, measured from the offence's own goal line (>=100 = end zone)
  returnYards?: number;
  outOfEndZone?: boolean;  // loose ball goes out of an end zone, nobody recovers
}

export interface Penalty {
  on: 'offense' | 'defense';  // relative to state.possession (kicking team on kicks)
  code: string;
  yards: number;
  autoFirst?: boolean;
  lossOfDown?: boolean;
  preSnap?: boolean;          // dead ball: always enforced, no play
  enforce?: 'previous' | 'spot' | 'end' | 'return';
  spot?: number;              // for 'spot': offence frame; <=0 means in own end zone
  accept?: boolean;           // leave unset to put the choice to the other team
}

export interface PlayOutcome {
  type: PlayType;
  yards?: number;
  end?: 'tackled' | 'out_of_bounds' | 'incomplete';
  duration?: number;          // live-ball seconds
  runoff?: number;            // seconds between plays; used only if the clock is running
  turnover?: Turnover;
  kick?: KickInfo;
  good?: boolean;             // extra point / two-point try
  defenseScores?: boolean;    // try returned by the defence
  penalties?: Penalty[];
  attempt?: 'extra_point' | 'two_point'; // presnap_penalty on a try: which try was lined up
  accept?: boolean;           // penalty_decision
  team?: Side;                // timeout
}

export type EventType =
  | 'touchdown' | 'field_goal' | 'missed_field_goal' | 'safety' | 'extra_point' | 'two_point' | 'try_failed'
  | 'first_down' | 'turnover' | 'turnover_on_downs' | 'touchback'
  | 'penalty' | 'penalty_flag' | 'penalty_declined' | 'offsetting' | 'untimed_down' | 'ten_second_runoff'
  | 'timeout' | 'two_minute_warning' | 'period_end' | 'half_end' | 'overtime' | 'game_over';

export interface GameEvent { type: EventType; side?: Side; points?: number; yards?: number; code?: string }

export interface ApplyResult {
  state: GameState;
  events: GameEvent[];
  played: boolean;     // false if time ran out before the snap, or the play is still waiting on a decision
  nullified: boolean;  // a penalty wiped the play out
  gain: number;        // official yards from scrimmage (0 if nullified or not a scrimmage play)
}

export type Choice =
  | 'run' | 'pass' | 'spike' | 'kneel' | 'punt' | 'field_goal' | 'kickoff' | 'onside'
  | 'extra_point' | 'two_point' | 'accept' | 'decline' | 'timeout_home' | 'timeout_away';
