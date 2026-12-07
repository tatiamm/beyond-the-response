#!/usr/bin/env node
/**
 * Explicit, hash-based approval of a visual or audio asset for publication.
 *
 *   npm run approve:asset -- public/presence/view-3.avif \
 *     --kind character-illustration \
 *     --provenance "AI-assisted character illustration created under the author's artistic direction" \
 *     --i-approve
 *
 * Without --i-approve it only shows what would be approved (dry run). It refuses files outside
 * public/ or src/assets/ and types other than AVIF, WebP, PNG, JPEG or MP3. It refuses images
 * whose dimensions cannot be read or that still carry EXIF, XMP, IPTC, text chunks or comments,
 * and MP3 files that carry ID3, APE or Lyrics3 tags or are anything but a clean sequence of audio
 * frames. On approval it records path, SHA-256, size, type, dimensions (images) or sample rate,
 * channels and duration (audio), kind, provenance and date in approved-assets.json.
 * Any later change to the file breaks the hash, and the publication gate then rejects it until it
 * is approved again.
 *
 *   npm run approve:asset -- public/presence/view-3.avif --revoke --i-approve
 *
 * removes an approval.
 *
 * Several files can be named at once (for example an image sequence); each is checked and recorded
 * separately, by its own hash, and nothing is written unless every file passes:
 *
 *   npm run approve:asset -- src/assets/presence/frames/*.webp --kind character-illustration \
 *     --provenance "..." --i-approve
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import {
  APPROVABLE_MEDIA_TYPES,
  assetProperties,
  isAudioType,
  MANIFEST_FILE,
  metadataProblems,
  sha256,
  sniffMediaType,
} from './publication-scan.mjs';

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const opt = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const root = resolve(opt('--root') ?? process.cwd());
const targets = args.filter((a, i) => !a.startsWith('--') && !['--kind', '--provenance', '--root'].includes(args[i - 1]));
const stop = (message) => {
  console.error(`Not approved: ${message}`);
  process.exit(1);
};

if (!targets.length) stop('name the file or files to approve.');
const rels = targets.map((target) => {
  const rel = relative(root, resolve(root, target)).split(sep).join('/');
  if (rel.startsWith('..') || !(rel.startsWith('public/') || rel.startsWith('src/assets/'))) {
    stop(`${target} must be inside public/ or src/assets/ of this repository.`);
  }
  return rel;
});
if (new Set(rels).size !== rels.length) stop('the same file is named more than once.');

const manifestPath = join(root, MANIFEST_FILE);
const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : { schema: 1, assets: [] };

if (flag('--revoke')) {
  for (const rel of rels) if (!manifest.assets.some((a) => a.path === rel)) stop(`${rel} is not in ${MANIFEST_FILE}.`);
  if (!flag('--i-approve')) {
    console.log(`Dry run: would revoke the approval of ${rels.length} file(s): ${rels.join(', ')}. Add --i-approve to confirm.`);
    process.exit(0);
  }
  manifest.assets = manifest.assets.filter((a) => !rels.includes(a.path));
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  console.log(`Approval revoked: ${rels.length} file(s).`);
  process.exit(0);
}

const kind = opt('--kind');
const provenance = opt('--provenance');
if (!kind) stop('--kind is required (for example character-illustration).');
if (!provenance || provenance.trim().length < 10) stop('--provenance is required: say how the image was made and under whose direction.');

// Check every file first; record nothing unless all of them pass.
const today = new Date().toISOString().slice(0, 10);
const seen = new Set(manifest.assets.map((a) => a.sha256));
const entries = rels.map((rel) => {
  const full = join(root, rel);
  if (!existsSync(full)) stop(`${rel} does not exist.`);
  const buf = readFileSync(full);
  const mediaType = sniffMediaType(buf);
  if (!APPROVABLE_MEDIA_TYPES.includes(mediaType)) stop(`${rel} is ${mediaType ?? 'an unknown type'}; only ${APPROVABLE_MEDIA_TYPES.join(', ')} can be approved.`);
  const meta = metadataProblems(buf, mediaType);
  if (meta.length) stop(`${rel} still carries ${meta.join(', ')}. Strip all metadata first.`);
  const props = assetProperties(buf, mediaType);
  if (!props) stop(isAudioType(mediaType) ? `${rel} is not a clean sequence of MP3 audio frames.` : `the dimensions of ${rel} cannot be read.`);
  const hash = sha256(buf);
  if (manifest.assets.some((a) => a.path === rel)) stop(`${rel} is already approved; revoke it first to approve a new version.`);
  if (seen.has(hash)) stop(`${rel}: the same file is already approved, or named twice, under another path.`);
  seen.add(hash);
  return {
    path: rel,
    sha256: hash,
    bytes: buf.length,
    mediaType,
    ...props,
    kind,
    provenance: provenance.trim(),
    approvedOn: today,
    approvedBy: 'owner',
  };
});

if (entries.length === 1) console.log(JSON.stringify(entries[0], null, 2));
else {
  for (const e of entries) {
    const shape = isAudioType(e.mediaType) ? `${e.sampleRate} Hz, ${e.channels} ch, ${e.durationSeconds} s` : `${e.width}x${e.height}`;
    console.log(`${e.path}  ${shape}  ${e.bytes} bytes  sha256 ${e.sha256.slice(0, 16)}…`);
  }
  console.log(`${entries.length} files, ${entries.reduce((n, e) => n + e.bytes, 0)} bytes, kind "${kind}".`);
}
if (!flag('--i-approve')) {
  console.log('Dry run: nothing written. Add --i-approve to record your approval.');
  process.exit(0);
}
manifest.assets.push(...entries);
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log(`Approved: ${entries.length} file(s). Run the publication gate again.`);
