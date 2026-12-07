#!/usr/bin/env node
/**
 * Mandatory publication gate for Beyond the Response.
 *
 *   BTR_PRIVATE_TERMS=/path/outside/the/repo/private-terms.json npm run verify:publication
 *
 * Fails (exit code 1) when:
 *   - BTR_PRIVATE_TERMS is not set, the file does not exist, lies inside the repository,
 *     or is empty, unreadable, not valid JSON, or holds an invalid entry or regular expression;
 *   - the built output (dist/) is missing or is not the publication build;
 *   - any file in the intended public repository or the build contains a generic forbidden
 *     pattern or a private term, in its text or in its name;
 *   - a binary file, or a binary payload embedded as a data URI, is neither one of the hash-pinned
 *     font files nor an image or audio asset approved in approved-assets.json (path, hash, size,
 *     type, dimensions or audio format, and stripped metadata must all match). Images, fonts and
 *     MP3 audio count as binary by their bytes, whatever their name;
 *   - a textual data URI (SVG, XML, JSON, text; base64 or percent-encoded, at any nesting depth)
 *     decodes to text that contains a generic pattern or a private term;
 *   - the approval manifest is missing or invalid, or names a file that is missing or has changed;
 *   - a forbidden kind of file is present (environment files, archives, source maps,
 *     review or handoff documents, git metadata when --candidate is given).
 *
 * Options:
 *   --root <dir>     repository to check (default: current directory)
 *   --candidate      the root is an exported publication candidate: git metadata is a failure
 *   --report <file>  also write a JSON report (keep it outside the repository)
 *
 * A pattern scan is not proof of privacy. This gate complements, and does not replace, a manual
 * disclosure review of every public sentence.
 */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { allowedBinaries, forbiddenPathPatterns, genericPatterns } from './publication-patterns.mjs';
import { extractDataUris, isAudioType, isBinaryFile, MANIFEST_FILE, sha256, validateAssetManifest } from './publication-scan.mjs';

const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const root = resolve(opt('--root') ?? process.cwd());
const candidate = args.includes('--candidate');
const reportPath = opt('--report');

const failures = [];
const notes = [];
const fail = (check, detail) => failures.push({ check, detail });

/* ---------------------------- 1. The owner-held private-terms list ---------------------------- */

function loadPrivateTerms() {
  const file = process.env.BTR_PRIVATE_TERMS;
  if (!file) {
    fail('private terms', 'BTR_PRIVATE_TERMS is not set. Point it at the owner-held private-terms file.');
    return [];
  }
  const path = resolve(file);
  if (!existsSync(path) || !statSync(path).isFile()) {
    fail('private terms', 'The file named by BTR_PRIVATE_TERMS does not exist.');
    return [];
  }
  if (path === root || path.startsWith(root + sep)) {
    fail('private terms', 'The private-terms file lies inside the repository. Keep it outside.');
  }
  let data;
  try {
    data = JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    fail('private terms', 'The private-terms file is not valid JSON.');
    return [];
  }
  if (!Array.isArray(data) || data.length === 0) {
    fail('private terms', 'The private-terms list is empty or is not a JSON array.');
    return [];
  }
  const terms = [];
  data.forEach((entry, i) => {
    const valid =
      Array.isArray(entry) &&
      entry.length === 4 &&
      typeof entry[0] === 'string' &&
      entry[0].trim() !== '' &&
      typeof entry[1] === 'string' &&
      entry[1] !== '' &&
      typeof entry[2] === 'string' &&
      (entry[3] === 'all' || entry[3] === 'authored');
    if (!valid) {
      fail('private terms', `Entry ${i + 1} is invalid: expected [label, regex source, flags, "all" | "authored"].`);
      return;
    }
    try {
      const re = new RegExp(entry[1], entry[2]);
      if (re.test('')) {
        fail('private terms', `Entry ${i + 1} ("${entry[0]}") matches the empty string.`);
        return;
      }
      terms.push([entry[0], re, entry[3]]);
    } catch {
      fail('private terms', `Entry ${i + 1} ("${entry[0]}") is not a valid regular expression.`);
    }
  });
  notes.push(`Private-terms list loaded: ${terms.length} valid entries (labels and patterns are not printed).`);
  return terms;
}

/* ---------------------------- 2. Files to check ---------------------------- */

