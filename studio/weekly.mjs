#!/usr/bin/env node
// The weekly playbook: what Sunday's Social Media Evaluation learned, handed to
// the edit, script, content manager and carousel skills (Hakeem, 2026-12-29).
//
//   node studio/weekly.mjs results             his posts' numbers from Runway (DESK_READ_KEY or DESK_WRITE_KEY)
//   node studio/weekly.mjs show [part]         the newest playbook: evaluation, edit, script, manager, carousel or all
//   node studio/weekly.mjs check [file]        is the playbook complete and allowed?
//   node studio/weekly.mjs apply [file]        rewrite the weekly part of the five skills and file the evaluation
//   node studio/weekly.mjs send [file]         give it to Scribe, Scout and Connie in Runway, with the 5 carousel ideas (DESK_WRITE_KEY)
//
// One file, studio/weekly-playbook.json, is the source. The Sunday run pushes it
// to branch claude/weekly-playbook; `show` reads that branch and main's copy and
// prints the newer one, so nobody waits for a merge.

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FILE = 'studio/weekly-playbook.json';
const BRANCH = 'claude/weekly-playbook';
const RUNWAY = process.env.RUNWAY_URL || 'https://runway.financekeem.com';
export const SKILLS = {
  evaluation: '.claude/skills/fk-social-evaluation/SKILL.md',
  edit: '.claude/skills/fk-reel/SKILL.md',
  script: '.claude/skills/fk-script/SKILL.md',
  manager: '.claude/skills/fk-content-manager/SKILL.md',
  carousel: '.claude/skills/fk-carousel/SKILL.md',
};
const START = '<!-- WEEKLY:START -->';
const END = '<!-- WEEKLY:END -->';

// Claims he can't make, in the parts that turn into scripts, edits and captions.
const BANNED = [
  [/\bannuit(y|ies)\b/i, 'says "annuity" (he says "private pension account")'],
  [/can'?t (be lost|lose (money|your))|won'?t run out|never run out/i, 'promises money can\'t be lost or won\'t run out'],
  [/\bDM me\b/i, 'says "DM me" (the call to action is Comment PLAN or LIFE)'],
];

// Hakeem's safeguard (2026-12-29): one lucky video never makes a rule. A line is a rule only when at least this
// many different videos show it; anything less is an early sign, tried only in the test reels (1 in 5).
// Carousels work the same way: `videos` then lists carousel titles. Only two are studied a week, so the titles
// carry over from week to week until 3 agree.
export const PATTERN = 3;
// The looks Runway can hand Carrol (Runway src/carrol.js DESIGNS).
export const LOOKS = ['glass-photo', 'bold-split', 'editorial', 'clean-type', 'quote-card', 'title-pill'];
// What he asked to have studied on the best two carousels.
export const STUDY = ['design', 'cta', 'information', 'length', 'background', 'font', 'style', 'sentiment'];
export const isRule = (x) => new Set((x.videos || []).map((v) => String(v).trim().toLowerCase())).size >= PATTERN;

/** Last week's rules that this week changes or drops without a pattern behind the change. */
export function unearned(prev, next) {
  if (!prev) return [];
  const out = [];
  const lines = (p) => [
    ...p.scorecard.map((x) => ({ ...x, id: `scorecard: ${x.area}`, text: x.judge })),
    ...p.edit.styles.map((x) => ({ ...x, id: `style: ${x.name}`, text: x.recipe })),
    ...(p.carousel?.looks || []).map((x) => ({ ...x, id: `look: ${x.design}`, text: x.design })),
    ...['edit', 'script', 'manager', 'carousel'].filter((k) => p[k]).flatMap((k) => ['do', 'stop'].flatMap((d) => p[k][d].map((x) => ({ ...x, id: `${k} ${d}: ${x.line}`, text: x.line })))),
  ];
  const now = new Map(lines(next).map((x) => [x.id, x]));
  const dropped = new Map((next.retired || []).map((x) => [x.rule, x]));
  for (const old of lines(prev).filter(isRule)) {
    const n = now.get(old.id);
    if (n && (n.text === old.text || isRule(n))) continue;
    if (!n && dropped.has(old.id) && isRule(dropped.get(old.id))) continue;
    out.push(`"${old.id}" is a rule from last week. Keep it, or show ${PATTERN} pieces behind the change${n ? '' : ' in "retired" ({ rule, why, videos })'}`);
  }
  return out;
}

