#!/usr/bin/env node
// Eddy's studio helper: talks to Connie's job list on Runway and to Content360.
//
//   node studio/studio.mjs jobs                       claim the open jobs -> studio/work/jobs.json
//   node studio/studio.mjs upload <file>...           upload files to Content360 media, print {id,url}
//   node studio/studio.mjs done <jobId> --files a.mp4[,b.png] [--title T] [--transcript words.json|txt]
//                                       [--template T] [--notes N] [--duration S]
//                                       upload the files and report the job finished
//   node studio/studio.mjs fail <jobId> "<why>"       report a job that could not be made
//   node studio/studio.mjs check                       confirm both services answer (no changes)
//
// Auth: in the scheduled cloud session the proxy adds the saved credentials for
// runway.financekeem.com (STUDIO_TOKEN) and app.content360.io (the API key);
// locally, set STUDIO_TOKEN and CONTENT360_API_KEY. No key is ever written to a file.

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { basename, extname, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RUNWAY = (process.env.RUNWAY_URL || 'https://runway.financekeem.com').replace(/\/$/, '');
const WORKSPACE = process.env.CONTENT360_WORKSPACE || '156129c0-156b-4650-a016-8c1048b88b16';
const C360 = `https://app.content360.io/os/api/${WORKSPACE}`;
// A placeholder when the proxy injects the real value.
const runwayAuth = `Bearer ${process.env.STUDIO_TOKEN || 'injected-by-proxy'}`;
const c360Auth = `Bearer ${process.env.CONTENT360_API_KEY || process.env.Content360_API_Key || 'injected-by-proxy'}`;
const HERE = dirname(fileURLToPath(import.meta.url));
const MIME = { '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.pdf': 'application/pdf' };

async function call(url, opts, what) {
  const res = await fetch(url, { ...opts, signal: AbortSignal.timeout(300000) });
  const text = await res.text();
  let j = null; try { j = JSON.parse(text); } catch {}
  if (!res.ok) throw new Error(`${what} ${res.status}: ${j?.error || j?.message || text.slice(0, 200)}`);
  return j;
}

const runway = (method, path, body) => call(`${RUNWAY}${path}`, {
  method, headers: { Authorization: runwayAuth, Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
  body: body ? JSON.stringify(body) : undefined,
}, `Runway ${path}`);

async function upload(file) {
  const buf = await readFile(file);
  const mime = MIME[extname(file).toLowerCase()];
  if (!mime) throw new Error(`Unknown file type: ${file}`);
  if (mime.startsWith('video/') && buf.length > 250 * 1024 * 1024) throw new Error(`${file} is over 250 MB; export a smaller final.`);
  const form = new FormData();
  form.append('file', new Blob([buf], { type: mime }), basename(file));
  const r = await call(`${C360}/media`, { method: 'POST', headers: { Authorization: c360Auth, Accept: 'application/json' }, body: form }, `Content360 upload ${basename(file)}`);
  const m = r?.data || r;
  return { id: m.id, url: m.url || m.thumb_url || null, kind: mime.split('/')[0] };
}

function flags(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) out[argv[i].slice(2)] = argv[++i];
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
  if (cmd === 'jobs') {
    const { jobs = [] } = await runway('GET', '/api/studio/jobs');
    await mkdir(join(HERE, 'work'), { recursive: true });
    await writeFile(join(HERE, 'work', 'jobs.json'), JSON.stringify(jobs, null, 2));
    console.log(jobs.length ? jobs.map((j) => `${j.id}  ${j.kind}  ${JSON.stringify(j.spec).slice(0, 160)}`).join('\n') : 'No open jobs.');
  } else if (cmd === 'upload') {
    for (const f of rest) console.log(JSON.stringify(await upload(f)));
  } else if (cmd === 'done') {
    const [id, ...more] = rest; const f = flags(more);
    if (!id || !f.files) throw new Error('Usage: done <jobId> --files a.mp4[,b.png] [--title ...]');
    const media = [];
    for (const file of f.files.split(',').map((s) => s.trim()).filter(Boolean)) media.push(await upload(file));
    const r = await runway('POST', '/api/studio/result', {
      id, media, title: f.title || '', transcript: await transcriptText(f.transcript), template: f.template || null,
      notes: f.notes || '', durationSec: f.duration ? Number(f.duration) : null,
    });
    console.log(`Done: ${id} (${media.length} file${media.length === 1 ? '' : 's'}) -> ${r?.job?.status || 'ok'}`);
  } else if (cmd === 'fail') {
    const [id, ...why] = rest;
    await runway('POST', '/api/studio/result', { id, ok: false, error: why.join(' ') || 'failed' });
    console.log(`Reported failure: ${id}`);
  } else if (cmd === 'check') {
    const a = await call(`${C360}/accounts`, { headers: { Authorization: c360Auth, Accept: 'application/json' } }, 'Content360 accounts');
    console.log(`Content360: ${(a?.data || []).length} accounts`);
    const r = await fetch(`${RUNWAY}/api/health`);
    console.log(`Runway: reachable (${r.status}; the password itself is checked by the jobs call)`);
  } else {
    console.log('Commands: jobs | upload <file>... | done <jobId> --files ... | fail <jobId> "<why>" | check');
    process.exitCode = 1;
  }
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
