/** The final statistics, side by side, with the best player of each kind. */
import type { PlayerStats, TeamStats } from '../sim';
import type { Match } from './match';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const time = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.round(sec) % 60).padStart(2, '0')}`;
const ROWS: [string, (t: TeamStats) => string][] = [
  ['Total yards', (t) => String(t.yards)], ['Passing', (t) => `${t.completions} of ${t.passAttempts}, ${t.passYards}`], ['Rushing', (t) => `${t.rushAttempts} for ${t.rushYards}`],
  ['First downs', (t) => String(t.firstDowns)], ['Third downs', (t) => `${t.thirdDownConversions} of ${t.thirdDownAttempts}`], ['Turnovers', (t) => String(t.interceptions + t.fumblesLost)],
  ['Penalties', (t) => `${t.penalties} for ${t.penaltyYards}`], ['Time with the ball', (t) => time(t.possessionSeconds)],
];
export function boxHtml(m: Match): string {
  const { teams, players } = m.log.box(), top = (f: (p: PlayerStats) => number) => players.reduce<PlayerStats | null>((b, p) => (f(p) > (b ? f(b) : 0) ? p : b), null);
  const p = top((x) => x.passing.yards), r = top((x) => x.rushing.yards), c = top((x) => x.receiving.yards), d = top((x) => x.defence.tackles + x.defence.sacks * 3 + x.defence.interceptions * 5);
  const best = [p && `${p.name} ${p.passing.yards} passing`, r && `${r.name} ${r.rushing.yards} rushing`, c && `${c.name} ${c.receiving.yards} receiving`,
    d && `${d.name} ${d.defence.tackles} ${d.defence.tackles === 1 ? 'tackle' : 'tackles'}${d.defence.sacks ? `, ${d.defence.sacks} ${d.defence.sacks === 1 ? 'sack' : 'sacks'}` : ''}${d.defence.interceptions ? `, ${d.defence.interceptions} picked off` : ''}`].filter(Boolean) as string[];
  return `<table><tr><th>${esc(m.home.name)}</th><th></th><th>${esc(m.away.name)}</th></tr>${ROWS.map(([name, f]) => `<tr><td>${f(teams.home)}</td><td>${name}</td><td>${f(teams.away)}</td></tr>`).join('')}</table>${best.length ? `<p>${esc(best.join('. '))}.</p>` : ''}`;
}
