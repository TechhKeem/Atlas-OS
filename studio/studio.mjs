#!/usr/bin/env node
// Eddy's studio helper. Connie's jobs and Eddy's finished work travel through
// Content360 drafts (Eddy's mailbox), so the only access needed is Content360's.
//
//   node studio/studio.mjs check                       confirm Content360 answers (no changes)
//   node studio/studio.mjs jobs                        take the waiting jobs -> studio/work/jobs.json
//   node studio/studio.mjs upload <file>...            upload files to Content360 media, print {id,url}
//   node studio/studio.mjs done <jobId> --files a.mp4[,b.png] [--title T] [--transcript words.json|txt]
//                                       [--template T] [--notes N] [--duration S] --on-camera yes|no --style "<name>" [--skip-cover-check "<why>"]
//                                       upload the files and hand the finished job back to Connie; a reel whose
//                                       first frame is not the black-and-white title cover is refused.
//                                       --on-camera (required for a video): is Hakeem talking to camera in it? Connie posts only yes
//                                       --style (required for a video): the winning style it was made in; "unchanged" for a revision
//   node studio/studio.mjs fail <jobId> "<why>"        tell Connie a job could not be made
//   node studio/studio.mjs cover-check <file.mp4>...   is frame 0 the black-and-white title cover? (no upload)
//   node studio/studio.mjs slide-check <slide.png>...  Carrol's check: every slide a 1080x1350 PNG, 3 to 10 of them (no upload)
//
// A carousel (all files .png) is checked the same way by done, which refuses slides that fail and tells
// Runway the check passed (Stacy's quality check there looks for it). Give it --design <look> too.
//
// Mailbox format (matches Runway's src/studio-mailbox.js):
//   "EDDY JOB {json}"   left by Connie: { id, kind, spec, tries }. Taking a job deletes it.
//   "EDDY DONE {json}"  left by Eddy, with the reel or slides attached as media.
// Drafts never post.
//
// Auth: in the scheduled cloud session the proxy adds the saved Content360 key;
// locally, set CONTENT360_API_KEY. Run with NODE_USE_ENV_PROXY=1 behind a proxy.

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { basename, extname, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { newest, render, sync } from './weekly.mjs';

const WORKSPACE = process.env.CONTENT360_WORKSPACE || '156129c0-156b-4650-a016-8c1048b88b16';
const C360 = `https://app.content360.io/os/api/${WORKSPACE}`;
// A placeholder when the proxy injects the real value.
const AUTH = `Bearer ${process.env.CONTENT360_API_KEY || process.env.Content360_API_Key || 'injected-by-proxy'}`;
const HERE = dirname(fileURLToPath(import.meta.url));
const MIME = { '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.pdf': 'application/pdf' };
const JOB = 'EDDY JOB';
const DONE = 'EDDY DONE';

async function c360(method, path, { json, form } = {}) {
  const res = await fetch(`${C360}${path}`, {
    method,
    headers: { Authorization: AUTH, Accept: 'application/json', ...(json ? { 'Content-Type': 'application/json' } : {}) },
    body: json ? JSON.stringify(json) : form,
    signal: AbortSignal.timeout(300000),
  });
  const text = await res.text();
  let j = null; try { j = JSON.parse(text); } catch {}
  if (!res.ok) throw new Error(`Content360 ${method} ${path} ${res.status}: ${j?.message || text.slice(0, 200)}`);
  return j;
}

const textOf = (html) => String(html || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/div>\s*<div>/gi, '\n').replace(/<[^>]+>/g, '')
  .replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim();
const toBody = (text) => `<div>${String(text).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</div>`;

async function drafts() {
  const out = [];
  for (let page = 1; page <= 10; page++) {
    const r = await c360('GET', `/posts?status=draft&page=${page}`);
    for (const p of r?.data || []) {
      if (p.status && p.status !== 'draft') continue;
      const v = (p.versions || []).find((x) => x.is_original) || p.versions?.[0];
      out.push({ uuid: p.uuid, text: textOf(v?.content?.[0]?.body) });
    }
    if (!r?.meta || page >= (r.meta.last_page || 1)) break;
  }
  return out;
}

async function mailboxAccount() {
  const all = (await c360('GET', '/accounts'))?.data || [];
  const a = all.find((x) => x.provider === 'linkedin' && x.authorized !== false) || all.find((x) => x.authorized !== false) || all[0];
  if (!a) throw new Error('No Content360 account to file the mailbox draft under.');
  return a.id;
}

async function leaveDone(payload, mediaIds = []) {
  await c360('POST', '/posts', {
    json: { accounts: [await mailboxAccount()], versions: [{ account_id: 0, is_original: true, content: [{ body: toBody(`${DONE} ${JSON.stringify(payload)}`), media: mediaIds }], options: {} }] },
  });
}

async function upload(file) {
  const buf = await readFile(file);
  const mime = MIME[extname(file).toLowerCase()];
  if (!mime) throw new Error(`Unknown file type: ${file}`);
  if (mime.startsWith('video/') && buf.length > 250 * 1024 * 1024) throw new Error(`${file} is over 250 MB; export a smaller final.`);
  const form = new FormData();
  form.append('file', new Blob([buf], { type: mime }), basename(file));
  const m = (await c360('POST', '/media', { form }))?.data;
  return { id: m.id, url: m.url || null };
}

function flags(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) out[argv[i].slice(2)] = argv[++i];
  return out;
}