/** What is wrong with a playbook ([] when it can be used). */
export function problems(p) {
  const out = [];
  const need = (ok, why) => { if (!ok) out.push(why); };
  const list = (v, min) => Array.isArray(v) && v.length >= min;
  const seen = (v) => Array.isArray(v) && v.length >= 1 && v.every((x) => typeof x === 'string' && x.trim());
  const rules = (v) => Array.isArray(v) && v.every((x) => typeof x?.line === 'string' && x.line.trim() && x.line.length <= 400 && seen(x.videos));
  const texts = (v) => Array.isArray(v) && v.every((x) => typeof x === 'string' && x.trim() && x.length <= 400);
  if (!p || typeof p !== 'object') return ['not a playbook'];
  need(/^\d{4}-\d{2}-\d{2}$/.test(p.week || ''), 'week must be the Sunday\'s date, YYYY-MM-DD');
  need(typeof p.summary === 'string' && p.summary.trim(), 'summary is missing');
  need(list(p.platforms, 1) && p.platforms.every((x) => x.name && typeof x.seen === 'boolean' && x.note), 'platforms: each needs name, seen (true or false) and note');
  need(list(p.scorecard, 5) && p.scorecard.every((x) => x.area && x.judge && x.why && seen(x.videos)), 'scorecard: at least 5 rows, each with area, judge, why and videos (the titles that show it)');
  need(list(p.improvements, 3) && p.improvements.every((x) => x.area && x.change && x.evidence), 'improvements: at least 3, each with area, change and evidence');
  need(list(p.winners, 1) && p.winners.every((x) => x.title && x.platform && x.numbers && x.why), 'winners: each needs title, platform, numbers and why');
  need(Array.isArray(p.niche) && p.niche.every((x) => x.title && x.url && x.numbers && x.why), 'niche: each needs title, url, numbers (or "none shown") and why');
  const e = p.edit || {}; const s = p.script || {}; const m = p.manager || {};
  need(list(e.styles, 2) && e.styles.every((x) => x.name && x.recipe && x.evidence && seen(x.videos)), 'edit.styles: at least 2, each with name, recipe, evidence and videos');
  need(rules(e.do) && rules(e.stop), 'edit.do and edit.stop: each needs line and videos');
  need(list(s.hooks, 3) && s.hooks.every((x) => x.line && x.source && x.shape), 'script.hooks: at least 3, each with line, source and shape');
  for (const k of ['rehooks', 'bridges', 'ctas']) need(texts(s[k]), `script.${k} must be a list of short lines`);
  need(rules(s.do) && rules(s.stop), 'script.do and script.stop: each needs line and videos');
  need(typeof p.test === 'string' && p.test.trim(), 'test: what this week\'s test reels should try');
  need(p.retired === undefined || (Array.isArray(p.retired) && p.retired.every((x) => x.rule && x.why && seen(x.videos))), 'retired: each needs rule, why and videos');
  need(rules(m.do) && rules(m.stop), 'manager.do and manager.stop: each needs line and videos');
  const c = p.carousel || {};
  need(Array.isArray(c.ideas) && c.ideas.length === 5 && c.ideas.every((x) => x.title && x.from && x.angle && ['retirement', 'moms'].includes(x.audience)), 'carousel.ideas: exactly 5, each with title, from (the top piece it comes from), angle and audience (retirement or moms)');
  need(Array.isArray(c.ideas) && new Set(c.ideas.map((x) => x.from)).size === c.ideas.length, 'carousel.ideas: each comes from a different piece');
  need(Array.isArray(c.studied) && c.studied.length <= 2 && c.studied.every((x) => x.title && x.platform && x.numbers && STUDY.every((k) => typeof x[k] === 'string' && x[k].trim())), `carousel.studied: the best 2 (fewer only when fewer could be read), each with title, platform, numbers, ${STUDY.join(', ')}`);
  need(Array.isArray(c.looks) && c.looks.every((x) => LOOKS.includes(x.design) && x.why && seen(x.videos)), `carousel.looks: each needs design (${LOOKS.join(', ')}), why and videos (carousel titles)`);
  need(rules(c.do) && rules(c.stop), 'carousel.do and carousel.stop: each needs line and videos (carousel titles)');
  need(typeof c.test === 'string' && c.test.trim(), 'carousel.test: what this week\'s test carousel should try');
  const usable = JSON.stringify([e.styles, e.do, s.hooks, s.rehooks, s.bridges, s.ctas, s.do, m.do, c.ideas, c.do, c.looks, c.test]);
  for (const [re, why] of BANNED) if (re.test(usable)) out.push(why);
  if (JSON.stringify(p).includes('<!--')) out.push('contains an HTML comment');
  if (JSON.stringify(p).length > 60000) out.push('too long: keep what matters');
  return out;
}

