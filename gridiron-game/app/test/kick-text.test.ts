import { describe, expect, it } from 'vitest';
import { describePlay } from '../src/sim/text';
import type { PlayLogEntry } from '../src/sim';

describe('kickoff wording', () => {
  const say = (result: 'downed' | 'recovered' | 'touchback' | 'out_of_bounds') => describePlay(
    { type: 'kickoff', side: 'home', events: [], yards: 0 } as unknown as PlayLogEntry, { type: 'kickoff', kick: { result }, yards: 0 } as never, {}, 'Philadelphia', 'Dallas');
  it('says what happened to a kickoff nobody returned', () => {
    expect(say('downed')).toMatch(/dead where it stopped/); expect(say('downed')).not.toMatch(/touchback/);
    expect(say('recovered')).toMatch(/Philadelphia get to the kickoff first/);
    expect(say('touchback')).toMatch(/touchback/); expect(say('out_of_bounds')).toMatch(/out of bounds/);
  });
});
