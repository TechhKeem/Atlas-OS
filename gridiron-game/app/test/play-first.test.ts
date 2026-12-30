/** A person's first seconds with the game. */
import { describe, expect, it } from 'vitest';
import { createLivePlay, NO_INPUT, OFF_PLAYS, type PlayInput } from '../src/play';
import { TICK } from '../src/play/body';
import { called } from './play-helpers';

function userPlays(kind: 'run' | 'pass', input: PlayInput, plays: number) {
  let n = 0, early = 0, yards = 0;
  for (let seed = 0; n < plays; seed++) {
    const passes = OFF_PLAYS.filter((p) => p.kind === kind && p.id !== 'sneak');
    const s = called(seed, { user: 'offence', difficulty: 1, offPlay: passes[seed % passes.length]! });
    const play = createLivePlay(s);
    play.step(TICK, { ...NO_INPUT, snap: true });
    for (let i = 0; i < 1000 && play.view.phase !== 'dead'; i++) play.step(TICK, input);
    const o = play.result!.outcome;
    n++;
    if (o.type === 'sack' && play.view.elapsed < 2.5) early++;
    yards += o.turnover ? o.turnover.at - s.state.ballOn : o.yards!;
  }
  return { early: early / n, yards: yards / n };
}

describe('the first few seconds', () => {
  it('standing still after the snap, there is usually still a pocket at 2.5 seconds', { timeout: 60000 }, () => {
    const t = userPlays('pass', NO_INPUT, 600);
    console.log(`sacked inside 2.5 s: ${(t.early * 100).toFixed(1)}%`);
    expect(t.early).toBeLessThan(0.1);
  });
  it('just holding the stick forward on a run is worth a few yards', { timeout: 60000 }, () => {
    const t = userPlays('run', { ...NO_INPUT, moveZ: 1, sprint: true }, 700);
    console.log(`stick forward and sprint: ${t.yards.toFixed(2)} yards a run`);
    expect(t.yards).toBeGreaterThan(2.5);
    expect(t.yards).toBeLessThan(4);
  });
});
