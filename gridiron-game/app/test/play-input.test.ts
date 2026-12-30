import { describe, expect, it } from 'vitest';
import { createLivePlay, DEF_PLAYS, NO_INPUT, OFF_PLAYS, type LivePlay, type PlayInput } from '../src/play';
import { setup } from './play-helpers';

const off = (id: string) => OFF_PLAYS.find((p) => p.id === id)!;
const hold = (play: LivePlay, input: Partial<PlayInput>, frames: number): void => {
  for (let i = 0; i < frames; i++) play.step(1 / 60, { ...NO_INPUT, ...input });
};
const who = (play: LivePlay, id: string | null) => play.view.players.find((p) => p.id === id)!;

describe('the person playing', () => {
  it('nothing happens until the snap', () => {
    const play = createLivePlay(setup(1, { user: 'offence' }));
    const before = JSON.stringify(play.view.players);
    hold(play, { moveZ: 1, sprint: true }, 300);
    expect(play.view.phase).toBe('presnap');
    expect(JSON.stringify(play.view.players)).toBe(before);
    play.step(1 / 60, { ...NO_INPUT, snap: true });
    expect(play.view.phase).toBe('live');
  });

  it('a press on a frame too short for a tick is not lost', () => {
    const play = createLivePlay(setup(1, { user: 'offence' }));
    play.step(1 / 240, { ...NO_INPUT, snap: true });
    hold(play, {}, 2);
    expect(play.view.phase).toBe('live');
  });

  it('sprinting is faster', () => {
    const go = (sprint: boolean): number => {
      const play = createLivePlay(setup(4, { user: 'offence', offPlay: off('slants') }));
      hold(play, { snap: true }, 1);
      hold(play, { moveX: 1, sprint }, 110);
      return who(play, play.view.controlled).speed;
    };
    expect(go(true)).toBeGreaterThan(go(false) + 0.5);
  });

  it('the ball goes to the chosen receiver', () => {
    for (let idx = 0; idx < 5; idx++) {
      let reached = 0, tries = 0;
      for (let seed = 0; seed < 12; seed++) {
        const play = createLivePlay(setup(seed, { user: 'offence', offPlay: off('sticks') }));
        hold(play, { snap: true }, 1);
        hold(play, {}, 60);
        if (play.view.receivers.length !== 5) continue;
        const id = play.view.receivers[idx]!.id;
        play.step(1 / 60, { ...NO_INPUT, throwTo: idx, throwPower: 0.5 });
        hold(play, {}, 20);
        if (!play.view.ball.heldBy && play.view.phase === 'live') {
          tries++;
          expect(play.view.controlled).toBe(id);
        }
        hold(play, {}, 600);
        if (play.result?.detail.receiver?.id === id) reached++;
        if (play.result?.outcome.type === 'pass') expect(play.result.detail.receiver?.id).toBe(id);
      }
      expect(tries).toBeGreaterThan(5);
      expect(reached).toBeGreaterThan(5);
    }
  });

  it('a bullet gets there sooner than a lob', () => {
    const air = (throwPower: number): number => {
      const play = createLivePlay(setup(2, { user: 'offence', offPlay: off('verts') }));
      hold(play, { snap: true }, 1);
      hold(play, {}, 70);
      play.step(1 / 60, { ...NO_INPUT, throwTo: 0, throwPower });
      let frames = 0, high = 0;
      while (play.view.phase === 'live' && !(frames > 20 && play.view.ball.heldBy) && frames < 400) {
        hold(play, {}, 1); frames++; high = Math.max(high, play.view.ball.y);
      }
      return high;
    };
    expect(air(0)).toBeGreaterThan(air(1) + 0.5);
  });

  it('can throw it away, pump fake, and use every move without trouble', () => {
    const play = createLivePlay(setup(3, { user: 'offence', offPlay: off('slants') }));
    hold(play, { snap: true }, 1);
    hold(play, {}, 40);
    hold(play, { pumpFake: true }, 1);
    hold(play, {}, 40);
    expect(play.view.ball.heldBy).toBe(play.view.carrier);
    hold(play, { throwAway: true }, 1);
    hold(play, {}, 400);
    expect(play.result?.outcome.end).toBe('incomplete');
    const moves: Partial<PlayInput>[] = [{ juke: 1 }, { juke: -1 }, { spin: true }, { stiffArm: true }, { hurdle: true }, { truck: true }, { dive: true }, { slide: true }, { protect: true }];
    for (let seed = 0; seed < 90; seed++) {
      const run = createLivePlay(setup(seed, { user: 'offence', offPlay: off('inside') }));
      hold(run, { snap: true }, 1);
      hold(run, {}, 70);
      for (let i = 0; i < 900 && run.view.phase === 'live'; i++) run.step(1 / 60, { ...NO_INPUT, moveZ: 1, ...(i % 20 ? {} : moves[seed % moves.length]) });
      expect(run.view.phase).toBe('dead');
    }
  });

  it('a slide gives up no fumble and no hit', () => {
    const play = createLivePlay(setup(3, { user: 'offence', offPlay: off('slants') }));
    hold(play, { snap: true }, 1);
    hold(play, { moveX: 1 }, 20);
    hold(play, { slide: true }, 60);
    expect(play.result?.outcome.turnover).toBeUndefined();
    expect(play.result?.outcome.type).toBe('sack');
  });

  it('the defender answers to the stick', () => {
    const at = (moveX: number): number => {
      const play = createLivePlay(setup(5, { user: 'defence', defPlay: DEF_PLAYS[0]! }));
      hold(play, {}, 100);
      hold(play, { moveX }, 20);
      return who(play, play.view.controlled).x;
    };
    expect(at(1)).toBeGreaterThan(at(-1) + 0.5);
  });
});
