#!/usr/bin/env node
/**
 * Private single-file preview: builds the site with every asset embedded and folds the result
 * into one HTML file that opens directly from disk. For owner review only; never published.
 *
 *   npm run build:standalone           publication view  -> dist-standalone/beyond-the-response.html
 *   npm run build:standalone -- review owner-review view -> dist-standalone-review/beyond-the-response.html
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const review = process.argv.includes('review');
const mode = review ? 'standalone-review' : 'standalone';
const outDir = resolve(review ? 'dist-standalone-review' : 'dist-standalone');
const vite = resolve('node_modules/vite/bin/vite.js');
execFileSync(process.execPath, [vite, 'build', '--mode', mode, '--outDir', outDir, '--emptyOutDir'], { stdio: 'inherit' });

let html = readFileSync(join(outDir, 'index.html'), 'utf8');
const script = html.match(/<script type="module" crossorigin src="\.\/(assets\/[^"]+\.js)"><\/script>/);
const style = html.match(/<link rel="stylesheet" crossorigin href="\.\/(assets\/[^"]+\.css)">/);
if (!script || !style) throw new Error('Unexpected index.html: script or stylesheet tag not found.');
// A literal closing script tag inside the bundle would end the inline script early.
const js = readFileSync(join(outDir, script[1]), 'utf8').replace(/<\/(script)/gi, (_m, tag) => `<\\/${tag}`);
const css = readFileSync(join(outDir, style[1]), 'utf8');
const icon = readFileSync(join(outDir, 'favicon.svg')).toString('base64');
// Replacer functions insert the text literally: a plain replacement string would expand "$&",
// "$'" and "$`" sequences that occur in minified code.
html = html
  .replace(script[0], () => '')
  .replace(style[0], () => `<style>\n${css}\n</style>`)
  .replace(/href="\.\/favicon\.svg"/, () => 'href="' + 'data:image/svg+xml;base64,' + icon + '"')
  .replace('</body>', () => `<script type="module">\n${js}\n</script>\n</body>`);
const target = join(outDir, 'beyond-the-response.html');
writeFileSync(target, html);
rmSync(join(outDir, 'assets'), { recursive: true, force: true });
rmSync(join(outDir, 'index.html'));
console.log(`Standalone preview: ${target} (${Math.round(html.length / 1024)} KB)`);
