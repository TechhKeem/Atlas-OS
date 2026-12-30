/** Every call on the sheet, run by the computer from the 25. */
import { describe, expect, it } from 'vitest';
import { createLivePlay, DEF_PLAYS, defSpots, OFF_PLAYS, pickDef, pickOff } from '../src/play';
import { COVERAGES, OFF_FORMATIONS, ROUTES } from '../src/play/playbook';
import { makeRng } from '../src/sim/rng';
import { called, playOut, scrimmage, setup } from './play-helpers';

describe('the playbook', () => {
  it('is wide, with its own ids and names, and every part of it can be drawn', () => {
    expect(OFF_PLAYS.length).toBeGreaterThanOrEqual(60);
    expect(DEF_PLAYS.length).toBeGreaterThanOrEqual(30);
    for (const list of [OFF_PLAYS, DEF_PLAYS]) {
      expect(new Set(list.map((p) => p.id)).size).toBe(list.length);
      expect(new Set(list.map((p) => p.name)).size).toBe(list.length);
    }
    for (const p of OFF_PLAYS) {
      const form = OFF_FORMATIONS[p.formation]!;
      expect(form, p.id).toBeDefined();
      for (const [slot, route] of Object.entries(p.routes ?? {})) {
        expect(form[slot], `${p.id} ${slot}`).toBeDefined();
        expect(ROUTES[route]!.length, `${p.id} ${route}`).toBeLessThanOrEqual(4);
      }
      for (const slot of p.reads ?? []) expect(p.routes![slot] !== 'block' && !!p.routes![slot], `${p.id} ${slot}`).toBe(true);
    }
    for (const d of DEF_PLAYS) expect(COVERAGES[d.coverage], d.id).toBeDefined();
  });

  it('the computer calls every play some time', () => {
    const rng = makeRng(3), off = new Set<string>(), def = new Set<string>();
    for (let i = 0; i < 20000; i++) {
      const s = scrimmage(rng.int(1, 99), rng.int(1, 4), rng.int(1, 15));
      off.add(pickOff(s, rng).id); def.add(pickDef(s, rng).id);
    }
    expect([off.size, def.size]).toEqual([OFF_PLAYS.length, DEF_PLAYS.length]);
  });

  it('no play averages over 9 yards or scores over 6% from the own 25', { timeout: 100000 }, () => {
    const bad: string[] = [], all: [string, number, number][] = [];
    for (const offPlay of OFF_PLAYS) {
      let yards = 0, td = 0, n = 0;
      for (let seed = 0; seed < 200; seed++) {
        const state = scrimmage(25);
        const o = playOut(setup(seed, { state, offPlay, defPlay: pickDef(state, makeRng(seed + 5)), flip: seed % 2 === 1, off: called(seed).off, def: called(seed).def })).result!.outcome;
        if (o.type === 'presnap_penalty') continue;
        const gain = o.turnover?.type === 'fumble' ? o.turnover.at - 25 : o.yards!;
        yards += gain; n++;
        if (!o.turnover && gain >= 75) td++;
      }
      all.push([offPlay.id, +(yards / n).toFixed(2), +((100 * td) / n).toFixed(1)]);
      if (yards / n > 9 || td / n > 0.06) bad.push(`${offPlay.id} ${yards / n} ${td / n}`);
    }
    all.sort((a, b) => b[1] - a[1]);
    console.log('highest', JSON.stringify(all.slice(0, 6)), 'lowest', JSON.stringify(all.slice(-4)), 'most scores', JSON.stringify([...all].sort((a, b) => b[2] - a[2]).slice(0, 4)));
    expect(bad).toEqual([]);
  });
});

describe('where the cards draw the defence', () => {
  it('is where they line up against a two-by-two set', () => {
    for (const d of DEF_PLAYS) {
      const spots = defSpots(d);
      expect(Object.keys(spots).length, d.id).toBe(11);
      const play = createLivePlay(setup(3, { state: scrimmage(40), defPlay: d, offPlay: OFF_PLAYS.find((p) => p.id === 'slants')! }));
      const real = play.view.players.slice(11).map((p) => `${(53.333 / 2 - p.x).toFixed(1)},${(p.z - play.view.losZ).toFixed(1)}`);
      expect(Object.values(spots).map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`), d.id).toEqual(real);
      for (const [, y] of Object.values(spots)) expect(y, d.id).toBeGreaterThan(0.5);
    }
  });
});
