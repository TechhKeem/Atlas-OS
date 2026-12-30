/** Seeded random numbers (mulberry32). The only source of chance in the sim. */
export interface Rng {
  next(): number;                              // [0,1)
  int(lo: number, hi: number): number;         // inclusive
  chance(p: number): boolean;
  normal(mean: number, sd: number): number;
  weighted<T>(items: readonly T[], weight: (t: T, i: number) => number): T;
}

export function makeRng(seed: number): Rng {
  let a = (seed ^ 0x9e3779b9) >>> 0;
  const next = (): number => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    chance: (p) => next() < p,
    normal: (mean, sd) => mean + sd * Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next()),
    weighted: (items, weight) => {
      const w = items.map(weight);
      let x = next() * w.reduce((s, v) => s + v, 0);
      for (let i = 0; i < items.length; i++) { x -= w[i]!; if (x < 0) return items[i]!; }
      return items[items.length - 1]!;
    },
  };
}
