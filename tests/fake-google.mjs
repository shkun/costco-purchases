// Runs backend/Code.gs against a pretend Sheet, Drive and Google sign-in.
import fs from 'node:fs'; import vm from 'node:vm'; import crypto from 'node:crypto'; import { tabs } from './sample.mjs';
export const CLIENT = 'test-client', b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
export const token = (over = {}, real = true) => `h.${b64({ aud: CLIENT, iss: 'https://accounts.google.com', exp: Date.now() / 1000 + 3600, email: 'owner@example.com', email_verified: true, ...over })}.${real ? 'signedbygoogle' : 'forged'}`;
export function backend(props = {}) {
  const P = { CLIENT_ID: CLIENT, ALLOWED: 'Owner@example.com, family@example.com', SECRET: 'x'.repeat(72), ...props }, calls = { fetch: 0, drive: [] }, logs = [];
  const bytes = (b) => [...Buffer.from(b)].map((x) => (x > 127 ? x - 256 : x)), buf = (a) => (typeof a === 'string' ? Buffer.from(a) : Buffer.from(a.map((x) => x & 255)));
  const ctx = vm.createContext({
    console: { error: (e) => logs.push(e), log() {} }, Date, JSON, String, Number, Object, Error,
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => P[k] ?? null, setProperty: (k, v) => { P[k] = v; } }) },
    Utilities: { base64EncodeWebSafe: (x) => { const s = buf(x).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'); return s; }, base64Encode: (x) => buf(x).toString('base64'), base64DecodeWebSafe: (s) => { if (s.length % 4) throw new Error('padding'); return bytes(Buffer.from(s, 'base64url')); }, computeHmacSha256Signature: (s, k) => bytes(crypto.createHmac('sha256', k).update(s).digest()), newBlob: (b) => ({ getDataAsString: () => buf(b).toString() }), getUuid: () => crypto.randomUUID() },
    UrlFetchApp: { fetch: (u) => { calls.fetch++; const t = decodeURIComponent(u.split('id_token=')[1]), ok = t.endsWith('.signedbygoogle'); return { getResponseCode: () => (ok ? 200 : 400), getContentText: () => { const c = JSON.parse(Buffer.from(t.split('.')[1], 'base64url')); return JSON.stringify({ ...c, exp: String(Math.floor(c.exp)), email_verified: String(c.email_verified) }); } }; } },
    SpreadsheetApp: { getActiveSpreadsheet: () => ({ getName: () => 'x', getRange: (r) => ({ getDisplayValues: () => { const rows = tabs[r.split('!')[0]], w = Math.max(...rows.map((x) => x.length)); return [...rows, [], []].map((x) => Array.from({ length: w }, (_, i) => x[i] ?? '')); } }) }) },
    DriveApp: { getRootFolder: () => ({ getId: () => 'r' }), getFileById: (id) => { calls.drive.push(id); return { getBlob: () => ({ getBytes: () => bytes(PDF) }) }; } },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (t) => ({ setMimeType: () => ({ text: t }) }) },
  });
  vm.runInContext(fs.readFileSync(new URL('../backend/Code.gs', import.meta.url), 'utf8'), ctx);
  return { P, calls, logs, ctx, raw: (text) => ctx.doPost({ postData: { contents: text } }).text, post(b) { return JSON.parse(this.raw(JSON.stringify(b))); } };
}
const JPG = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAAA//EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AN//Z', 'base64');
const PDF = Buffer.concat([Buffer.from('%PDF-1.4 stream\n'), JPG, Buffer.from('\nendstream %%EOF')]);
