/** One snap of live football. See types.ts for the contract. */
import { Engine } from './engine';
import type { LivePlay, LiveSetup } from './types';

export * from './types';
export { autopilot } from './autopilot';
export { OFF_PLAYS, DEF_PLAYS, pickOff, pickDef } from './playbook';
export { defSpots } from './setup';
export const createLivePlay = (setup: LiveSetup): LivePlay => new Engine(setup);
