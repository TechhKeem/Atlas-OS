/** Puts 22 people on the field: a legal offence, a defence that answers it, and everybody's job. */
import type { Lineup } from '../sim/lineup';
import { RATINGS, type Player } from '../sim/types';
import { Body, CENTRE, clamp, WIDTH } from './body';
import { COVERAGES, LINE, OFF_FORMATIONS, ROUTES } from './playbook';
import type { DefPlay, LiveSetup, Slot } from './types';

const OL = ['LT', 'LG', 'C', 'RG', 'RT'] as const;

function offPlayer(l: Lineup, slot: string): Player {
  const n = Number(slot.slice(-1)) - 1;
  if (slot === 'QB') return l.QB[0]!;
  if (slot === 'RB') return l.RB[0]!;
  if (slot === 'FB') return l.FB;
  if (slot.startsWith('WR')) return l.WR[n]!;
  if (slot.startsWith('TE')) return l.TE[n]!;
  return l.OL[OL.indexOf(slot as typeof OL[number])]!;
}

export function buildOffence(s: LiveSetup, losZ: number): Body[] {
  const team = s.offSide === 'home' ? 0 : 1;
  const form = OFF_FORMATIONS[s.offPlay.formation] ?? OFF_FORMATIONS['Shotgun Spread 2x2']!;
  const out: Body[] = [];
  const add = (slot: string, px: number, py: number): void => {
    const b = new Body(offPlayer(s.off, slot), true, team);
    b.slot = slot; b.x = b.ax = CENTRE - px * (s.flip && !OL.includes(slot as typeof OL[number]) ? -1 : 1); b.z = b.az = losZ + py; b.heading = 0;
    b.job = slot === 'QB' ? 'qb' : 'block';
    out.push(b);
  };
  for (const slot of OL) add(slot, LINE[slot]![0], LINE[slot]![1]);
  // exactly seven on the line: the five, plus the widest man on each side who is near it
  const names = Object.keys(form);
  let left = '', right = '';
  for (const n of names) {
    const [px, py] = form[n]!;
    if (py < -1.21) continue;
    if (px < 0 && (!left || px < form[left]![0])) left = n;
    if (px > 0 && (!right || px > form[right]![0])) right = n;
  }
  if (form.TE1 && form.TE2) { left = 'TE2'; }
  for (const n of names) {
    const [px, py] = form[n]!;
    const onLine = n === left || n === right;
    add(n, px, n === 'QB' ? py : onLine ? -0.7 : Math.min(py, -1.3));
  }
  for (const b of out) {
    const route = s.offPlay.routes?.[b.slot];
    if (s.offPlay.kind !== 'pass' || !route || route === 'block' || b.slot === 'QB') continue;
    b.job = 'route';
    const right2 = s.flip ? b.x < CENTRE : b.x <= CENTRE; // offence-right is -x; a man in the middle flips too
    const pts = ROUTES[route] ?? [];
    b.npath = pts.length;
    for (let i = 0; i < pts.length; i++) {
      const [rx, ry] = pts[i]!;
      b.path[i * 2] = clamp(b.ax + (right2 ? -rx : rx), 1.2, WIDTH - 1.2);
      b.path[i * 2 + 1] = clamp(b.az + ry, 1, 118.5);
    }
    b.settle = route === 'hitch' || route === 'curl' || route === 'comeback' || route === 'screen' || route === 'flat';
  }
  return out;
}

const FRONTS: Record<string, string[]> = {
  '4-3': ['DE1', 'DT1', 'DT2', 'DE2', 'OLB1', 'ILB1', 'OLB2', 'CB1', 'CB2', 'FS', 'SS'],
  '3-4': ['DE1', 'DT1', 'DE2', 'OLB1', 'ILB1', 'ILB2', 'OLB2', 'CB1', 'CB2', 'FS', 'SS'],
  Nickel: ['DE1', 'DT1', 'DT2', 'DE2', 'ILB1', 'ILB2', 'CB1', 'CB2', 'CB3', 'FS', 'SS'],
  Dime: ['DE1', 'DT1', 'DT2', 'DE2', 'ILB1', 'CB1', 'CB2', 'CB3', 'CB4', 'FS', 'SS'],
  'Goal Line D': ['DE1', 'DT1', 'DT2', 'DE2', 'DT3', 'DE3', 'OLB1', 'ILB1', 'OLB2', 'CB1', 'CB2'],
};

function defPlayer(l: Lineup, slot: string): Player {
  if (slot === 'FS') return l.FS;
  if (slot === 'SS') return l.SS;
  const pos = slot.replace(/\d+$/, '') as 'DE' | 'DT' | 'OLB' | 'ILB' | 'CB';
  const list = l[pos];
  return list[Number(slot.slice(pos.length)) - 1] ?? list[0]!;
}