const bullets = (a) => (a || []).map((x) => `- ${x}`).join('\n');
const section = (title, body) => (body ? `**${title}**\n${body}\n` : '');

// Do and Stop, with the rules apart from the early signs.
const doStop = (x, test, [many, tests] = ['videos', 'test reels']) => {
  const pick = (k, ok) => bullets(x[k].filter((l) => isRule(l) === ok).map((l) => l.line));
  const early = [pick('do', false).replace(/^- /gm, '- Try: '), pick('stop', false).replace(/^- /gm, '- Try without: ')].filter(Boolean).join('\n');
  return [section(`Do (rules: ${PATTERN} or more ${many} show it)`, pick('do', true)), section('Stop (rules)', pick('stop', true)),
    section(`Early signs (fewer than ${PATTERN} ${many}: only for the ${tests}, 1 in 5)`, early), section('This week\'s test', test)].filter(Boolean).join('\n');
};

/** One skill's weekly part, as Markdown. */
export function render(p, part) {
  const top = `## This week (rewritten every Sunday; evaluation of ${p.week})\n`;
  const w = section('What won', p.winners.map((x) => `- "${x.title}" (${x.platform}): ${x.numbers}. ${x.why}`).join('\n'));
  if (part === 'evaluation') {
    return [top, p.summary, '',
      section('Judge content on this', `\n| Area | What good looks like now | Why | Standing |\n|---|---|---|---|\n${p.scorecard.map((x) => `| ${[x.area, x.judge, x.why, isRule(x) ? `Rule (${x.videos.length} videos)` : `Early sign (${x.videos.length})`].map((c) => String(c).replace(/\|/g, '/')).join(' | ')} |`).join('\n')}`),
      section('Improvements asked for last time (check each one first)', p.improvements.map((x) => `- ${x.area}: ${x.change}`).join('\n')), w,
      section('What could be read', p.platforms.map((x) => `- ${x.name}: ${x.seen ? '' : 'NOT SEEN. '}${x.note}`).join('\n'))].join('\n').trim();
  }
  if (part === 'edit') {
    const style = (x) => `- **${x.name}.** ${x.recipe} (${x.evidence})`;
    return [top, section(`Winning styles, best first (${PATTERN} or more videos)`, p.edit.styles.filter(isRule).map(style).join('\n') || '- None proven yet: use his standing styles (`fk-edit-*`), him on camera.'),
      section('Promising styles (early signs: test reels only)', p.edit.styles.filter((x) => !isRule(x)).map(style).join('\n')),
      doStop(p.edit, p.test), w].join('\n').trim();
  }
  if (part === 'script') {
    const s = p.script;
    return [top, section('Winning hooks (keep the original words)', s.hooks.map((x) => `- "${x.line}" (${x.source}). Shape: ${x.shape}`).join('\n')),
      section('Rehooks', bullets(s.rehooks)), section('Bridges', bullets(s.bridges)), section('Calls to action', bullets(s.ctas)),
      doStop(s, p.test)].join('\n').trim();
  }
  if (part === 'manager') return [top, doStop(p.manager, p.test), w].join('\n').trim();
  if (part === 'carousel') {
    const c = p.carousel;
    const look = (x) => `- **${x.design}.** ${x.why} (${x.videos.join('; ')})`;
    return [top, section('5 carousel ideas from his best pieces', c.ideas.map((x, i) => `${i + 1}. **${x.title}** (from "${x.from}", ${x.audience === 'moms' ? 'mothers' : 'retirement'}). ${x.angle}`).join('\n')),
      section('The best 2 carousels, and what made them work', c.studied.map((x) => `- **${x.title}** (${x.platform}): ${x.numbers}\n${STUDY.map((k) => `  - ${k === 'cta' ? 'Call to action' : k[0].toUpperCase() + k.slice(1)}: ${x[k]}`).join('\n')}`).join('\n') || 'None had numbers this week.'),
      section(`Proven looks (${PATTERN} or more carousels)`, c.looks.filter(isRule).map(look).join('\n') || '- None proven yet: use the look in `spec.design`.'),
      section('Promising looks (early signs: test carousels only)', c.looks.filter((x) => !isRule(x)).map(look).join('\n')),
      doStop(c, c.test, ['carousels', 'test carousels'])].join('\n').trim();
  }
  throw new Error(`No part called ${part}: use evaluation, edit, script, manager or carousel.`);
}

