'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { check } = require('../check.cjs');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const run = (...args) => spawnSync(process.execPath, [path.join(root, 'check.cjs'), ...args], { cwd: root, encoding: 'utf8' });

const GOOD = `# ProdMoh Spec: Test

- **Approval:** Approved by the owner, 2026-12-01

## Problem and goals

Something is slow.

## Customer evidence

- A ticket

## Out of scope

- Mobile

## Requirements

- **FR-001:** First

## Acceptance criteria

- **FR-001:** Given a, when b, then c

## Success metrics

- Time saved

## Open questions

- None
`;
const problems = md => check(md).problems.map(p => p.message).join('\n');
const warnings = md => check(md).warnings.map(p => p.message).join('\n');

test('a complete spec has no findings, with either kind of line ending', () => {
  assert.deepEqual(check(GOOD), { problems: [], warnings: [] });
  assert.deepEqual(check('\uFEFF' + GOOD.replace(/\n/g, '\r\n')), { problems: [], warnings: [] });
});

test('each required section must have real content', () => {
  for (const [name, expected] of [['Problem and goals', /Problem and goals is missing/], ['Out of scope', /Out of scope is missing/], ['Requirements', /no requirements or user stories/], ['Acceptance criteria', /no acceptance criteria/]]) {
    const parts = GOOD.split(`## ${name}\n`);
    const rest = parts[1].slice(parts[1].indexOf('\n## ') + 1);
    assert.match(problems(parts[0] + rest), expected);
    assert.match(problems(`${parts[0]}## ${name}\n\n- TBD\n\n${rest}`), expected);
    assert.match(problems(`${parts[0]}## ${name}\n\n<!-- later -->\n\n${rest}`), expected);
  }
});

test('requirement numbers must exist, be unique and be real', () => {
  assert.match(problems(GOOD.replace('First\n', 'First\n- No number\n')), /no number: "No number"/);
  assert.match(problems(GOOD.replace('First\n', 'First\n- FR-1: Again\n')), /FR-001 is used twice/);
  assert.match(problems(GOOD.replace('then c', 'then FR-009 holds')), /FR-009 is mentioned/);
  assert.equal(problems(GOOD.replace('First\n', 'First\n  - A detail\n- **FR-001a:** Part\n- **FR-1.2:** Part\n')), '');
});

test('requirements can be a table', () => {
  const table = '| Requirement | Priority |\n|---|---|\n| FR-001: First | Must |\n';
  assert.equal(problems(GOOD.replace('- **FR-001:** First\n', table)), '');
  assert.match(problems(GOOD.replace('- **FR-001:** First\n', `${table}| Second | Must |\n`)), /no number: "Second/);
});

test('warns about requirements nobody checks', () => {
  assert.match(warnings(GOOD.replace('First\n', 'First\n- **FR-002:** Second\n')), /FR-002 has no acceptance criterion/);
  assert.match(warnings(GOOD.replace('- **FR-001:** Given', '- Given')), /do not say which requirement/);
});

test('reads every approval message ProdMoh writes', () => {
  const withApproval = label => warnings(GOOD.replace('Approved by the owner, 2026-12-01', label));
  for (const ok of ['Approval applies to the current scope.', 'Approval applies: 2 non-scope changes since.', 'Approval still applies: 1 wording or non-scope change since.']) assert.equal(withApproval(ok), '');
  for (const bad of ['Not approved in ProdMoh yet. Confirm the scope before building.', 'Scope changed after approval (revision 3). This approval no longer applies; review and approve again or block.', 'The PRD changed after approval outside the revision history, so this approval no longer applies. Review and approve again or block.', 'Approved 2025-01-01, before change tracking. Changes made before tracking started are not known.']) assert.match(withApproval(bad), /No current approval/);
  assert.match(warnings(GOOD.replace(/- \*\*Approval.*\n/, '')), /no Approval line/);
});

test('undecided text and open questions are reported', () => {
  const tbd = GOOD.replace('- Time saved', '- Target is TBD');
  assert.match(warnings(tbd), /not listed in Open questions/);
  assert.equal(warnings(tbd.replace('- None', '- Undecided in the PRD: Target is TBD')), '1 open question. Answer the ones that affect the work before building.');
  assert.match(warnings(GOOD.replace('- None', 'Who decides?')), /Open questions has text/);
});

test('ignores code blocks and comments, and keeps line numbers correct', () => {
  const code = GOOD.replace('First\n', 'First\n\n```md\n## Requirements\n- {{x}} TBD\n```\n');
  assert.deepEqual(check(code), { problems: [], warnings: [] });
  const commented = GOOD.replace('- Mobile', '<!--\nnote {{x}}\n-->\n- {{later}}');
  assert.equal(check(commented).problems[0].line, commented.split('\n').indexOf('- {{later}}') + 1);
});

test('examples and template behave as documented', () => {
  for (const name of ['team-invitations', 'csv-export']) assert.deepEqual(check(read(`examples/${name}/prodmoh-spec.md`)).problems, [], name);
  assert.ok(check(read('examples/not-ready/prodmoh-spec.md')).problems.length);
  assert.ok(check(read('template/prodmoh-spec.md')).problems.every(p => /Template text/.test(p.message)));
});

test('accepts files exported from ProdMoh, and still reports their gaps', () => {
  assert.equal(problems(read('test/fixtures/prodmoh-sample.md')), '');
  assert.equal(problems(read('test/fixtures/prodmoh-export.md')), 'Out of scope is missing or empty. Say what not to build.');
  assert.doesNotMatch(warnings(read('test/fixtures/prodmoh-export.md')), /not listed in Open questions/);
});

test('command line exit codes', () => {
  assert.equal(run('examples/csv-export').status, 0);
  assert.equal(run('examples/not-ready').status, 1);
  assert.equal(run('examples/team-invitations').status, 0);
  assert.equal(run('--strict', 'examples/team-invitations').status, 1);
  assert.equal(run('does-not-exist').status, 2);
  assert.equal(run('--wat').status, 2);
  const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'spec-'));
  try { assert.equal(run(empty).status, 2); } finally { fs.rmdirSync(empty); }
});