export function buildDefence(s: LiveSetup, losZ: number, off: Body[]): Body[] {
  const team = s.offSide === 'home' ? 1 : 0;
  const slots = FRONTS[s.defPlay.formation] ?? FRONTS['4-3']!;
  const cov = COVERAGES[s.defPlay.coverage] ?? COVERAGES['Cover 3']!;
  const used = new Set<string>();
  const out = slots.map((slot) => {
    let p = defPlayer(s.def, slot);
    // a short roster can put one man in two slots: find him a stand-in
    if (used.has(p.id)) p = [...s.def.DE, ...s.def.DT, ...s.def.OLB, ...s.def.ILB, ...s.def.CB, s.def.FS, s.def.SS].find((q) => !used.has(q.id)) ?? p;
    used.add(p.id);
    const b = new Body(p, false, team);
    b.slot = slot; b.heading = Math.PI;
    return b;
  });
  const isDL = (b: Body): boolean => b.slot.startsWith('D');
  // who rushes: the line, the called blitzers, then linebackers until the coverage's number
  const rushers = out.filter((b) => isDL(b) || s.defPlay.blitz.includes(b.slot));
  for (const slot of ['OLB1', 'OLB2', 'ILB2', 'ILB1', 'SS']) {
    const b = out.find((q) => q.slot === slot);
    if (b && rushers.length < cov.rush && !rushers.includes(b)) rushers.push(b);
  }
  for (const b of rushers) b.job = 'rush';
  let cover = out.filter((b) => b.job !== 'rush');

  const deepOrder = cov.deep >= 4 ? ['CB1', 'CB2', 'FS', 'SS'] : cov.deep === 3 ? ['CB1', 'CB2', 'FS'] : cov.deep === 2 ? ['FS', 'SS'] : ['FS'];
  const deep: Body[] = [];
  for (const slot of deepOrder) {
    const b = cover.find((q) => q.slot === slot);
    if (b && deep.length < cov.deep) deep.push(b);
  }
  cover = cover.filter((b) => !deep.includes(b));
  const eligible = off.filter((b) => b.slot !== 'QB' && !OL.includes(b.slot as typeof OL[number]));
  eligible.sort((a, b) => Math.abs(b.x - CENTRE) - Math.abs(a.x - CENTRE));
  if (cov.under === 'man') {
    const free = [...cover];
    for (const r of eligible) {
      let best = -1, score = 1e9;
      for (let i = 0; i < free.length; i++) {
        const d = free[i]!, back = r.slot === 'RB' || r.slot === 'FB' || r.slot.startsWith('TE');
        const fit = (d.slot.startsWith('CB') ? (back ? 30 : 0) : back ? 0 : 20) + Math.abs(r.ax - CENTRE) * (d.slot.startsWith('CB') ? -0.1 : 0.1);
        if (fit < score) { score = fit; best = i; }
      }
      if (best < 0) break;
      const d = free.splice(best, 1)[0]!;
      d.job = 'man'; d.mark = r;
    }
    cover = free;
  }
  // zones: deep ones split the width evenly, short ones fill underneath
  const deepX = (i: number): number => WIDTH * (i + 0.5) / deep.length;
  // offence-left is +x, so left to right in field x is CB2, strong safety, free safety, CB1
  const rank: Record<string, number> = { CB2: 0, SS: 1, FS: 2, CB1: 3 };
  const order = [...deep].sort((a, b) => rank[a.slot]! - rank[b.slot]!);
  order.forEach((b, i) => { b.job = 'zone'; b.deep = true; b.ax = deepX(i); b.az = Math.min(118, losZ + (deep.length === 1 ? 15 : 14)); });
  const under = cover.filter((b) => b.job !== 'man');
  // CB1 lines up on the offence's left (+x), so he sorts to the high end
  const side = (b: Body): number => ({ CB1: 3, CB2: -3, CB3: -2, CB4: 2, OLB1: 1.5, OLB2: -1.5, ILB1: 0.5, ILB2: -0.5, SS: -1, FS: 1 })[b.slot] ?? 0;
  under.sort((a, b) => side(a) - side(b));
  under.forEach((b, i) => {
    b.job = 'zone';
    b.ax = under.length === 1 ? CENTRE : 6 + (WIDTH - 12) * i / (under.length - 1);
    b.az = Math.min(118, losZ + (i === 0 || i === under.length - 1 ? 6 : 8));
  });

  // where they line up
  const front = out.filter(isDL);
  const spots: Record<number, number[]> = { 3: [-3, 0, 3], 4: [-4.4, -1.3, 1.3, 4.4], 6: [-5.6, -3.4, -1.1, 1.1, 3.4, 5.6] };
  const frontX = spots[front.length] ?? spots[4]!;
  const lr = [...front].sort((a, b) => fx(a.slot) - fx(b.slot));
  function fx(slot: string): number { return { DE1: -3, DT1: -1, DT3: 0, DT2: 1, DE2: 3, DE3: 2 }[slot] ?? 0; }
  lr.forEach((b, i) => { b.x = CENTRE + frontX[i]!; b.z = losZ + 0.9; });
  const wide = eligible.filter((r) => Math.abs(r.x - CENTRE) > 7);
  const place = (b: Body, x: number, depth: number): void => { b.x = clamp(x, 1, WIDTH - 1); b.z = clamp(losZ + depth, losZ + 0.9, 119); };
  const taken: Body[] = [];
  const press = (slot: string): Body | undefined => {
    const want = slot === 'CB1' ? 1 : slot === 'CB2' ? -1 : 0;
    return wide.find((r) => !taken.includes(r) && (want === 0 || Math.sign(r.x - CENTRE) === want)) ?? wide.find((r) => !taken.includes(r));
  };
  for (const b of out) {
    if (isDL(b)) continue;
    if (b.job === 'rush' && b.slot.startsWith('CB')) place(b, CENTRE - 6, 4); // a corner comes off the slot
    else if (b.job === 'rush' && front.length === 4 && b.slot.startsWith('OLB') && s.defPlay.formation === '4-3') { // through a gap, not round the end
      place(b, CENTRE + (b.slot === 'OLB1' ? 2.6 : -2.6), 2.8);
    } else if (b.job === 'rush') { // blitzer creeps to the line
      place(b, CENTRE + (b.slot === 'OLB1' || b.slot === 'ILB1' ? 1 : -1) * (b.slot.startsWith('OLB') ? 6.8 : 2), b.slot.startsWith('OLB') ? 1 : 3.2);
    } else if (b.job === 'man' && !b.slot.startsWith('CB') && b.slot !== 'FS') {
      place(b, b.mark!.x, 4.5); // a man defender starts close enough to matter
    } else if (b.slot.startsWith('CB')) {
      const r = b.job === 'man' ? b.mark! : press(b.slot);
      const look = s.defPlay.look === 'press' ? -3 : s.defPlay.look === 'soft' ? 2.5 : 0;
      if (r) { taken.push(r); place(b, r.x, (b.deep ? 7 : 5) + look); }
      else place(b, CENTRE + (b.slot === 'CB1' ? 12 : -12), 6);
    } else if (b.slot === 'FS') place(b, b.deep ? (CENTRE + b.ax) / 2 : CENTRE + 6, 13);
    else if (b.slot === 'SS') place(b, b.deep ? (CENTRE + b.ax) / 2 : CENTRE - 7, b.deep ? 12 : 7);
    else {
      const x = { OLB1: 5, OLB2: -5, ILB1: slots.includes('ILB2') ? 2.2 : 0, ILB2: -2.2 }[b.slot] ?? 0;
      place(b, CENTRE + x, 4.5);
    }
  }
  // nobody starts inside anybody else
  for (let k = 0; k < 4; k++) for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
    const a = out[i]!, b = out[j]!, d = a.dist(b);
    if (d >= 1) continue;
    b.x = clamp(b.x + (b.x >= a.x ? 1 : -1) * (1.05 - d), 1, WIDTH - 1);
  }
  return out;
}