// Build outputs: dist/ is checked separately below; the review and standalone previews are private and git-ignored.
const SKIP_DIRS = new Set(['node_modules', 'dist', 'dist-review', 'dist-standalone', 'dist-standalone-review']);
const GENERIC_DEFINITIONS = new Set(['scripts/publication-patterns.mjs', 'tests/privacy.test.ts']);

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const rel = relative(root, path).split(sep).join('/');
    const st = statSync(path);
    if (st.isDirectory()) {
      if (dir === root && SKIP_DIRS.has(name)) continue;
      if (name === '.git') {
        if (candidate) fail('forbidden file', `${rel}/: git metadata in a publication candidate`);
        continue;
      }
      out.push(...walk(path));
    } else {
      out.push(path);
    }
  }
  return out;
}

// Binary detection lives in publication-scan.mjs (isBinaryFile): a NUL byte near the start or
// bytes that identify an image, font or audio type make a file binary. Fail-closed.
const isBinary = isBinaryFile;

/* ---------------------------- Approved visual assets ---------------------------- */

function loadApprovals() {
  const path = join(root, MANIFEST_FILE);
  if (!existsSync(path)) {
    fail('asset approvals', `${MANIFEST_FILE} is missing. It must exist, even with no approved assets.`);
    return { byHash: new Map(), byPath: new Map() };
  }
  let manifest;
  try {
    manifest = JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    fail('asset approvals', `${MANIFEST_FILE} is not valid JSON.`);
    return { byHash: new Map(), byPath: new Map() };
  }
  const { problems, byHash, byPath } = validateAssetManifest(manifest, root);
  for (const p of problems) fail('asset approvals', p);
  const audio = [...byPath.values()].filter((a) => isAudioType(a.mediaType)).length;
  notes.push(`Approved assets: ${byPath.size} (${byPath.size - audio} images, ${audio} audio).`);
  return { byHash, byPath };
}

/* ---------------------------- 3. Checks ---------------------------- */

const privateTerms = loadPrivateTerms();
const approvals = loadApprovals();
const counts = { repositoryFiles: 0, buildFiles: 0, textFiles: 0, binaryFiles: 0, embeddedPayloads: 0 };

function checkFile(path, { inBuild }) {
  const rel = relative(root, path).split(sep).join('/');
  const name = rel.split('/').pop();
  if (inBuild) counts.buildFiles++;
  else counts.repositoryFiles++;

  if (!inBuild) {
    for (const [label, re] of forbiddenPathPatterns) {
      if (re.test(rel) || re.test(name)) fail('forbidden file', `${rel}: ${label}`);
    }
  }
  // File names may leak too.
  for (const [label, re] of privateTerms) if (re.test(rel)) fail('private term in a file name', `${rel}: ${label}`);

  const buf = readFileSync(path);
  if (isBinary(buf)) {
    counts.binaryFiles++;
    const hash = sha256(buf);
    // Repository files must match the approved path and hash; built copies are matched by hash.
    const approved = inBuild ? approvals.byHash.has(hash) : approvals.byPath.get(rel)?.sha256 === hash;
    if (!allowedBinaries[hash] && !approved) fail('unexpected binary', `${rel} (sha256 ${hash.slice(0, 12)}…)`);
    // Belt and braces: printable runs inside the binary.
    const strings = buf.toString('latin1').match(/[\x20-\x7e]{4,}/g)?.join('\n') ?? '';
    for (const [label, re, scope] of privateTerms) {
      if (scope === 'all' && re.test(strings)) fail('private term in a binary', `${rel}: ${label}`);
    }
    return;
  }

  counts.textFiles++;
  let text = buf.toString('utf8');
  if (text.includes('\uFFFD')) notes.push(`${rel}: contains replacement characters; checked as text.`);
  // Embedded data URIs: binary payloads need an approved hash; textual payloads are decoded and scanned.
  const embedded = extractDataUris(text);
  text = embedded.stripped;
  for (const p of embedded.problems) fail('embedded data', `${rel}: ${p}`);
  for (const b of embedded.binaries) {
    counts.embeddedPayloads++;
    if (!allowedBinaries[b.sha256] && !approvals.byHash.has(b.sha256)) {
      fail('embedded binary', `${rel}: an embedded ${b.mediaType} payload is not an approved file (sha256 ${b.sha256.slice(0, 12)}…)`);
    }
  }
  const bundle = inBuild && /\.(js|css)$/.test(name);
  // The files that define the generic patterns necessarily contain them; private terms still apply.
  const definesPatterns = !inBuild && GENERIC_DEFINITIONS.has(rel);
  for (const [label, re, scope] of genericPatterns) {
    if (definesPatterns) break;
    if (scope === 'authored' && bundle) continue;
    if (re.test(text)) fail('generic pattern', `${rel}: ${label}`);
  }
  for (const [label, re, scope] of privateTerms) {
    if (scope === 'authored' && inBuild) continue;
    if (re.test(text)) fail('private term', `${rel}: ${label}`);
  }
  // Decoded embedded text has no base64 noise, so every pattern applies to it.
  for (const d of embedded.decoded) {
    counts.embeddedPayloads++;
    for (const [label, re] of genericPatterns) {
      if (!definesPatterns && re.test(d.text)) fail('generic pattern in embedded data', `${rel} (${d.mediaType}): ${label}`);
    }
    for (const [label, re] of privateTerms) {
      if (re.test(d.text)) fail('private term in embedded data', `${rel} (${d.mediaType}): ${label}`);
    }
  }
}