test('agent instructions stay the same in every package', () => {
  const main = read('agents/AGENTS.md');
  assert.equal(read('agents/copilot-instructions.md'), main);
  assert.equal(read('agents/cursor/prodmoh-spec.mdc').replace(/^---[\s\S]*?\n---\n\n/, ''), main);
});

test('the Claude Code plugin is complete, and its copies match the originals', () => {
  const plugin = 'plugins/prodmoh';
  const market = JSON.parse(read('.claude-plugin/marketplace.json')), manifest = JSON.parse(read(`${plugin}/.claude-plugin/plugin.json`));
  assert.equal(market.plugins[0].source, `./${plugin}`);
  assert.equal(market.plugins[0].name, manifest.name);
  // An installed plugin has only its own folder, so it carries copies.
  for (const [copy, original] of [['scripts/check.cjs', 'check.cjs'], ['reference/FORMAT.md', 'FORMAT.md'], ['reference/template.md', 'template/prodmoh-spec.md'], ['LICENSE', 'LICENSE']]) assert.equal(read(`${plugin}/${copy}`), read(original), copy);
  for (const name of ['spec', 'check', 'build']) {
    const skill = read(`${plugin}/skills/${name}/SKILL.md`);
    assert.match(skill, new RegExp(`^---\\nname: ${name}\\ndescription: .+\\n`));
    assert.match(skill, /\$ARGUMENTS/);
    assert.ok(read('README.md').includes(`/prodmoh:${name}`), name);
    for (const [, file] of skill.matchAll(/\$\{CLAUDE_PLUGIN_ROOT\}\/([\w./-]+)/g)) assert.ok(fs.existsSync(path.join(root, plugin, file)), file);
  }
});

test('links between files work', () => {
  const files = ['README.md', 'FORMAT.md', 'CONTRIBUTING.md', 'examples/README.md', 'agents/README.md', 'worked-example/README.md'];
  for (const file of files) for (const [, link] of read(file).matchAll(/\]\((?!https?:)([^)#]+)\)/g)) assert.ok(fs.existsSync(path.join(root, path.dirname(file), link)), `${file}: ${link}`);
});

test('the worked example runs, and its patch matches the finished code', () => {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'worked-'));
  try {
    fs.cpSync(path.join(root, 'worked-example/app'), dir, { recursive: true });
    const tests = () => spawnSync(process.execPath, ['--test', ...fs.readdirSync(path.join(dir, 'test')).map(f => `test/${f}`)], { cwd: dir, env, encoding: 'utf8' });
    const finished = tests();
    assert.equal(finished.status, 0, finished.stdout);
    const undo = spawnSync('git', ['apply', '-R', path.join(root, 'worked-example/agent-changes.patch')], { cwd: dir, encoding: 'utf8' });
    assert.equal(undo.status, 0, undo.stderr);
    assert.ok(!fs.existsSync(path.join(dir, 'src/csv.js')));
    assert.equal(tests().status, 0);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
