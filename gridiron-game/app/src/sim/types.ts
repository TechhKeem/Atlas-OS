/** Simulation contract. Pure TypeScript: no DOM, no three.js, no Date, no Math.random. Same seed + same inputs = same game. */
export type Position = 'QB'|'RB'|'FB'|'WR'|'TE'|'OT'|'OG'|'C'|'DE'|'DT'|'OLB'|'ILB'|'CB'|'FS'|'SS'|'K'|'P'|'LS';
export const RATINGS = ['speed','accel','agility','strength','awareness','stamina','throw_power','throw_acc','catch','route','carry','break_tackle','pass_block','run_block','tackle','block_shed','zone_cov','man_cov','kick_power','kick_acc'] as const;
export type Rating = (typeof RATINGS)[number];
export interface Player { id: string; team: string; first: string; last: string; number: string; position: Position; depth: number;
  status: 'active'|'injured'|'practice'|'suspended'; chartToday: number | null; age: number | null; overall: number; r: Record<Rating, number> }
export interface Team { id: string; name: string; players: Player[] }
export type Side = 'home' | 'away';
export interface GameOptions { seed: number; quarterMinutes: number; injuries: 'off' | 'real'; playoff: boolean }
