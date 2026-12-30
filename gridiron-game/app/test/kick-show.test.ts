/** What a kick looks like: the foot meets the ball, and the ball goes away from the camera. */
import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { TICK } from '../src/play/body';
import { createLiveKick, NO_KICK_INPUT } from '../src/play/kick';
import { KICK_MOTION } from '../src/play/kick-motion';
import type { KickInput, KickKind, LiveKick } from '../src/play/kick-types';
import { createLivePlay, NO_INPUT } from '../src/play';
import { CameraRig } from '../src/render/camera';
import { kickSetup } from './kick-helpers';
import { setup } from './play-helpers';

const PLACE: KickKind[] = ['kickoff', 'onside', 'field_goal', 'extra_point'];
const kickerOf = (k: LiveKick, id: string) => k.view.players.find((p) => p.id === id)!;

describe('the kick', () => {
  it('starts with a run-up and his foot is at the ball on the tick it leaves', () => {
    for (const kind of [...PLACE, 'punt'] as KickKind[]) for (let seed = 0; seed < 25; seed++) {
      const s = kickSetup(seed, kind), k = createLiveKick(s), id = (kind === 'punt' ? s.kicking.P : s.kicking.K).id;
      const spot = { x: 53.333 / 2, z: k.view.losZ - (kind === 'punt' ? 13 : kind === 'kickoff' || kind === 'onside' ? 0 : 7) };
      const first = { ...kickerOf(k, id) };
      let last = first, swing = 0, seen = false, gone = false, fastest = 0, low = 9;
      for (let i = 0; i < 1500 && !gone; i++) {
        k.step(TICK, NO_KICK_INPUT);
        const p = { ...kickerOf(k, id) }, b = k.view.ball;
        expect(Math.hypot(p.x - last.x, p.z - last.z), `${kind} ${seed} jumps`).toBeLessThan(0.16);
        fastest = Math.max(fastest, p.speed); last = p;
        if (p.anim === (kind === 'punt' ? 'punt' : 'kick')) { if (!seen) low = 9; seen = true; swing += TICK; }
        gone = seen && !b.heldBy && !b.rest && (kind !== 'punt' || b.y > low + 0.05); low = Math.min(low, b.y); // a punt drops from his hands first
        if (!gone && kind !== 'punt' && seen) expect(b.rest, `${kind} ${seed}`).toBe(kind === 'kickoff' || kind === 'onside' ? 'tee' : 'hold');
      }
      expect(gone, `${kind} ${seed}`).toBe(true);
      expect(Math.abs(swing - (kind === 'punt' ? 0.48 : KICK_MOTION.hit)), `${kind} ${seed} timing`).toBeLessThan(0.05);
      const [, dx, dz] = kind === 'punt' ? [0, 0.05, -0.86] : KICK_MOTION.path.find((q) => q[0] >= KICK_MOTION.hit)!;
      expect(Math.hypot(last.x - spot.x - dx, last.z - spot.z - dz), `${kind} ${seed} reach`).toBeLessThan(0.12);
      if (kind === 'kickoff') { expect(Math.hypot(first.x - spot.x, first.z - spot.z)).toBeGreaterThan(6); expect(fastest).toBeGreaterThan(4.5); }
    }
  });
});

