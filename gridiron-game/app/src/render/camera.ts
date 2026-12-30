/** The three views, all easing after the focus point. */
import * as THREE from 'three';
import { WIDTH } from './field';
import type { CameraMode } from './types';

export class CameraRig {
  readonly camera = new THREE.PerspectiveCamera(42, 1.4, 0.3, 600);
  private mode: CameraMode = 'behind';
  private focus = new THREE.Vector2(WIDTH / 2, 35);
  private eye = new THREE.Vector3();
  private look = new THREE.Vector3();
  private snap = true;
  /** Look-dev only: a fixed viewpoint that replaces the game cameras. */
  fixed: { eye: [number, number, number]; look: [number, number, number]; fov: number } | null = null;

  set(mode: CameraMode, focus: { x: number; z: number }) {
    if (mode !== this.mode) this.snap = true;
    this.mode = mode;
    this.focus.set(focus.x, focus.z);
  }

  update(dt: number) {
    if (this.fixed) {
      this.camera.position.set(...this.fixed.eye);
      this.camera.lookAt(...this.fixed.look);
      if (this.camera.fov !== this.fixed.fov) { this.camera.fov = this.fixed.fov; this.camera.updateProjectionMatrix(); }
      return;
    }
    const { x, y: z } = this.focus;
    const mid = WIDTH / 2;
    const eye = new THREE.Vector3(), look = new THREE.Vector3();
    let fov = 46;
    if (this.mode === 'behind') {
      const cx = mid + (x - mid) * 0.82;
      eye.set(cx, 5.4, z - 11.5); look.set(cx, 0.4, z + 6);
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
