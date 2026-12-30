/** Parses roster CSV text. No file access. Handles the narrow and the wide shape, in any column order. */
import { RATINGS, type Player, type Position, type Rating, type Team } from './types';

const POSITIONS: readonly string[] = ['QB','RB','FB','WR','TE','OT','OG','C','DE','DT','OLB','ILB','CB','FS','SS','K','P','LS'];
const STATUSES: readonly string[] = ['active', 'injured', 'practice', 'suspended'];
const REQUIRED = ['player_id', 'team', 'first', 'last', 'number', 'position', 'depth', 'age', 'overall', ...RATINGS];

function splitCsv(text: string): { line: number; cells: string[] }[] {
  const rows: { line: number; cells: string[] }[] = [];
  let cells: string[] = [], cell = '', quoted = false, line = 1, start = 1;
  const src = text.replace(/^\uFEFF/, '');
  for (let i = 0; i <= src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === undefined) throw new Error(`line ${start}: a quoted value is never closed`);
      if (ch === '"') { if (src[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
      else { if (ch === '\n') line++; cell += ch; }
    } else if (ch === '"' && cell === '') quoted = true;
    else if (ch === ',') { cells.push(cell); cell = ''; }
    else if (ch === '\n' || ch === undefined) {
      cells.push(cell.replace(/\r$/, ''));
      if (cells.some((c) => c.trim() !== '')) rows.push({ line: start, cells });
      cells = []; cell = ''; line++; start = line;
    } else cell += ch;
  }
  return rows;
}

/** Returns one Team per distinct team code, in file order. `names` maps a code to a display name. */
export function parseRoster(csv: string, names: Record<string, string> = {}): Team[] {
  const rows = splitCsv(csv);
  const header = rows.shift();
  if (!header) throw new Error('line 1: the roster file is empty');
  const col = new Map(header.cells.map((h, i) => [h.trim().toLowerCase(), i]));
  const missing = REQUIRED.filter((c) => !col.has(c));
  if (missing.length) throw new Error(`line ${header.line}: missing column(s) ${missing.join(', ')}`);

  const teams = new Map<string, Team>();
  const seen = new Set<string>();
  for (const { line, cells } of rows) {
    const get = (name: string): string => (cells[col.get(name) ?? -1] ?? '').trim();
    const fail = (msg: string): never => { throw new Error(`line ${line}: ${msg}`); };
    if (cells.length !== header.cells.length) fail(`expected ${header.cells.length} values but found ${cells.length}`);
    const text = (name: string): string => get(name) || fail(`'${name}' is blank`);
    const num = (name: string): number => {
      const v = Number(text(name));
      return Number.isFinite(v) ? v : fail(`'${name}' should be a number, got '${get(name)}'`);
    };
    const optional = (name: string): number | null => (get(name) === '' ? null : num(name));

    const id = text('player_id');
    if (seen.has(id)) fail(`player_id '${id}' is used twice`);
    seen.add(id);
    const team = text('team');
    const position = text('position').toUpperCase();
    if (!POSITIONS.includes(position)) fail(`unknown position '${position}'`);
    const status = get('status').toLowerCase() || 'active';
    if (!STATUSES.includes(status)) fail(`unknown status '${status}' (use ${STATUSES.join(', ')})`);
    const r = {} as Record<Rating, number>;
    for (const k of RATINGS) r[k] = num(k);
    const player: Player = {
      id, team, first: get('first'), last: text('last'), number: get('number'), position: position as Position,
      depth: num('depth'), status: status as Player['status'], chartToday: optional('chart_today'),
      age: optional('age'), overall: num('overall'), r,
    };
    let t = teams.get(team);
    if (!t) { t = { id: team, name: names[team] ?? team, players: [] }; teams.set(team, t); }
    t.players.push(player);
  }
  return [...teams.values()];
}
