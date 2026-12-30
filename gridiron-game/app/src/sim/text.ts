/** Plain-English play lines, in our own words. */
import type { Player } from './types';
import type { Detail } from './playmodel';
import type { PlayOutcome } from './rules';
import type { PlayLogEntry } from './stats';

const n = (p: Player | undefined): string => (p ? (p.first ? `${p.first[0]}. ${p.last}` : p.last) : 'someone');
const yds = (y: number): string => (y === 0 ? 'no gain' : y > 0 ? `${y} ${y === 1 ? 'yard' : 'yards'}` : `a loss of ${-y}`);
const flagName = (code: string): string => code.replaceAll('_', ' ');

function action(e: PlayLogEntry, o: PlayOutcome, d: Detail, offence: string): string {
  const turnover = e.events.some((v) => v.type === 'turnover');
  switch (o.type) {
    case 'run': return `${n(d.rusher)} ${d.concept === 'Scramble' ? 'scrambles' : `runs${d.concept ? ` (${d.concept.toLowerCase()})` : ''}`} for ${yds(e.yards)}${turnover ? `, loses the ball and ${n(d.recoverer)} recovers` : ''}.`;
    case 'pass':
      if (!d.receiver && !d.interceptor) return `${n(d.passer)} throws it away.`;
      if (d.interceptor) return `${n(d.passer)} throws ${d.depth} for ${n(d.receiver)} and ${n(d.interceptor)} picks it off.`;
      if (o.end === 'incomplete') return `${n(d.passer)}'s ${d.depth} throw to ${n(d.receiver)} falls incomplete.`;
      return `${n(d.passer)} finds ${n(d.receiver)} (${d.depth}) for ${yds(e.yards)}${turnover ? `, and ${n(d.recoverer)} takes the ball away` : ''}.`;
    case 'sack': return `${n(d.sacker)} brings down ${n(d.passer)} for ${yds(e.yards)}${turnover ? ' and the ball comes loose to the defence' : ''}.`;
    case 'kneel': return `${n(d.rusher)} takes a knee.`;
    case 'spike': return `${n(d.passer)} spikes the ball to stop the clock.`;
    case 'punt': return o.kick?.result === 'blocked' ? `The punt by ${n(d.kicker)} is blocked.`
      : `${n(d.kicker)} punts ${d.distance} yards${o.kick?.result === 'returned' ? `; ${n(d.returner)} returns it ${d.returnYards ?? o.kick.returnYards ?? 0}` : `, ${flagName(o.kick!.result)}`}${turnover ? ' and fumbles it away' : ''}.`;
    case 'field_goal': return `${n(d.kicker)}'s ${d.distance}-yard field goal ${o.kick?.result === 'good' ? 'is good' : o.kick?.result === 'blocked' ? 'is blocked' : 'misses'}.`;
    case 'kickoff': return o.kick?.result === 'returned' ? `${n(d.returner)} returns the kickoff ${yds(d.returnYards ?? o.kick.returnYards ?? 0)}${turnover ? ` and loses the ball to ${n(d.recoverer)}` : ''}.`
      : o.kick?.result === 'out_of_bounds' ? 'The kickoff sails out of bounds.' : o.kick?.result === 'recovered' ? `${offence} get to the kickoff first and keep the ball.`
      : o.kick?.result === 'downed' ? 'Nobody runs the kickoff back, and it is dead where it stopped.' : o.kick?.result === 'fair_catch' ? `${n(d.returner)} makes a fair catch.` : 'The kickoff goes for a touchback.';
    case 'onside': return `${offence} try an onside kick and ${o.kick?.result === 'recovered' ? 'get it back' : 'do not recover it'}.`;
    case 'extra_point': return `${n(d.kicker)}'s extra point ${o.good ? 'is good' : 'is no good'}.`;
    case 'two_point': return `The two-point try ${o.good ? 'succeeds' : 'fails'}.`;
    default: return '';
  }
}

export function describePlay(e: PlayLogEntry, o: PlayOutcome | null, d: Detail, offence: string, defence: string): string {
  const parts: string[] = [];
  if (o && e.type !== 'info' && !e.nullified) parts.push(action(e, o, d, offence));
  const teamOf = (side: string | undefined): string => (side === e.side ? offence : defence);
  for (const v of e.events) {
    if (v.type === 'penalty') parts.push(`Penalty on ${teamOf(v.side)}: ${flagName(v.code!)}, ${v.yards ? yds(v.yards) : 'half the distance to the goal'}.`);
    else if (v.type === 'offsetting') parts.push('Fouls on both sides offset; the down is replayed.');
    else if (v.type === 'penalty_declined') parts.push(`The ${flagName(v.code!)} foul is declined.`);
    else if (v.type === 'touchdown') parts.push(`Touchdown, ${teamOf(v.side)}!`);
    else if (v.type === 'safety') parts.push(`Safety, two points to ${teamOf(v.side)}.`);
    else if (v.type === 'turnover_on_downs') parts.push('Turnover on downs.');
    else if (v.type === 'timeout') parts.push(`Timeout, ${teamOf(v.side)}.`);
    else if (v.type === 'two_minute_warning') parts.push('Two-minute warning.');
    else if (v.type === 'half_end') parts.push('That is halftime.');
    else if (v.type === 'overtime') parts.push('We are going to overtime.');
    else if (v.type === 'game_over') parts.push('Final whistle.');
    else if (v.type === 'ten_second_runoff') parts.push('Ten seconds run off the clock.');
  }
  return parts.join(' ') || 'The clock runs out.';
}