/** The whole evaluation, for Hakeem and the archive. */
export function report(p) {
  return `# Social media evaluation, ${p.week}\n\n${p.summary}\n\n## Improvements, most important first\n\n`
    + p.improvements.map((x, i) => `${i + 1}. **${x.area}.** ${x.change}\n   Evidence: ${x.evidence}`).join('\n')
    + `\n\n## Best in the niche\n\n${p.niche.length ? p.niche.map((x) => `- [${x.title}](${x.url})${x.creator ? `, ${x.creator}` : ''}: ${x.numbers}. ${x.why}`).join('\n') : 'None could be read with real numbers this week.'}`
    + `\n\n${['evaluation', 'edit', 'script', 'manager', 'carousel'].map((k) => render(p, k).replace(/^## This week.*$/m, `## Given to: ${{ evaluation: 'this evaluation', edit: 'Edit (Eddy)', script: 'Scripts (Scribe)', manager: 'Content manager (Connie)', carousel: 'Carousels (Carrol)' }[k]}`)).join('\n\n')}\n`;
}

/** A skill file with its weekly part replaced; everything outside the markers is untouched. */
export function swap(text, body) {
  const a = text.indexOf(START); const b = text.indexOf(END);
  if (a < 0 || b < a || text.indexOf(START, a + 1) >= 0) throw new Error('the skill has lost its WEEKLY markers');
  return `${text.slice(0, a + START.length)}\n${body}\n${text.slice(b)}`;
}

/** The last playbook before this one, from the pushed branch or main (null when there is none). */
function before(week) {
  const got = [`origin/${BRANCH}`, 'origin/main', 'HEAD'].map((ref) => git('show', `${ref}:${FILE}`)).filter((r) => r.status === 0)
    .map((r) => { try { return JSON.parse(r.stdout); } catch { return null; } }).filter((p) => p && p.week < week && !problems(p).length);
  return got.sort((a, b) => b.week.localeCompare(a.week))[0] || null;
}

const git = (...args) => spawnSync('git', args, { cwd: ROOT, encoding: 'utf8', timeout: 60000 });
/** The newest playbook: the pushed branch or this copy, whichever is later. */
export async function newest() {
  // The branch goes first, so it wins when both hold the same week.
  const found = [];
  git('fetch', '-q', 'origin', `+refs/heads/${BRANCH}:refs/remotes/origin/${BRANCH}`);
  const r = git('show', `origin/${BRANCH}:${FILE}`);
  if (r.status === 0) { try { const p = JSON.parse(r.stdout); if (!problems(p).length) found.push(p); } catch { /* a broken copy is ignored */ } }
  try { found.push(JSON.parse(await readFile(join(ROOT, FILE), 'utf8'))); } catch { /* none here yet */ }
  if (!found.length) throw new Error('No playbook yet.');
  return found.sort((a, b) => String(b.week).localeCompare(String(a.week)))[0];
}

