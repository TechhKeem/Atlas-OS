/** The three views, all easing after the focus point. */
import * as THREE from 'three';
import { WIDTH } from './field';
import type { BallView, CameraMode } from './types';

const SWING = 0.95; // seconds to come round behind a man running the other way

export class CameraRig {
  readonly camera = new THREE.PerspectiveCamera(42, 1.4, 0.3, 600);
  private mode: CameraMode = 'behind';
  private focus = new THREE.Vector2(WIDTH / 2, 35);
  private eye = new THREE.Vector3();
  private look = new THREE.Vector3();
  private snap = true;
  private way: 1 | -1 = 1;           // which way the behind camera looks along the field
  private turn = 0;                  // 0 = looking up the field, 1 = down it; anything between is the camera swinging round the play
  private side = 1;                  // which side it swings by
  private kick = false;              // a kicked ball is up: rise with it and follow
  // the behind camera reads the play from how things move
  private quiet = 9;                 // seconds since anyone moved
  private live = 0;                  // 0 = pre-snap framing, 1 = close behind the play
  private lift = 0;                  // how far the ball is above head height, eased
  private flight = 0;                // 0..1 while the ball is in the air
  private ballAt = new THREE.Vector3();
  private spot = new THREE.Vector2();
  private rate = new THREE.Vector2();
  /** Look-dev only: a fixed viewpoint that replaces the game cameras. */
  fixed: { eye: [number, number, number]; look: [number, number, number]; fov: number } | null = null;

  set(mode: CameraMode, focus: { x: number; z: number }, reverse = false, live = false, kick = false) {
    const way = reverse ? -1 : 1;
    // round the inside of the field, so it never swings out through the stands
    if (way !== this.way && live) this.side = this.spot.x > WIDTH / 2 ? 1 : -1;
    this.kick = kick;
    // a jump of many yards is a new spot between plays: cut there rather than sweep the field
    if (mode !== this.mode || (way !== this.way && !live) || Math.hypot(focus.x - this.focus.x, focus.z - this.focus.y) > 12) { this.snap = true; this.quiet = 9; }
    this.mode = mode; this.way = way;
    this.focus.set(focus.x, focus.z);
  }

  update(dt: number, ball: BallView | null = null, pace = 0) {
    if (this.fixed) {
      this.camera.position.set(...this.fixed.eye);
      this.camera.lookAt(...this.fixed.look);
      if (this.camera.fov !== this.fixed.fov) { this.camera.fov = this.fixed.fov; this.camera.updateProjectionMatrix(); }
      return;
    }
    let { x, y: z } = this.focus;
    const mid = WIDTH / 2;
    const eye = new THREE.Vector3(), look = new THREE.Vector3();
    let fov = 46;
    if (this.mode === 'behind') {
      const moved = ball ? this.ballAt.distanceTo(new THREE.Vector3(ball.x, ball.y, ball.z)) : 0;
      if (ball) this.ballAt.set(ball.x, ball.y, ball.z);
      const flying = !!ball && !ball.heldBy && ball.y > 0.5 && moved > 0.02 && moved < 3;
      this.quiet = pace > 0.6 || flying ? 0 : this.quiet + dt;
      if (this.snap) { this.live = this.quiet > 1.2 ? 0 : 1; this.flight = 0; this.turn = this.way < 0 ? 1 : 0; }
      // ease in on the snap; widen again only once play has been dead a while
      const wantLive = this.quiet < 1.6 ? 1 : 0;
      this.live += (wantLive - this.live) * (1 - Math.exp(-dt * (wantLive ? 2.2 : 1.1)));
      this.flight += ((flying ? 1 : 0) - this.flight) * (1 - Math.exp(-dt * (flying ? 3 : 2)));
      if (flying && ball) {
        // favour the ball, keeping the throwing side in view
        x += (ball.x - x) * this.flight * (this.kick ? 1 : 0.6);
        z += (ball.z - z) * this.flight * (this.kick ? 1 : 0.75);
      }
      // a critically damped spring: follows a runner or a pass with no snap and no overshoot
      if (this.snap) { this.spot.set(x, z); this.rate.set(0, 0); }
      const stiff = 5.5, n = Math.max(1, Math.ceil(dt * 60));
      for (let i = 0; i < n; i++) {
        const h = dt / n;
        this.rate.x += ((x - this.spot.x) * stiff * stiff - 2 * stiff * this.rate.x) * h;
        this.rate.y += ((z - this.spot.y) * stiff * stiff - 2 * stiff * this.rate.y) * h;
        this.spot.addScaledVector(this.rate, h);
      }
      // the camera looks straight along the field and slides; only when the ball starts back the other way does it swing round
      this.turn = THREE.MathUtils.clamp(this.turn - (this.way * dt) / SWING, 0, 1);
      const yaw = Math.PI * this.turn * this.turn * (3 - 2 * this.turn), ahead = Math.cos(yaw), across = Math.sin(yaw) * this.side;
      const cx = mid + (this.spot.x - mid) * 0.85, k = this.live, air = this.flight;
      // a high pass pulls the camera up and back so the ball stays in the picture
      this.lift += ((flying && ball ? Math.max(0, ball.y - 4) : 0) - this.lift) * (1 - Math.exp(-dt * (flying ? 7 : 2)));
      if (this.snap) this.lift = 0;
      const high = this.lift;
      // (a kick goes far higher still, so there the camera climbs nearly as high as the ball and stays close behind it)
      const height = THREE.MathUtils.lerp(11, 5.8, k) + air * 2.4 + high * (this.kick ? 0.82 : 0.6);
      const behind = THREE.MathUtils.lerp(19, 11.5, k) + air * (this.kick ? 4.5 : 2.5) + high * (this.kick ? 0.25 : 1.2);
      fov = THREE.MathUtils.lerp(52, 46, k);
      const to = THREE.MathUtils.lerp(5, 6, k);
      eye.set(cx - behind * across, height, this.spot.y - behind * ahead);
      // a kick at the posts goes far higher than a pass: tip up so it stays below the scoreboard
      look.set(cx + to * across, 0.4 + (this.kick ? high * 0.88 : high * 0.35 + Math.max(0, high - 7) * 0.5), this.spot.y + to * ahead);
      this.eye.copy(eye); this.look.copy(look);
      this.snap = false;
    } else if (this.mode === 'broadcast') {
      eye.set(-23, 15, z); look.set(mid + (x - mid) * 0.5 - 3, 0, z); fov = 34;
    } else {
      eye.set(mid + (x - mid) * 0.5, 30, z - 24); look.set(mid + (x - mid) * 0.5, 0, z + 5); fov = 40;
    }
    // Screens taller than the iPad's get a wider lens so the line stays in frame.
    const aspect = this.camera.aspect;
    if (aspect < 1.4) fov = 2 * Math.atan(Math.tan((fov * Math.PI) / 360) * 1.4 / aspect) * 180 / Math.PI;
    const k = this.snap ? 1 : 1 - Math.exp(-dt * 6);
    this.snap = false;
    this.eye.lerp(eye, k); this.look.lerp(look, k);
    this.camera.position.copy(this.eye);
    this.camera.lookAt(this.look);
    if (Math.abs(this.camera.fov - fov) > 0.01) { this.camera.fov = fov; this.camera.updateProjectionMatrix(); }
  }
}