/** Runs a kick with the camera the game would use and gives where the ball is for the viewer at every tick. */
function watch(kind: KickKind, seed: number, user: 'kicking' | 'receiving') {
  const s = kickSetup(seed, kind, { user }), k = createLiveKick(s), rig = new CameraRig();
  rig.camera.aspect = 1194 / 834; rig.camera.updateProjectionMatrix();
  const out: { t: number; depth: number; x: number; y: number; coming: boolean; held: boolean; flying: boolean; behind: boolean; ball: { x: number; y: number; z: number } }[] = [];
  let t = 0;
  for (let i = 0; i < 1500 && k.view.phase !== 'dead'; i++) {
    const m = k.view.meter, mid = (m.sweet[0] + m.sweet[1]) / 2;
    const press = m.stage === 'aim' || (m.stage === 'power' && m.value > 0.9) || (m.stage === 'accuracy' && Math.abs(m.value - mid) < 0.012);
    k.step(TICK, { ...NO_KICK_INPUT, kick: user === 'kicking' && press });
    const v = k.view, b = v.ball, air = v.phase === 'live' && !b.heldBy, man = v.players.find((p) => p.id === v.carrier);
    const at = air ? b : v.phase === 'presnap' ? { x: 26.7, z: v.losZ - (kind === 'punt' ? 15 : 5) } : man ?? b;
    rig.set('behind', at, v.coming, v.phase !== 'presnap', air && !b.rest);
    rig.update(TICK, b, v.players.reduce((q, p) => Math.max(q, p.speed), 0));
    rig.camera.updateMatrixWorld(true);
    const cam = new Vector3(b.x, b.y, b.z).applyMatrix4(rig.camera.matrixWorldInverse), ndc = new Vector3(b.x, b.y, b.z).project(rig.camera);
    if (v.phase === 'live') { t += TICK; out.push({ t, depth: -cam.z, x: ndc.x, y: ndc.y, coming: v.coming, held: !!b.heldBy, flying: air && !b.rest, behind: rig.camera.position.z < b.z, ball: { ...b } }); }
  }
  return { out, k };
}

describe('the kicking camera', () => {
  it('keeps a kickoff and a punt in front of it and in the picture, going away, whoever kicks', { timeout: 60000 }, () => {
    for (const kind of ['kickoff', 'punt'] as KickKind[]) for (const user of ['kicking', 'receiving'] as const) for (let seed = 0; seed < 30; seed++) {
      const { out } = watch(kind, seed, user);
      for (const f of out.filter((q) => q.flying && !q.coming)) {
        expect(f.behind, `${kind} ${user} ${seed} ${f.t.toFixed(2)} side`).toBe(true);
        expect(f.depth).toBeGreaterThan(4);
        expect(Math.abs(f.x), `${kind} ${user} ${seed} ${f.t.toFixed(2)} x`).toBeLessThan(0.95);
        expect(Math.abs(f.y), `${kind} ${user} ${seed} ${f.t.toFixed(2)} y`).toBeLessThan(0.8); // under the score bar
      }
    }
  });
  it('comes round behind the returner as he catches it, without a cut and without losing him', { timeout: 60000 }, () => {
    let returns = 0;
    for (const user of ['kicking', 'receiving'] as const) for (let seed = 0; seed < 60; seed++) {
      const { out, k } = watch('kickoff', seed, user);
      if (k.result!.outcome.kick!.result !== 'returned') continue;
      returns++;
      const start = out.findIndex((q) => q.coming), caught = out.findIndex((q) => q.held);
      expect(out[caught]!.t - out[start]!.t).toBeGreaterThan(0.3);
      for (const f of out.slice(start)) { expect(f.depth, `${user} ${seed} ${f.t.toFixed(2)}`).toBeGreaterThan(2.5); expect(Math.abs(f.x), `${user} ${seed} ${f.t.toFixed(2)}`).toBeLessThan(0.95); expect(Math.abs(f.y), `${user} ${seed} ${f.t.toFixed(2)}`).toBeLessThan(0.97); }
      for (const f of out.filter((q) => q.t > out[start]!.t + 1.25)) expect(f.behind, `${user} ${seed}`).toBe(false); // behind him now, at the other end
    }
    expect(returns).toBeGreaterThan(20);
  });
});

