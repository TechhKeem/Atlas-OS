/**
 * Every number the play model is tuned with. Targets come from data/tuning-targets.json.
 * The model reaches them through ratings and these rates; scores are never adjusted.
 */

/** NOT VERIFIED against a source: best knowledge of recent pro seasons, per team per game. */
export const UNVERIFIED_TARGETS = {
  sacks: 2.4,            // also implied by the found numbers: plays - rush_attempts - pass_attempts
  third_down_pct: 39,
  penalties: 6.5,        // accepted
  penalty_yards: 54,
  fumbles_lost: 0.55,
  punts: 3.8,
} as const;

/** Average rating gaps between starters in the roster scale, so an even matchup scores zero. */
export const BASELINE = { protect: 1, run: -1, cover: -1, qbAcc: 80, kickPower: 87, kickAcc: 85, returnSpeed: 87 } as const;

export const TUNE = {
  homeEdge: 0.7,            // rating points added to the home side in every matchup

  // pass plays
  sack: 0.064, sackSlope: 0.05, scramble: 0.05,
  compScreen: 0.81, compShort: 0.700, compMedium: 0.545, compDeep: 0.335,
  compAcc: 0.0065, compCover: 0.0075, compBlitz: -0.02, compThirdDown: -0.035,
  intScreen: 0.004, intShort: 0.0145, intMedium: 0.029, intDeep: 0.050, intSlope: 0.04,
  yacScreen: 4.9, yacShort: 2.7, yacMedium: 1.9, yacDeep: 3.0, breakTackle: 0.016,

  // run plays
  runMean: 5.45, runSd: 2.6, runSlope: 0.085, stuff: 0.17, breakaway: 0.028, breakawayMean: 14,

  // ball security
  fumbleRun: 0.014, fumbleCatch: 0.009, fumbleSack: 0.10, fumbleLost: 0.55,

  // penalties, per snap
  falseStart: 0.016, delayOfGame: 0.003, offside: 0.012, holdingOff: 0.0225, formation: 0.004, offPI: 0.006,
  grounding: 0.004, holdingDef: 0.010, contact: 0.004, defPI: 0.015, roughing: 0.006, facemask: 0.005,
  roughness: 0.005, returnBlock: 0.07, awayPenalty: 1.05,

  // kicking game
  koTouchback: 0.17, koRoll: 0.04, koOut: 0.02, koReturn: 25, onsideRecover: 0.07,
  puntGross: 47, puntReturn: 9.5, puntBlock: 0.006, fgBlock: 0.012, xp: 0.952, twoPoint: 0.47,

  // tempo: seconds between plays while the clock runs
  runoff: 35.5, runoffHurry: 13, runoffMilk: 39,
};