// The intended public repository.
const repoFiles = walk(root);
for (const f of repoFiles) checkFile(f, { inBuild: false });

// The publication build.
const dist = join(root, 'dist');
if (!existsSync(join(dist, 'index.html'))) {
  fail('build', 'dist/index.html is missing. Run the publication build first (npm run build).');
} else {
  const html = readFileSync(join(dist, 'index.html'), 'utf8');
  if (/name="robots"[^>]*noindex/i.test(html)) fail('build', 'dist/ is not the publication build: it carries a noindex tag.');
  const walkAll = (d) =>
    readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walkAll(join(d, n)) : [join(d, n)]));
  const built = walkAll(dist);
  for (const f of built) checkFile(f, { inBuild: true });
  const js = built.filter((f) => f.endsWith('.js')).map((f) => readFileSync(f, 'utf8')).join('\n');
  if (/Owner-review build|New disclosure|not for publication/.test(js)) {
    fail('build', 'dist/ is not the publication build: owner-review text is present in the bundle.');
  }
  for (const required of ['THIRD-PARTY-NOTICES.txt', 'licenses/Inter-OFL.txt', 'licenses/Newsreader-OFL.txt', 'licenses/IBM-Plex-Mono-OFL.txt']) {
    if (!existsSync(join(dist, required))) fail('licence notices', `dist/${required} is missing.`);
  }
}

// Repository metadata.
const pkgPath = join(root, 'package.json');
if (existsSync(pkgPath)) {
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
  if (pkg.private !== true) fail('metadata', 'package.json must keep "private": true.');
  if (pkg.license !== 'UNLICENSED') fail('metadata', 'package.json must keep "license": "UNLICENSED" (all rights reserved).');
  for (const field of ['author', 'contributors', 'repository', 'bugs', 'homepage', 'funding']) {
    if (pkg[field] !== undefined) fail('metadata', `package.json has a "${field}" field; review it before publication.`);
  }
}
for (const required of ['NOTICE.md', 'public/THIRD-PARTY-NOTICES.txt']) {
  if (!existsSync(join(root, required))) fail('licence notices', `${required} is missing.`);
}

/* ---------------------------- 4. Report ---------------------------- */

if (reportPath && resolve(reportPath).startsWith(root + sep)) {
  fail('report', 'The report path lies inside the repository. Write it elsewhere.');
}
const result = {
  gate: 'Beyond the Response publication gate',
  root: candidate ? '(publication candidate)' : '(repository)',
  privateTermsChecked: privateTerms.length,
  ...counts,
  notes,
  failures,
  passed: failures.length === 0,
};
if (reportPath && !resolve(reportPath).startsWith(root + sep)) {
  writeFileSync(resolve(reportPath), JSON.stringify(result, null, 2) + '\n');
}

console.log(`Publication gate: ${counts.repositoryFiles} repository files, ${counts.buildFiles} build files ` +
  `(${counts.textFiles} text, ${counts.binaryFiles} binary, ${counts.embeddedPayloads} embedded payloads), ` +
  `${privateTerms.length} private terms.`);
for (const n of notes) console.log(`  note: ${n}`);
if (failures.length) {
  console.error(`FAILED: ${failures.length} problem(s).`);
  for (const f of failures) console.error(`  - [${f.check}] ${f.detail}`);
  process.exit(1);
}
console.log('PASSED: no forbidden material found by the automated checks.');
console.log('Reminder: a pattern scan is not proof of privacy; the manual disclosure review is still required.');

