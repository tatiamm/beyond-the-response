import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';
// @ts-expect-error: plain ES module shared with the publication gate; it has no type declarations.
import { forbiddenPathPatterns, genericPatterns } from '../scripts/publication-patterns.mjs';
// @ts-expect-error: see above.
import { extractDataUris } from '../scripts/publication-scan.mjs';

/**
 * Development privacy checks. They run without the owner-held private-terms list, so they cover
 * only generic patterns. The mandatory publication gate (`npm run verify:publication`) adds the
 * private terms, binary checks and the full repository tree, and fails without the list.
 */

const root = join(__dirname, '..');
const rel = (p: string) => relative(root, p).split(sep).join('/');

function walk(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

const textExt = /\.(tsx?|mjs|css|html|svg|js|json|txt|md|toml)$/;
const repoFiles = [
  ...walk(join(root, 'src')),
  ...walk(join(root, 'public')),
  ...walk(join(root, 'scripts')),
  ...walk(join(root, 'tests')),
  ...readdirSync(root)
    .map((name) => join(root, name))
    .filter((p) => statSync(p).isFile()),
].filter((p) => textExt.test(p));
const buildFiles = walk(join(root, 'dist')).filter((p) => textExt.test(p));

/** Files that define the generic patterns necessarily contain them. */
const definesPatterns = new Set(['scripts/publication-patterns.mjs', 'tests/privacy.test.ts']);
/** The text plus every decoded textual data URI (base64 or percent-encoded), as the gate scans it. */
const scannable = (text: string) => {
  const r = extractDataUris(text);
  return [r.stripped, ...r.decoded.map((d: { text: string }) => d.text)].join('\n');
};

type Pattern = [string, RegExp, 'all' | 'authored'];

describe('publication boundary (generic checks)', () => {
  it('scans a non-trivial set of files, including the project documents', () => {
    expect(repoFiles.length).toBeGreaterThan(30);
    expect(repoFiles.some((p) => p.endsWith('README.md'))).toBe(true);
    expect(repoFiles.some((p) => p.endsWith('NOTICE.md'))).toBe(true);
  });

  it.each(genericPatterns as Pattern[])('no %s in the repository or the build', (_label, pattern, scope) => {
    const files = [
      ...repoFiles.filter((p) => !definesPatterns.has(rel(p))),
      ...(scope === 'all' ? buildFiles : []),
    ];
    const hits = files.filter((file) => pattern.test(scannable(readFileSync(file, 'utf8')))).map(rel);
    expect(hits).toEqual([]);
  });

  it('holds no forbidden kind of file (environment, archives, source maps, review documents)', () => {
    const all = walk(root)
      .map(rel)
      .filter((p) => !/^(node_modules|dist|dist-review|dist-standalone|dist-standalone-review|\.git)\//.test(p));
    const hits = all.flatMap((p) =>
      (forbiddenPathPatterns as [string, RegExp][])
        .filter(([label, re]) => label !== 'git metadata' && (re.test(p) || re.test(p.split('/').pop()!)))
        .map(([label]) => `${p}: ${label}`),
    );
    expect(hits).toEqual([]);
  });

  it('no external URLs in source (everything is self-contained)', () => {
    const hits = walk(join(root, 'src')).filter((file) =>
      /https?:\/\/(?!www\.w3\.org\/)/.test(readFileSync(file, 'utf8')),
    );
    expect(hits).toEqual([]);
  });

  it('ships the rights notice and third-party licence notices', () => {
    expect(readFileSync(join(root, 'NOTICE.md'), 'utf8')).toMatch(/All rights reserved/);
    const notices = readFileSync(join(root, 'public/THIRD-PARTY-NOTICES.txt'), 'utf8');
    for (const name of ['react', 'react-dom', 'scheduler', 'MIT License', 'Newsreader', 'Inter', 'IBM Plex Mono']) {
      expect(notices).toContain(name);
    }
    for (const f of ['Inter-OFL.txt', 'Newsreader-OFL.txt', 'IBM-Plex-Mono-OFL.txt']) {
      expect(readFileSync(join(root, 'public/licenses', f), 'utf8')).toMatch(/SIL Open Font License/);
    }
  });
});
