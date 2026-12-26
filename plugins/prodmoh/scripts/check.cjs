#!/usr/bin/env node
// Checks that a ProdMoh Spec has the parts a builder needs. It checks structure, not whether the content is right.
// Usage: node check.cjs [--strict] [file or folder ...]      Default folder: prodmoh-specs
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const FILE_NAME = 'prodmoh-spec.md';
const ID = /^[*_`\s]*(FR|NFR|REQ|US|AC|R)[-_ ]?(\d+(?:\.\d+)*[a-z]?)\b/i;
const REF = /\b(FR|NFR|REQ)[-_ ]?(\d+(?:\.\d+)*[a-z]?)\b/gi;
const UNDECIDED = /\bTBD\b|\bTBC\b|\bto be (?:decided|determined|confirmed)\b|\[NEEDS CLARIFICATION/i;
const NOTHING = /^(?:none|n\/a|not applicable|tbd|tbc|to be (?:decided|determined|confirmed))\.?$/i;
const APPROVED = /^(?:approved\b|approval (?:still )?applies\b)/i;

const idOf = m => `${m[1].toUpperCase()}-${m[2].toLowerCase().replace(/^\d+/, d => d.replace(/^0+(?=\d)/, '').padStart(3, '0'))}`;
const plain = text => text.replace(/^\s*(?:[-*+•]|\d+[.)])\s+/, '').replace(/[*_`]/g, '').replace(/\s+/g, ' ').trim();
const short = text => { const t = plain(text).replace(/[\x00-\x1f\x7f-\x9f]/g, ''); return t.length > 90 ? `${t.slice(0, 87)}...` : t; };

