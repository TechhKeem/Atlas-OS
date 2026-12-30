/** Controller contract. The rest of the game reads PadState only, never navigator.getGamepads(). */
export const BUTTONS = ['cross','circle','square','triangle','l1','r1','l2','r2','share','options','l3','r3','up','down','left','right'] as const;
export type Button = (typeof BUTTONS)[number];
export interface Stick { x: number; y: number } // -1..1, right and DOWN are positive (as the browser reports), dead zone already applied
export interface PadState {
  connected: boolean; source: 'gamepad' | 'keyboard' | 'none'; id: string; mapping: string;
  left: Stick; right: Stick; l2: number; r2: number;            // triggers 0..1
  held: Record<Button, boolean>;
  pressed: Record<Button, boolean>;                              // true only on the frame it went down
  released: Record<Button, boolean>;                             // true only on the frame it went up
  lost: boolean;                                                 // true only on the frame the controller disconnects: pause, and nothing counts as released
  heldMs: Record<Button, number>;                                // how long it has been down (tap = lob, hold = bullet)
}
export interface Input { poll(nowMs: number): PadState; dispose(): void }