// The cover check (Hakeem, 2026-12-15). Instagram and Facebook show a reel's first frame as its cover on his grid, so
// frame 0 must be the black-and-white title cover: footage grey, title in its box (tools/title_card.py, or
// tools/bw_open.py when the title is baked into the render). Returns null when frame 0 passes, or why it fails.
export function coverProblem(file, { ffmpeg = 'ffmpeg' } = {}) {
  const W = 108, H = 192;
  const r = spawnSync(ffmpeg, ['-v', 'error', '-i', file, '-vf', `select=eq(n\\,0),scale=${W}:${H}`, '-frames:v', '1',
    '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 24 });
  if (r.error || r.status !== 0 || !r.stdout || r.stdout.length < W * H * 3) {
    return `could not read the first frame (${r.error?.message || String(r.stderr || '').trim() || 'ffmpeg failed'})`;
  }
  let coloured = 0;
  for (let i = 0; i < W * H * 3; i += 3) {
    const R = r.stdout[i] / 255, G = r.stdout[i + 1] / 255, B = r.stdout[i + 2] / 255;
    const mx = Math.max(R, G, B), mn = Math.min(R, G, B), d = mx - mn;
    if (mx < 0.22 || d / mx < 0.25) continue;                 // grey, white, black or the charcoal box: fine
    let h = mx === R ? ((G - B) / d) % 6 : mx === G ? (B - R) / d + 2 : (R - G) / d + 4;
    h = (h * 60 + 360) % 360;
    if (h >= 125 && h <= 175) continue;                        // the sage keyword keeps its colour
    coloured++;
  }
  const share = coloured / (W * H);
  return share > 0.03
    ? `the first frame is in colour (${Math.round(share * 100)}% coloured pixels), so the grid would show no black-and-white title cover`
    : null;
}

// Carrol's slide check (Hakeem's carousel rules: portrait 1080x1350, Runway src/quality.js wants 3 to 10).
// Reads each PNG's own header, so nothing is installed. Returns a list of problems (empty = passes).
export async function slideProblems(files) {
  const out = [];
  if (files.length < 3 || files.length > 10) out.push(`${files.length} slides; a carousel has 3 to 10`);
  for (const f of files) {
    let b;
    try { b = await readFile(f); } catch (e) { out.push(`${basename(f)}: cannot read it (${e.message})`); continue; }
    if (b.length < 24 || b.toString('ascii', 1, 4) !== 'PNG') { out.push(`${basename(f)}: not a PNG`); continue; }
    const w = b.readUInt32BE(16), h = b.readUInt32BE(20);
    if (w !== 1080 || h !== 1350) out.push(`${basename(f)}: ${w}x${h}, must be 1080x1350`);
  }
  return out;
}

async function transcriptText(path) {
  if (!path) return '';
  const raw = await readFile(path, 'utf8');
  try {
    const j = JSON.parse(raw);
    if (typeof j.text === 'string') return j.text;
    const words = j.words || j.segments || [];
    return words.map((w) => w.text ?? w.word ?? '').join(words[0]?.type ? '' : ' ').replace(/\s+/g, ' ').trim();
  } catch { return raw; }
}

const [cmd, ...rest] = process.argv.slice(2);
try {
  if (cmd === 'check') {
    const a = (await c360('GET', '/accounts'))?.data || [];
    const waiting = (await drafts()).filter((d) => d.text.startsWith(JOB)).length;
    console.log(`Content360: ${a.length} accounts; ${waiting} job${waiting === 1 ? '' : 's'} waiting in the mailbox.`);
  } else if (cmd === 'jobs') {
    const jobs = [];
    for (const d of await drafts()) {
      if (!d.text.startsWith(JOB)) continue;
      let j = null; try { j = JSON.parse(d.text.slice(JOB.length).trim()); } catch {}
      if (!j?.id) continue;
      jobs.push(j);
      await c360('DELETE', `/posts/${d.uuid}`);   // taken
    }
    await mkdir(join(HERE, 'work'), { recursive: true });
    await writeFile(join(HERE, 'work', 'jobs.json'), JSON.stringify(jobs, null, 2));
    console.log(jobs.length ? jobs.map((j) => `${j.id}  ${j.kind}  ${JSON.stringify(j.spec).slice(0, 160)}${j.spec?.test ? '  TEST: try something new' : ''}`).join('\n') : 'No jobs waiting.');
    // Sunday's playbook reaches Runway by this run at the latest.
    try { console.log(`\n${await sync()}`); } catch (e) { console.log(`\nThe weekly playbook was not sent to Runway (${e.message}). Carry on; tell Hakeem in the summary.`); }
    // Eddy's job description comes with the jobs, every run (Hakeem, 2026-12-29).
    try { console.log(`\nYOUR JOB, EVERY RUN: load fk-reel and the style skill, then follow this week's edit list.\n\n${render(await newest(), 'edit')}`);
      if (jobs.some((j) => j.kind === 'carousel')) console.log(`\nCARROL'S JOB: load fk-carousel, then follow this week's carousel list.\n\n${render(await newest(), 'carousel')}`); }
    catch (e) { console.log(`\nThis week's edit list could not be read (${e.message}). Follow fk-reel as written.`); }
  } else if (cmd === 'upload') {
    for (const f of rest) console.log(JSON.stringify(await upload(f)));
  } else if (cmd === 'done') {
    const [id, ...more] = rest; const f = flags(more);
    if (!id || !f.files) throw new Error('Usage: done <jobId> --files a.mp4[,b.png] [--title ...]');
    const files = f.files.split(',').map((s) => s.trim()).filter(Boolean);
    let notes = f.notes || '';
    const video = files.some((x) => ['.mp4', '.mov'].includes(extname(x).toLowerCase()));
    if (video && !['yes', 'no'].includes(f['on-camera'])) throw new Error('Not handed back: add --on-camera yes (Hakeem talks to camera in this reel) or --on-camera no. Connie posts only the yes ones on her own.');
    if (video && !String(f.style || '').trim()) throw new Error('Not handed back: add --style "<name>", the style this reel was made in (this week\'s list: node studio/weekly.mjs show edit). For a change to an existing reel, use --style "unchanged".');
    for (const file of files.filter((x) => ['.mp4', '.mov'].includes(extname(x).toLowerCase()))) {
      const why = coverProblem(file);
      if (!why) continue;
      if (f['skip-cover-check']) { notes = `No B&W title cover: ${f['skip-cover-check']}. ${notes}`; continue; }
      throw new Error(`Not handed back: ${basename(file)}: ${why}. Every reel opens on the black-and-white title cover at `
        + 'frame 0: run video-editor/tools/title_card.py (or tools/bw_open.py if the title is baked in) and report again. '
        + 'Only if this reel truly cannot have one, pass --skip-cover-check "<why>" so Hakeem sees the reason.');
    }
    const slides = files.length && files.every((x) => extname(x).toLowerCase() === '.png');
    if (slides) {
      const bad = await slideProblems(files);
      if (bad.length) throw new Error(`Not handed back: ${bad.join('; ')}. Fix the slides (fk-carousel skill) and report again.`);
    }
    const media = [];
    for (const file of files) media.push(await upload(file));
    await leaveDone({
      id, title: f.title || '', transcript: (await transcriptText(f.transcript)).slice(0, 6000), template: f.template || null,
      notes: notes.slice(0, 1000), durationSec: f.duration ? Number(f.duration) : null,
      ...(video ? { onCamera: f['on-camera'] === 'yes', ...(/^unchanged$/i.test(f.style.trim()) ? {} : { style: f.style.trim().slice(0, 80) }) } : {}),
      ...(slides ? { check: 'passed', design: f.design || null } : {}),
    }, media.map((m) => m.id));
    console.log(`Done: ${id} (${media.length} file${media.length === 1 ? '' : 's'}) handed to Connie.`);
  } else if (cmd === 'cover-check') {
    let bad = 0;
    for (const f of rest) { const why = coverProblem(f); if (why) bad++; console.log(`${basename(f)}: ${why || 'ok, frame 0 is black and white'}`); }
    if (bad || !rest.length) process.exitCode = 1;
  } else if (cmd === 'slide-check') {
    const bad = await slideProblems(rest);
    console.log(bad.length ? bad.join('\n') : `ok, ${rest.length} slides, all 1080x1350 PNG`);
    if (bad.length) process.exitCode = 1;
  } else if (cmd === 'fail') {
    const [id, ...why] = rest;
    await leaveDone({ id, ok: false, error: why.join(' ') || 'failed' });
    console.log(`Reported failure: ${id}`);
  } else {
    console.log('Commands: check | jobs | upload <file>... | done <jobId> --files ... | fail <jobId> "<why>" | cover-check <file>... | slide-check <png>...');
    process.exitCode = 1;
  }
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
