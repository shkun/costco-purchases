// The repo is public: this fails the build if a Sheet or Drive link, an email or a key slips in.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { execSync } from 'node:child_process';
test('no private links, emails or keys in the repo', () => {
  const files = execSync('git ls-files -co --exclude-standard', { encoding: 'utf8' }).trim().split('\n').filter((f) => fs.existsSync(f) && !/woff2$|OFL|lock/.test(f) && f !== 'tests/secrets.test.mjs');
  for (const f of files) { const t = fs.readFileSync(f, 'utf8');
    assert.ok(!/docs\.google\.com\/spreadsheets\/d\/|drive\.google\.com\/(drive\/folders|file\/d)\/(?!FAKE)[\w-]{15,}/.test(t), `${f}: Google link`);
    assert.ok(!/(?<![\w/-])1[\w-]{32,43}(?![\w-])/.test(t), `${f}: looks like a Drive id`);
    assert.ok(!/GOCSPX-|AIza[\w-]{30}|gh[ps]_\w{30}/.test(t), `${f}: key`);
    for (const m of t.match(/[\w.+-]+@[\w-]+\.[\w.]+/g) || []) assert.match(m, /@example\.com/, `${f}: ${m}`); } });
