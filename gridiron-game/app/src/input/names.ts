import type { Button } from './types';

export interface ButtonName {
  /** Symbol or short mark for the on-screen prompt. */
  symbol: string;
  /** Plain name for menus and help text. */
  plain: string;
  /** Short word for touch-screen buttons. */
  touch: string;
}

export const BUTTON_NAMES: Record<Button, ButtonName> = {
  cross: { symbol: '✕', plain: 'Cross button', touch: 'Cross' },
  circle: { symbol: '○', plain: 'Circle button', touch: 'Circle' },
  square: { symbol: '□', plain: 'Square button', touch: 'Square' },
  triangle: { symbol: '△', plain: 'Triangle button', touch: 'Triangle' },
  l1: { symbol: 'L1', plain: 'Left bumper (L1)', touch: 'L1' },
  r1: { symbol: 'R1', plain: 'Right bumper (R1)', touch: 'R1' },
  l2: { symbol: 'L2', plain: 'Left trigger (L2)', touch: 'L2' },
  r2: { symbol: 'R2', plain: 'Right trigger (R2)', touch: 'R2' },
  share: { symbol: 'Share', plain: 'Share button', touch: 'Share' },
  options: { symbol: 'Options', plain: 'Options button', touch: 'Options' },
  l3: { symbol: 'L3', plain: 'Left stick press (L3)', touch: 'L3' },
  r3: { symbol: 'R3', plain: 'Right stick press (R3)', touch: 'R3' },
  up: { symbol: '▲', plain: 'D-pad up', touch: 'Up' },
  down: { symbol: '▼', plain: 'D-pad down', touch: 'Down' },
  left: { symbol: '◀', plain: 'D-pad left', touch: 'Left' },
  right: { symbol: '▶', plain: 'D-pad right', touch: 'Right' },
};
