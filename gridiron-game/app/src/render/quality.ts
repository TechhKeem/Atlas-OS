/** Frame timing: real stats, and a pixel ratio that steps down under load and creeps back up. */
export class Quality {
  ratio: number;
  private max: number;
  private frames: { dt: number; at: number }[] = [];
  private clock = 0;
  private changedAt = 0;
  private wait = 5;
  private raised = false;
  private checkAt = 0;
  constructor(dpr: number) { this.max = Math.min(2, dpr); this.ratio = this.max; }

  private recent(seconds: number) { return this.frames.filter((f) => f.at > this.clock - seconds).map((f) => f.dt); }

  /** Returns true when the ratio changed. */
  tick(dt: number): boolean {
    // a tab switch or a long stall is not load
    if (!(dt > 0) || dt > 0.25) return false;
    this.clock += dt;
    this.frames.push({ dt, at: this.clock });
    while (this.frames.length && this.frames[0]!.at < this.clock - 5) this.frames.shift();
    const since = this.clock - this.changedAt;
    if (since < 1.5 || this.clock < this.checkAt) return false;
    this.checkAt = this.clock + 0.5;
    // one hitch is not load: judge the picture by the steady frames, not the few slowest
    const last = this.recent(1.5).sort((a, b) => a - b).slice(0, -5);
    const avg = last.reduce((a, b) => a + b, 0) / Math.max(1, last.length);
    if (avg > 0.0175 && this.ratio > 1) {
      // if the last step up is what broke it, wait longer before trying again
      if (this.raised && since < 8) this.wait = Math.min(60, this.wait * 2);
      this.raised = false;
      this.ratio = Math.max(1, this.ratio - 0.25);
    } else if (avg < 0.0171 && this.ratio < this.max && since > this.wait) {
      this.raised = true;
      this.ratio = Math.min(this.max, this.ratio + 0.25);
    } else return false;
    this.changedAt = this.clock;
    return true;
  }

  fps() {
    const f = this.recent(1);
    return f.length ? f.length / f.reduce((a, b) => a + b, 0) : 0;
  }
  low1pct() {
    const f = this.frames.map((x) => x.dt).sort((a, b) => b - a);
    if (!f.length) return 0;
    const worst = f.slice(0, Math.max(1, Math.ceil(f.length / 100)));
    return worst.length / worst.reduce((a, b) => a + b, 0);
  }
}