async function desk(name, args = {}) {
  const key = process.env.DESK_WRITE_KEY || process.env.DESK_READ_KEY;
  if (!key) throw new Error('No desk key here (DESK_WRITE_KEY). This runs in the atlas-os environment.');
  const res = await fetch(`${RUNWAY}/api/desk/tool`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Desk-Key': key }, body: JSON.stringify({ name, args }), signal: AbortSignal.timeout(60000) });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.ok === false) throw new Error(`Runway said ${res.status}: ${body.error || 'no reason given'}`);
  return body.result;
}

const payload = (p) => ({ week: p.week, script: render(p, 'script'), edit: render(p, 'edit'), manager: render(p, 'manager'), winning: p.edit.styles.filter(isRule).map((x) => x.name),
  carousel: render(p, 'carousel'), looks: p.carousel.looks.filter(isRule).map((x) => x.design), ideas: p.carousel.ideas });

/**
 * Hands Runway the newest playbook when it doesn't have it yet. Eddy's daily run calls this (studio.mjs jobs),
 * so a Sunday run without a desk key still reaches Connie, Scribe and Scout by Monday morning.
 */
export async function sync({ call = desk, book } = {}) {
  const p = book || await newest();
  const bad = problems(p);
  if (bad.length) throw new Error(`the playbook has problems: ${bad[0]}`);
  const has = (await call('content_results')).playbook?.week;
  if (has && has >= p.week) return `Runway already has the playbook for ${has}.`;
  const r = await call('save_playbook', payload(p));
  return `Runway now has the playbook for ${r.week}.`;
}

async function main([cmd, arg]) {
  const readable = async () => {
    const p = JSON.parse(await readFile(arg ? resolve(arg) : join(ROOT, FILE), 'utf8'));
    let bad = problems(p);
    if (!bad.length) bad = unearned(before(p.week), p);
    if (bad.length) throw new Error(`The playbook can't be used yet:\n- ${bad.join('\n- ')}`);
    return p;
  };
  if (cmd === 'results') return console.log(JSON.stringify(await desk('content_results'), null, 1));
  if (cmd === 'show') {
    const p = await newest();
    const parts = !arg || arg === 'all' ? Object.keys(SKILLS) : [arg];
    return console.log(parts.map((k) => render(p, k)).join('\n\n'));
  }
  if (cmd === 'check') { const p = await readable(); return console.log(`OK: the playbook for ${p.week} is complete.`); }
  if (cmd === 'apply') {
    const p = await readable();
    // Everything is worked out before anything is written, so a failure changes nothing.
    const next = [];
    for (const [part, file] of Object.entries(SKILLS)) next.push([file, swap(await readFile(join(ROOT, file), 'utf8'), render(p, part))]);
    next.push([FILE, `${JSON.stringify(p, null, 2)}\n`], [`studio/evaluations/${p.week}.md`, report(p)]);
    await mkdir(join(ROOT, 'studio/evaluations'), { recursive: true });
    for (const [file, text] of next) await writeFile(join(ROOT, file), text);
    return console.log(`Rewrote:\n${next.map(([f]) => `- ${f}`).join('\n')}`);
  }
  if (cmd === 'send') {
    const p = await readable();
    const r = await desk('save_playbook', payload(p));
    return console.log(`Runway has the playbook for ${r.week}: Scribe, Scout and Connie use it from their next run. ${r.ideas ?? 0} carousel ideas are in the rotation.`);
  }
  throw new Error('Use: results, show [part], check, apply or send.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main(process.argv.slice(2)).catch((e) => { console.error(e.message); process.exitCode = 1; });
}