function readSections(markdown) {
  // Blank out comments but keep line breaks, so reported line numbers stay correct.
  const text = String(markdown).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/<!--[\s\S]*?-->/g, c => c.replace(/[^\n]/g, ''));
  const spec = { title: null, facts: [], sections: new Map(), lines: [] };
  let current = null, fence = null;
  text.split('\n').forEach((raw, i) => {
    const mark = raw.match(/^\s*(`{3,}|~{3,})/);
    const code = Boolean(fence || mark);
    if (mark && !fence) fence = mark[1];
    else if (mark && mark[1][0] === fence[0] && mark[1].length >= fence.length) fence = null;
    const line = { n: i + 1, text: raw, code };
    if (!code) {
      const h1 = raw.match(/^#\s+(.+?)\s*$/);
      if (h1 && !spec.title && !current) { spec.title = { ...line, text: h1[1] }; return; }
      const h2 = raw.match(/^##\s+(.+?)\s*#*\s*$/);
      if (h2) {
        const key = h2[1].toLowerCase();
        if (!spec.sections.has(key)) spec.sections.set(key, []);
        current = spec.sections.get(key);
        return;
      }
    }
    spec.lines.push(line);
    (current || spec.facts).push(line);
  });
  return spec;
}

const hasContent = lines => lines.some(l => l.text.trim() && !/^\s*(?:#{3,}\s|-{3,}\s*$)/.test(l.text) && !NOTHING.test(plain(l.text)));

// Top-level list items and table rows. Indented details belong to the item above them.
function itemsOf(lines) {
  const items = [];
  let indent = null, table = 0;
  for (const line of lines) {
    if (line.code) continue;
    if (/^\s*#{3,}\s/.test(line.text)) { indent = null; table = 0; continue; }
    if (/^\s*\|/.test(line.text)) {
      table += 1;
      if (table > 2 && !/^\s*\|[\s|:-]+\|?\s*$/.test(line.text)) items.push({ ...line, text: line.text.replace(/^\s*\|\s*/, '') });
      continue;
    }
    table = 0;
    const item = line.text.match(/^(\s*)(?:[-*+•]|\d+[.)])\s+(.*\S)\s*$/);
    if (!item) continue;
    if (indent === null || item[1].length < indent) indent = item[1].length;
    if (item[1].length === indent) items.push({ ...line, text: item[2] });
  }
  return items;
}

function check(markdown) {
  const problems = [], warnings = [];
  const problem = (message, line) => problems.push({ message, line });
  const warn = (message, line) => warnings.push({ message, line });
  const spec = readSections(markdown);
  const get = name => spec.sections.get(name.toLowerCase()) || [];
  const filled = name => hasContent(get(name));

  if (!spec.title || !/^ProdMoh Spec:\s*\S/i.test(spec.title.text)) problem('Start the file with "# ProdMoh Spec: <feature name>".', spec.title ? spec.title.n : 1);
  if (!filled('Problem and goals')) problem('Problem and goals is missing or empty.');
  if (!filled('Out of scope')) problem('Out of scope is missing or empty. Say what not to build.');
  if (!filled('Requirements') && !filled('User stories')) problem('There are no requirements or user stories.');

  // Requirement numbers
  const defined = new Map();
  for (const item of [...itemsOf(get('Requirements')), ...itemsOf(get('Quality requirements'))]) {
    const m = item.text.match(ID);
    if (!m) { if (!NOTHING.test(plain(item.text))) problem(`This requirement has no number: "${short(item.text)}"`, item.n); continue; }
    const id = idOf(m);
    if (defined.has(id)) problem(`${id} is used twice. It first appears on line ${defined.get(id)}.`, item.n);
    else defined.set(id, item.n);
  }
  if (filled('Requirements') && !itemsOf(get('Requirements')).length) problem('Requirements has text but no numbered items, such as "- **FR-001:** ...".');
  if (!filled('Requirements') && filled('User stories')) warn('There are user stories but no numbered requirements to refer to.');

  // Acceptance criteria
  const givenWhen = l => !l.code && /^\s*(?:(?:[-*+•]|\d+[.)])\s*)?\**(?:given|when)\b/i.test(l.text);
  const criteria = filled('Acceptance criteria') ? get('Acceptance criteria') : [];
  if (!criteria.length && !get('User stories').some(givenWhen) && !get('Requirements').some(givenWhen)) {
    problem('There are no acceptance criteria. Say how to tell that each requirement is done.');
  }
  const covered = new Set();
  for (const line of [...criteria, ...get('Build this now')]) {
    if (line.code) continue;
    for (const m of line.text.matchAll(REF)) {
      const id = idOf(m);
      if (!defined.has(id)) problem(`${id} is mentioned but there is no such requirement.`, line.n);
      else if (criteria.includes(line)) covered.add(id);
    }
  }
  const functional = [...defined.keys()].filter(id => !id.startsWith('NFR-'));
  if (criteria.length && functional.length) {
    if (!covered.size) warn('Acceptance criteria do not say which requirement they check. Start each one with a number, such as "**FR-001:**".');
    else for (const id of functional) if (!covered.has(id)) warn(`${id} has no acceptance criterion that names it.`, defined.get(id));
  }

  // Things a person should look at
  const approval = spec.facts.map(l => ({ n: l.n, m: l.text.match(/^\s*[-*+]?\s*\**Approval:?\**:?\s*(.*)$/i) })).find(x => x.m);
  if (!approval) warn('There is no Approval line, so nobody can tell whether the scope is agreed.');
  else if (!APPROVED.test(approval.m[1]) || /\bnot\b/i.test(approval.m[1])) warn(`No current approval: "${short(approval.m[1])}"`, approval.n);

  const questions = itemsOf(get('Open questions')).filter(i => !NOTHING.test(plain(i.text)));
  const questionText = get('Open questions').map(l => plain(l.text)).join('\n');
  if (questions.length) warn(`${questions.length} open question${questions.length === 1 ? '' : 's'}. Answer the ones that affect the work before building.`, questions[0].n);
  else if (filled('Open questions')) warn('Open questions has text. Answer anything that affects the work before building.');
  if (!filled('Customer evidence')) warn('There is no customer evidence.');
  if (!filled('Success metrics')) warn('There are no success metrics.');

  for (const line of [...(spec.title ? [spec.title] : []), ...spec.lines]) {
    if (line.code) continue;
    if (/\{\{.*?\}\}/.test(line.text)) problem(`Template text has not been replaced: "${short(line.text)}"`, line.n);
    else if (UNDECIDED.test(line.text) && !questionText.includes(plain(line.text).replace(ID, '').replace(/^[:\s]+/, ''))) warn(`Undecided, but not listed in Open questions: "${short(line.text)}"`, line.n);
  }
  const byLine = (a, b) => (a.line || 0) - (b.line || 0);
  return { problems: problems.sort(byLine), warnings: warnings.sort(byLine) };
}

function findSpecs(target) {
  if (!fs.statSync(target).isDirectory()) return [target];
  return fs.readdirSync(target, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name)).flatMap(entry => {
    const full = path.join(target, entry.name);
    if (entry.isDirectory()) return ['node_modules', '.git'].includes(entry.name) ? [] : findSpecs(full);
    return entry.isFile() && entry.name === FILE_NAME ? [full] : [];
  });
}

function main(args) {
  if (args.includes('--help') || args.includes('-h')) { console.log('Usage: node check.cjs [--strict] [file or folder ...]\nDefault folder: prodmoh-specs'); return 0; }
  const unknown = args.find(a => a.startsWith('-') && a !== '--strict');
  if (unknown) { console.error(`Unknown option: ${unknown}`); return 2; }
  const strict = args.includes('--strict');
  const targets = args.filter(a => !a.startsWith('-'));
  let failed = false;
  for (const target of targets.length ? targets : ['prodmoh-specs']) {
    let files;
    try { files = findSpecs(target); } catch (e) { console.error(`Cannot read ${target}: ${e.message}`); return 2; }
    if (!files.length) { console.error(`No ${FILE_NAME} found in ${target}`); return 2; }
    for (const file of files) {
      let result;
      try { result = check(fs.readFileSync(file, 'utf8')); } catch (e) { console.error(`Cannot read ${file}: ${e.message}`); return 2; }
      const { problems, warnings } = result;
      const show = (kind, list) => list.forEach(f => console.log(`  ${kind}  ${f.line ? `line ${f.line}: ` : ''}${f.message}`));
      console.log(`\n${file}`);
      show('PROBLEM', problems);
      show('warning', warnings);
      console.log(problems.length || warnings.length ? `  ${problems.length} problem${problems.length === 1 ? '' : 's'}, ${warnings.length} warning${warnings.length === 1 ? '' : 's'}` : '  Nothing missing. A person should still review the content.');
      if (problems.length || (strict && warnings.length)) failed = true;
    }
  }
  return failed ? 1 : 0;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));
module.exports = { check };
