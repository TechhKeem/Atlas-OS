/** One snap of live football. See types.ts for the contract. */
import { Engine } from './engine';
import type { LivePlay, LiveSetup } from './types';

export * from './types';
export { autopilot } from './autopilot';
export { OFF_PLAYS, DEF_PLAYS, pickOff, pickDef, runPath } from './playbook';
export { OFF_FORMATION_LIST, DEF_FORMATION_LIST, type FormationInfo } from './formations';
export { defSpots } from './setup';
export const createLivePlay = (setup: LiveSetup): LivePlay => new Engine(setup);