describe('the person without the ball', () => {
  it('covering a kick, each press of the switch gives another man', () => {
    for (let seed = 0; seed < 20; seed++) {
      const k = createLiveKick(kickSetup(seed, 'kickoff', { user: 'kicking' }));
      while (k.view.ball.y < 5) { const m = k.view.meter; k.step(TICK, { ...NO_KICK_INPUT, kick: m.stage === 'aim' || (m.stage === 'power' && m.value > 0.95) || (m.stage === 'accuracy' && m.value < 0.3) }); }
      const seen = [k.view.controlled!];
      for (let i = 0; i < 8; i++) { k.step(TICK, { ...NO_KICK_INPUT, switchPlayer: true }); seen.push(k.view.controlled!); for (let j = 0; j < 8; j++) k.step(TICK, NO_KICK_INPUT); }
      expect(new Set(seen).size, `seed ${seed}`).toBe(9);
    }
  });
  it('rushing a field goal he can take any rusher before the snap', () => {
    const k = createLiveKick(kickSetup(3, 'field_goal', { user: 'receiving' })), seen = new Set<string>();
    for (let i = 0; i < 10; i++) { k.step(TICK, { ...NO_KICK_INPUT, switchPlayer: true }); seen.add(k.view.controlled!); }
    expect(seen.size).toBe(10);
  });
  it('during a play, each press of the switch gives another man', () => {
    for (let seed = 0; seed < 20; seed++) {
      const p = createLivePlay(setup(seed, { user: 'defence' }));
      while (p.view.phase === 'presnap') p.step(TICK, NO_INPUT);
      for (let j = 0; j < 12; j++) p.step(TICK, NO_INPUT);
      if (p.view.phase !== 'live') continue;
      const seen = [p.view.controlled!];
      for (let i = 0; i < 7 && p.view.phase === 'live'; i++) { p.step(TICK, { ...NO_INPUT, switchPlayer: true }); seen.push(p.view.controlled!); for (let j = 0; j < 5; j++) p.step(TICK, NO_INPUT); }
      if (p.view.phase === 'live') expect(new Set(seen).size, `seed ${seed}`).toBe(8);
    }
  });
  it('the dive button always sends him through the air', () => {
    let dives = 0;
    for (let seed = 0; seed < 40; seed++) {
      const p = createLivePlay(setup(seed, { user: 'defence' }));
      while (p.view.phase === 'presnap') p.step(TICK, NO_INPUT);
      for (let j = 0; j < 40; j++) p.step(TICK, NO_INPUT);
      p.step(TICK, { ...NO_INPUT, switchPlayer: true });
      const me = () => p.view.players.find((q) => q.id === p.view.controlled)!;
      if (p.view.phase !== 'live' || !['idle', 'walk', 'jog', 'sprint', 'backpedal'].includes(me().anim)) continue;
      const from = { ...me() }, close = p.view.players.some((q) => q.team !== from.team && Math.hypot(q.x - from.x, q.z - from.z) < 2.5); p.step(TICK, { ...NO_INPUT, dive: true });
      if (me().anim === 'block') continue; // a blocker got to him on that very tick
      expect(me().anim, `seed ${seed}`).toBe('dive'); dives++;
      for (let j = 0; j < 18; j++) p.step(TICK, NO_INPUT);
      if (p.view.phase === 'live' && !close) expect(Math.hypot(me().x - from.x, me().z - from.z), `seed ${seed}`).toBeGreaterThan(0.9);
    }
    expect(dives).toBeGreaterThan(20);
    const k = createLiveKick(kickSetup(5, 'kickoff', { user: 'kicking' }));
    const press = (): KickInput => { const m = k.view.meter; return { ...NO_KICK_INPUT, kick: m.stage === 'aim' || (m.stage === 'power' && m.value > 0.95) || (m.stage === 'accuracy' && m.value < 0.3) }; };
    while (k.view.ball.y < 8) k.step(TICK, press());
    k.step(TICK, { ...NO_KICK_INPUT, dive: true });
    expect(k.view.players.find((q) => q.id === k.view.controlled)!.anim).toBe('dive');
  });
});
