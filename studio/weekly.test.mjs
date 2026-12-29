// node --test studio/weekly.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { problems, render, report, swap, unearned, isRule, sync, SKILLS } from './weekly.mjs';

const root = new URL('..', import.meta.url);
const read = (f) => readFile(new URL(f, root), 'utf8');
const book = JSON.parse(await read('studio/weekly-playbook.json'));
const copy = () => structuredClone(book);

test('the current playbook is complete, and each skill carries exactly its part', async () => {
  assert.deepEqual(problems(book), []);
  for (const [part, file] of Object.entries(SKILLS)) assert.ok((await read(file)).includes(render(book, part)), `${file} is out of date: run apply`);
});

test('an incomplete or non-compliant playbook is refused', () => {
  const missing = copy(); delete missing.script.bridges; missing.improvements = [];
  assert.equal(problems(missing).length, 2);
  const claim = copy(); claim.script.do.push({ line: 'Say the money can\'t be lost.', videos: ['a'] });
  assert.match(problems(claim).join(), /can't be lost/);
  const word = copy(); word.edit.do.push({ line: 'Show the annuity card.', videos: ['a'] });
  assert.match(problems(word).join(), /annuity/);
  const comment = copy(); comment.summary += ' <!-- WEEKLY:END -->';
  assert.match(problems(comment).join(), /HTML comment/);
  assert.deepEqual(problems(null), ['not a playbook']);
});

test('apply replaces only the weekly part, again and again', () => {
  const file = 'his rules\n<!-- WEEKLY:START -->\nold\n<!-- WEEKLY:END -->\nmore rules\n';
  const once = swap(file, 'new $& $1');
  assert.equal(once, 'his rules\n<!-- WEEKLY:START -->\nnew $& $1\n<!-- WEEKLY:END -->\nmore rules\n');
  assert.equal(swap(once, 'new $& $1'), once);
  assert.throws(() => swap('no markers', 'x'), /markers/);
});

test('the report says which platforms were not read', () => {
  assert.match(report(book), /TikTok: NOT SEEN/);
});

test('safeguard: fewer than 3 different videos is an early sign, for the test reels only', () => {
  assert.equal(isRule({ videos: ['A', 'a ', 'B'] }), false, 'the same video twice counts once');
  const text = render(book, 'edit');
  const [rules, early] = text.split('**Early signs');
  assert.ok(early.includes('Try: Everyday settings are fine'));
  assert.ok(!rules.includes('Everyday settings are fine'));
  assert.ok(rules.indexOf('Reaction, then his take') > rules.indexOf('Promising styles'));
  const bare = copy(); delete bare.edit.styles[0].videos;
  assert.match(problems(bare).join(), /videos/);
});

test('safeguard: a rule changes or goes only with 3 videos behind it; early signs may come and go', () => {
  assert.deepEqual(unearned(book, copy()), []);
  assert.deepEqual(unearned(null, copy()), []);
  const next = copy(); next.scorecard[0].judge = 'Something else.'; next.scorecard[0].videos = ['one lucky reel'];
  assert.match(unearned(book, next).join(), /scorecard: Hook/);
  next.scorecard[0].videos = ['a', 'b', 'c'];
  assert.deepEqual(unearned(book, next), []);
  const gone = copy(); const [rule] = gone.edit.do.splice(0, 1);
  assert.equal(unearned(book, gone).length, 1);
  gone.retired = [{ rule: `edit do: ${rule.line}`, why: 'x', videos: ['a', 'b', 'c'] }];
  assert.deepEqual(unearned(book, gone), []);
  const early = copy(); early.script.stop = [];
  assert.deepEqual(unearned(book, early), []);
});

test('carousels: 5 ideas from 5 different pieces, the best 2 studied on all 8 points, same safeguards', () => {
  assert.equal(book.carousel.ideas.length, 5);
  const four = copy(); four.carousel.ideas.pop();
  assert.match(problems(four).join(), /exactly 5/);
  const same = copy(); same.carousel.ideas[1].from = same.carousel.ideas[0].from;
  assert.match(problems(same).join(), /different piece/);
  const thin = copy(); delete thin.carousel.studied[0].sentiment;
  assert.match(problems(thin).join(), /sentiment/);
  const text = render(book, 'carousel');
  assert.match(text, /Call to action: One ask/);
  assert.match(text, /None proven yet[\s\S]*Promising looks/);
  assert.match(text, /Early signs \(fewer than 3 carousels: only for the test carousels, 1 in 5\)/);
  // Two weeks later a third carousel agrees: the line is a rule, and then it can't just vanish.
  const later = copy(); later.carousel.do[0].videos.push('A third carousel');
  assert.match(render(later, 'carousel'), /Do \(rules: 3 or more carousels show it\)\*\*\n- Six slides/);
  assert.match(unearned(later, copy()).join() || 'kept', /kept/);
  const gone = copy(); gone.carousel.do.shift();
  assert.match(unearned(later, gone).join(), /carousel do: Six slides/);
});

test('Eddy\'s morning run hands Runway a playbook it does not have, once', async () => {
  const calls = []; let has = null;
  const call = async (name, args) => { calls.push(name); if (name === 'save_playbook') { has = args.week; assert.equal(args.ideas.length, 5); return { week: args.week }; } return { playbook: has && { week: has } }; };
  assert.match(await sync({ call, book }), /now has/);
  assert.match(await sync({ call, book }), /already has/);
  assert.deepEqual(calls, ['content_results', 'save_playbook', 'content_results']);
});
