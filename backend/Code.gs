/**
 * The only door to the purchases Sheet. Lives inside that Sheet (Extensions > Apps Script).
 * Nobody gets data without a Google sign-in that is on the ALLOWED list.
 *
 * Script properties (Project Settings), never in this file or in GitHub:
 *   CLIENT_ID  the Google sign-in client ID
 *   ALLOWED    emails that may look, separated by commas
 *   HIDE_TIPS  optional: products to leave out of recommendations, separated by |
 *   SECRET     made by setup(); signs the sessions
 */
var TABS = {
  items: 'Items!A:P', receipts: 'Receipts!A:L', watch: 'Price watch!A1:H200',
  checks: 'Price checks!A:I', rewards: 'Rewards!A1:F500', rates: 'Card rates!A:D'
};
var FILE = 11; // column L on Receipts: the link to the original receipt in Drive
var DAYS = 30; // how long a device stays signed in

/** Run once from the editor. It also makes Google ask for the permissions. */
function setup() {
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('SECRET')) p.setProperty('SECRET', Utilities.getUuid() + Utilities.getUuid());
  SpreadsheetApp.getActiveSpreadsheet().getName();
  DriveApp.getRootFolder().getId();
  UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=x', { muteHttpExceptions: true });
  if (!p.getProperty('CLIENT_ID') || !p.getProperty('ALLOWED')) throw new Error('Add CLIENT_ID and ALLOWED in Project Settings > Script properties, then run setup again.');
  console.log('Ready');
}

function doGet() { return reply({ ok: true, app: 'costco-purchases' }); }

function doPost(e) {
  try {
    var text = (e && e.postData && e.postData.contents) || '';
    if (text.length > 8000) return reply({ ok: false, error: 'bad' });
    var body = JSON.parse(text);
    if (body.action === 'signin') return reply(signIn(String(body.idToken || '')));
    var who = checkSession(String(body.session || ''));
    if (!who) return reply({ ok: false, error: 'signin' });
    if (body.action === 'data') return reply({ ok: true, tabs: readTabs(), hide: list(prop('HIDE_TIPS'), '|') });
    if (body.action === 'receipt') return reply(receipt(String(body.id || '')));
    return reply({ ok: false, error: 'bad' });
  } catch (err) {
    console.error(err); // details stay in the script's own log
    return reply({ ok: false, error: 'server' });
  }
}

/** Google's signed proof of who this is, swapped for a session that lasts DAYS. */
function signIn(idToken) {
  var seen = decode(idToken.split('.')[1]);
  if (!seen || seen.aud !== prop('CLIENT_ID') || !(Number(seen.exp) * 1000 > Date.now())) return { ok: false, error: 'signin' };
  var res = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken), { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) return { ok: false, error: 'signin' };
  var t = JSON.parse(res.getContentText());
  var good = t.aud === prop('CLIENT_ID') && (t.iss === 'accounts.google.com' || t.iss === 'https://accounts.google.com') &&
    Number(t.exp) * 1000 > Date.now() && String(t.email_verified) === 'true';
  if (!good) return { ok: false, error: 'signin' };
  if (!allowed(t.email)) return { ok: false, error: 'denied' };
  var claim = encode({ email: t.email.toLowerCase(), exp: Date.now() + DAYS * 864e5 });
  return { ok: true, session: claim + '.' + sign(claim) };
}

/** The list is checked on every call, so removing someone locks them out at once. */
function checkSession(session) {
  var p = session.split('.');
  if (p.length !== 2 || !same(p[1], sign(p[0]))) return null;
  var c = decode(p[0]);
  return c && c.exp > Date.now() && allowed(c.email) ? c.email : null;
}

function allowed(email) {
  return list(prop('ALLOWED'), ',').map(function (x) { return x.toLowerCase(); }).indexOf(String(email || '').toLowerCase()) >= 0;
}

function readTabs() {
  var out = {}, book = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(TABS).forEach(function (k) {
    var rows = book.getRange(TABS[k]).getDisplayValues();
    while (rows.length && rows[rows.length - 1].join('') === '') rows.pop();
    if (k === 'receipts') rows = rows.map(function (r, i) { if (i) r[FILE] = r[FILE] ? 'yes' : ''; return r; }); // the Drive link stays here
    out[k] = rows;
  });
  return out;
}

/** The original receipt, found only through its row in the Sheet. */
function receipt(id) {
  var rows = SpreadsheetApp.getActiveSpreadsheet().getRange(TABS.receipts).getDisplayValues();
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0] !== id || !id) continue;
    var m = String(rows[i][FILE]).match(/\/d\/([\w-]+)/);
    if (!m) break;
    return { ok: true, data: Utilities.base64Encode(DriveApp.getFileById(m[1]).getBlob().getBytes()) };
  }
  return { ok: false, error: 'missing' };
}

function prop(k) { return PropertiesService.getScriptProperties().getProperty(k) || ''; }
function list(s, by) { return s.split(by).map(function (x) { return x.trim(); }).filter(String); }
function sign(s) {
  var secret = prop('SECRET');
  if (secret.length < 32) throw new Error('Run setup() first');
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(s, secret)).replace(/=+$/, '');
}
function encode(o) { return Utilities.base64EncodeWebSafe(JSON.stringify(o)).replace(/=+$/, ''); }
function decode(s) {
  try { return JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(s + '==='.slice((s.length + 3) % 4))).getDataAsString()); } catch (err) { return null; }
}
function same(a, b) {
  var d = a.length ^ b.length;
  for (var i = 0; i < b.length; i++) d |= a.charCodeAt(i % (a.length || 1)) ^ b.charCodeAt(i);
  return d === 0;
}
function reply(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
