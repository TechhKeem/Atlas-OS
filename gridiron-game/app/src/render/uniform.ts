/** Player shading: one program, coloured per player from a small palette, numbers from a shared atlas. */
import * as THREE from 'three';
import type { TeamLook } from './types';
import { REGION, REGION_COUNT } from './regions';

const COLS = 10, CELL = 128;

export class NumberAtlas {
  readonly texture: THREE.CanvasTexture;
  private ctx: CanvasRenderingContext2D;
  private cells = new Map<string, number>();
  constructor() {
    const c = document.createElement('canvas');
    c.width = c.height = COLS * CELL;
    this.ctx = c.getContext('2d')!;
    this.ctx.fillStyle = '#000';
    this.ctx.fillRect(0, 0, c.width, c.height);
    this.texture = new THREE.CanvasTexture(c);
    this.texture.flipY = false;
    this.texture.anisotropy = 4;
  }
  /** Column and row of a number, drawing it the first time. Red = figure, green = its border. */
  cell(text: string): [number, number] {
    let i = this.cells.get(text);
    if (i === undefined) {
      i = this.cells.size % (COLS * COLS);
      this.cells.set(text, i);
      const x = (i % COLS) * CELL, y = Math.floor(i / COLS) * CELL, g = this.ctx;
      g.save();
      g.beginPath(); g.rect(x, y, CELL, CELL); g.clip();
      g.fillStyle = '#000'; g.fillRect(x, y, CELL, CELL);
      g.font = '900 108px "Arial Black", "Helvetica Neue", Arial, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      const sx = Math.min(1, (CELL - 20) / g.measureText(text).width);
      g.translate(x + CELL / 2, y + CELL / 2 + 5);
      g.scale(sx, 1);
      g.globalCompositeOperation = 'lighter';
      g.strokeStyle = '#0f0'; g.lineWidth = 13; g.strokeText(text, 0, 0);
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = '#f00'; g.fillText(text, 0, 0);
      g.restore();
      this.texture.needsUpdate = true;
    }
    return [i % COLS, Math.floor(i / COLS)];
  }
}

const CHALK = '#e9e5d8', CHARCOAL = '#2a2f2d';
const luma = (c: string) => { const k = new THREE.Color(c); return 0.2126 * k.r + 0.7152 * k.g + 0.0722 * k.b; };
/** Whichever team colour stands out more on a surface. */
const against = (surface: string, a: string, b: string) => (Math.abs(luma(a) - luma(surface)) >= Math.abs(luma(b) - luma(surface)) ? a : b);
const SKIN = ['#f1c7a5', '#e0ac86', '#c68a62', '#a86f49', '#8a5637', '#6b412a', '#4e2f20'];
export const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

export interface PlayerMaterial { material: THREE.Material; dress(look: TeamLook, number: string, away: boolean): void }

export function playerMaterial(atlas: NumberAtlas, id: string): PlayerMaterial {
  const palette = Array.from({ length: REGION_COUNT }, () => new THREE.Color('#888'));
  palette[REGION.skin]!.set(SKIN[hash(id) % SKIN.length]!);
  palette[REGION.shoe]!.set('#17181c');
  palette[REGION.eye]!.set('#1d130e');
  const uniforms = { uPalette: { value: palette }, uNumbers: { value: atlas.texture }, uCell: { value: new THREE.Vector2() } };
  const material = new THREE.MeshPhongMaterial({ side: THREE.DoubleSide, specular: 0x8899aa, shininess: 45 });
  material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float region;\nvarying float vRegion;\nvarying vec2 vNum;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRegion = region;\nvNum = uv;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform vec3 uPalette[${REGION_COUNT}];
uniform sampler2D uNumbers;
uniform vec2 uCell;
varying float vRegion;
varying vec2 vNum;`)
      .replace('#include <color_fragment>', `int region = int(vRegion + 0.5);
vec2 cellUv = (uCell + clamp(vNum, 0.01, 0.99)) / ${COLS.toFixed(1)};
vec2 fig = texture2D(uNumbers, cellUv).rg;
if (region == ${REGION.number}) {
  diffuseColor.rgb = mix(mix(uPalette[${REGION.jersey}], uPalette[${REGION.trim}], smoothstep(0.3, 0.7, fig.g)), uPalette[${REGION.number}], smoothstep(0.35, 0.65, fig.r));
} else diffuseColor.rgb = uPalette[region];`)
      .replace('#include <specularmap_fragment>', `float specularStrength = (int(vRegion + 0.5) == ${REGION.helmet} || int(vRegion + 0.5) == ${REGION.stripe}) ? 0.9 : (int(vRegion + 0.5) == ${REGION.mask} ? 0.6 : 0.05);`)
      // a little edge light lifts players off the turf under the night sky
      .replace('#include <opaque_fragment>', `float rim = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 3.0);
outgoingLight += vec3(0.17, 0.25, 0.42) * rim;
#include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => 'gridline-player';
  return {
    material,
    // Home: team colour with a secondary yoke, chalk pants. Away: chalk with a team-colour yoke, charcoal pants.
    dress(look, number, away) {
      const set = (r: number, c: string) => palette[r]!.set(c);
      const jersey = away ? CHALK : look.primary, pants = away ? CHARCOAL : CHALK;
      set(REGION.jersey, jersey); set(REGION.yoke, away ? look.primary : look.secondary);
      set(REGION.helmet, look.primary); set(REGION.sock, look.primary);
      set(REGION.stripe, against(look.primary, look.secondary, look.numberColor));
      set(REGION.trim, look.secondary); set(REGION.pants, pants);
      set(REGION.pantsTick, against(pants, look.primary, look.secondary));
      set(REGION.number, away ? look.primary : look.numberColor);
      // gloves, boots and belt are the same for everyone
      set(REGION.glove, '#e9eaee'); set(REGION.belt, '#222328'); set(REGION.mask, '#aab0b8'); set(REGION.sole, '#c9ccd2');
      uniforms.uCell.value.set(...atlas.cell(number));
    },
  };
}