/** Where each defender lines up against a standard two-by-two set, for the play cards: yards from the ball, x positive to
 *  the offence's right, y positive downfield. It runs the same alignment code the snap does, on a team of nobodies. */
export function defSpots(p: DefPlay): Record<Slot, [number, number]> {
  const r = Object.fromEntries(RATINGS.map((k) => [k, 70])) as Player['r'];
  let n = 0;
  const man = (position: string): Player => ({ id: `spot${n++}`, number: n, position, r }) as unknown as Player;
  const men = (position: string, count: number): Player[] => Array.from({ length: count }, () => man(position));
  const nobody = {
    QB: men('QB', 1), RB: men('RB', 1), FB: man('FB'), WR: men('WR', 4), TE: men('TE', 3), OL: men('C', 5),
    DE: men('DE', 3), DT: men('DT', 3), OLB: men('OLB', 2), ILB: men('ILB', 2), CB: men('CB', 4), FS: man('FS'), SS: man('SS'),
  } as unknown as Lineup;
  const s = { offSide: 'home', off: nobody, def: nobody, defPlay: p, offPlay: { id: '', name: '', formation: 'Shotgun Spread 2x2', kind: 'run' } } as unknown as LiveSetup;
  const losZ = 50;
  return Object.fromEntries(buildDefence(s, losZ, buildOffence(s, losZ)).map((b) => [b.slot, [CENTRE - b.x, b.z - losZ]]));
}
