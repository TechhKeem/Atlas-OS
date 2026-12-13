/**
 * Connie's Studio: the server side, as a Google Apps Script web app.
 *
 * Reads Connie and Eddy's working sheet (the "B-Roll Index" spreadsheet) and never changes its tabs.
 * Writes only to three tabs of its own, created on first use:
 *   Portal Decisions  every Approve / Request changes / Reject, with time and note (compliance record)
 *   Portal Ideas      new ideas, marked "Right now" or "Rotation"
 *   Portal Notes      standing preferences added from the portal (removed ones are marked Active = No)
 *
 * Deploy: Extensions > Apps Script in the sheet, paste this file and Index.html, then
 * Deploy > New deployment > Web app, Execute as: Me, Who has access: Only myself.
 */
const SHEET_ID = '1Y11wfNZjpcsWvLU9L5Y5SdPh96V_7r2rXbWJsr97E8c';

const OWN_TABS = {
  'Portal Decisions': ['When', 'Reel', 'Decision', 'Note', 'From'],
  'Portal Ideas': ['When', 'Idea', 'Timing', 'Status'],
  'Portal Notes': ['Added', 'Rule', 'Active'],
};

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle("Connie's Studio")
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function book_() {
  return SpreadsheetApp.openById(SHEET_ID);
}

/** Rows of a tab as objects keyed by its header row; display values, so dates read as shown. */
function rows_(name) {
  const sh = book_().getSheetByName(name);
  if (!sh || sh.getLastRow() < 2) return [];
  const v = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getDisplayValues();
  const head = v[0].map(String);
  return v.slice(1)
    .filter(r => r.some(c => String(c).trim() !== ''))
    .map((r, i) => {
      const o = { _row: i + 2 };
      head.forEach((h, j) => { if (h) o[h] = r[j]; });
      return o;
    });
}

function ownTab_(name) {
  const b = book_();
  let sh = b.getSheetByName(name);
  if (!sh) {
    sh = b.insertSheet(name);
    sh.appendRow(OWN_TABS[name]);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, OWN_TABS[name].length).setFontWeight('bold');
  }
  return sh;
}

function append_(name, values) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    ownTab_(name).appendRow(values);
  } finally {
    lock.releaseLock();
  }
}

/** Everything the portal shows, in one call. */
function getData() {
  const pick = (r, keys) => keys.map(k => r[k] || '');
  return {
    rotation: rows_('Reel Rotation').map(r => pick(r, ['#', 'Reel', 'Format', 'File', 'Status', 'Posted'])),
    published: rows_('Published').map(r => pick(r, ['Video title', 'Final edit (Drive link)', 'Date finished / used', 'Topic',
      'YouTube', 'Instagram', 'Facebook', 'TikTok', 'LinkedIn', 'Missing on', 'B-roll used', 'Notes'])),
    usage: rows_('B-roll Usage').map(r => pick(r, ['Date', 'Reel', 'Project', 'Clips'])),
    voice: rows_('Voiceover Library').map(r => pick(r, ['Rotation #', 'Script / bank title', 'Drive file ID', 'Kind',
      'Raw length', 'Est. cut', 'Topic', 'Suggested opening title', 'Status', 'Times used', 'Last used', 'Used in', 'Notes'])),
    bankLines: rows_('VO Bank Lines').length,
    shots: rows_('Untitled').map(r => pick(r, ['Shot description', 'Category', 'Type', 'Best use', 'Link',
      'Times used (auto)', 'Last used date (auto)'])),
    stills: rows_('Stills (carousel backgrounds)').map(r => pick(r, ['Group', 'Shot', 'Best carousel use', 'Drive link', 'Times used'])),
    decisions: rows_('Portal Decisions').map(r => pick(r, ['When', 'Reel', 'Decision', 'Note'])),
    ideas: rows_('Portal Ideas').map(r => pick(r, ['When', 'Idea', 'Timing', 'Status'])),
    notes: rows_('Portal Notes').filter(r => r.Active !== 'No').map(r => [r._row, r.Rule]),
  };
}

function clean_(s, max) {
  return String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max || 2000);
}

function logDecision(reel, decision, note) {
  if (['Approved', 'Changes requested', 'Rejected'].indexOf(decision) < 0) throw new Error('Unknown decision');
  append_('Portal Decisions', [new Date(), clean_(reel, 300), decision, clean_(note), 'Portal']);
  return true;
}

function addIdea(text, now) {
  const t = clean_(text);
  if (!t) throw new Error('Empty idea');
  append_('Portal Ideas', [new Date(), t, now ? 'Right now' : 'Rotation', 'New']);
  return true;
}

function addNote(text) {
  const t = clean_(text, 500);
  if (!t) throw new Error('Empty note');
  append_('Portal Notes', [new Date(), t, 'Yes']);
  return getData().notes;
}

function removeNote(row) {
  const sh = ownTab_('Portal Notes');
  const r = Number(row);
  if (!(r >= 2 && r <= sh.getLastRow())) throw new Error('No such note');
  sh.getRange(r, 3).setValue('No');
  return getData().notes;
}
