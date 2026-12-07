/**
 * Pure helpers for the publication gate (scripts/verify-publication.mjs) and the asset approval
 * command (scripts/approve-asset.mjs). No side effects, so they are covered by unit tests.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join, normalize, sep } from 'node:path';

export const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

/* ------------------------------------------------------------------ */
/* Data URIs: nothing embedded escapes the scan                         */
/* ------------------------------------------------------------------ */

/** Media types whose payload is text and must be decoded and scanned like any other text. */
const TEXTUAL = /^(image\/svg\+xml|text\/[a-z0-9.+-]+|application\/(json|xml|javascript|ecmascript|xhtml\+xml|[a-z0-9.-]+\+(xml|json)))$/i;

// A data URI needs a real media type (type/subtype), so minified code such as "{data:e," is ignored.
const DATA_URI = /data:([a-z]+\/[a-z0-9.+-]+)((?:;[a-z0-9-]+=[^;,"'()\s]+)*)(;base64)?,([^"'()\s<>]*)/gi;

/**
 * Finds every data URI in `text`, at any nesting depth (an SVG can embed further data URIs).
 * - Textual payloads (SVG, XML, JSON, plain text…) are decoded, base64 or percent-encoded, and
 *   returned in `decoded` so the caller scans them with every pattern.
 * - Binary payloads are hashed and returned in `binaries`; the caller requires an approved hash.
 * - `stripped` is the text with payloads replaced, so encoded noise cannot hide or fake matches.
 */
export function extractDataUris(text, depth = 0) {
  const decoded = [];
  const binaries = [];
  const problems = [];
  const stripped = text.replace(DATA_URI, (_m, mediaType, _params, base64, payload) => {
    const type = mediaType.toLowerCase();
    let bytes;
    if (base64) {
      bytes = Buffer.from(payload, 'base64');
    } else {
      try {
        bytes = Buffer.from(decodeURIComponent(payload), 'utf8');
      } catch {
        problems.push(`a ${type} data URI could not be decoded`);
        return `data:${type},[undecodable]`;
      }
    }
    if (TEXTUAL.test(type) || !base64) {
      const inner = bytes.toString('utf8');
      if (depth < 4) {
        const nested = extractDataUris(inner, depth + 1);
        decoded.push({ mediaType: type, text: nested.stripped }, ...nested.decoded);
        binaries.push(...nested.binaries);
        problems.push(...nested.problems);
      } else {
        problems.push(`data URIs nested more than four levels deep (${type})`);
      }
    } else {
      binaries.push({ mediaType: type, sha256: sha256(bytes), bytes: bytes.length });
    }
    return `data:${type},[checked]`;
  });
  return { stripped, decoded, binaries, problems };
}

/* ------------------------------------------------------------------ */
/* Images and audio: type, properties and metadata                      */
/* ------------------------------------------------------------------ */

export const APPROVABLE_IMAGE_TYPES = ['image/avif', 'image/webp', 'image/png', 'image/jpeg'];
export const APPROVABLE_AUDIO_TYPES = ['audio/mpeg'];
export const APPROVABLE_MEDIA_TYPES = [...APPROVABLE_IMAGE_TYPES, ...APPROVABLE_AUDIO_TYPES];
export const isAudioType = (mediaType) => APPROVABLE_AUDIO_TYPES.includes(mediaType);

/** Media type from the file's own bytes, never from its name. */
export function sniffMediaType(buf) {
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.length >= 12 && buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP') return 'image/webp';
  if (buf.length >= 12 && buf.toString('latin1', 4, 8) === 'ftyp' && /avi[fs]/.test(buf.toString('latin1', 8, 32))) return 'image/avif';
  if (buf.length >= 4 && buf.toString('latin1', 0, 4) === 'wOF2') return 'font/woff2';
  // MP3: an ID3v2 tag (which approval then refuses) or an MPEG audio frame header at byte 0.
  if (buf.length >= 3 && buf.toString('latin1', 0, 3) === 'ID3') return 'audio/mpeg';
  if (mpegFrameHeader(buf, 0)) return 'audio/mpeg';
  return null;
}

/**
 * Binary or text, decided fail-closed: a NUL byte near the start, or bytes that identify a known
 * binary media type, make a file binary (so it needs a pinned or approved hash). Only the rest is
 * scanned as text.
 */
export function isBinaryFile(buf) {
  const n = Math.min(buf.length, 8000);
  for (let i = 0; i < n; i++) if (buf[i] === 0) return true;
  return sniffMediaType(buf) !== null;
}

/* MPEG-1/2/2.5 Layer III (MP3) frames ----------------------------------- */

const MP3_BITRATES = {
  1: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0],
  2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0],
};
const MP3_RATES = { 1: [44100, 48000, 32000], 2: [22050, 24000, 16000], 2.5: [11025, 12000, 8000] };

/** Decodes the Layer III frame header at `at`, or returns null if there is none. */
function mpegFrameHeader(buf, at) {
  if (at + 4 > buf.length) return null;
  const b1 = buf[at + 1];
  const b2 = buf[at + 2];
  const b3 = buf[at + 3];
  if (buf[at] !== 0xff || (b1 & 0xe0) !== 0xe0) return null;
  const versionBits = (b1 >> 3) & 3;
  const layerBits = (b1 >> 1) & 3;
  if (versionBits === 1 || layerBits !== 1) return null; // reserved version, or not Layer III
  const version = versionBits === 3 ? 1 : versionBits === 2 ? 2 : 2.5;
  const bitrateIndex = b2 >> 4;
  const rateIndex = (b2 >> 2) & 3;
  if (bitrateIndex === 0 || bitrateIndex === 15 || rateIndex === 3) return null; // free format or invalid
  const bitrate = MP3_BITRATES[version === 1 ? 1 : 2][bitrateIndex];
  const sampleRate = MP3_RATES[version][rateIndex];
  const padding = (b2 >> 1) & 1;
  const channels = (b3 >> 6) === 3 ? 1 : 2;
  const length = Math.floor(((version === 1 ? 144000 : 72000) * bitrate) / sampleRate) + padding;
  return { version, bitrate, sampleRate, channels, length, samples: version === 1 ? 1152 : 576 };
}

/**
 * Properties of a clean MP3 stream, or null. The whole file must be a gap-free sequence of complete
 * Layer III frames with one sample rate and one channel layout: no tags, no leading or trailing
 * bytes, no truncated frame. (A leading Xing/Info frame is itself a valid frame and is allowed: it
 * carries the gapless-playback values that decoders use.)
 */
export function audioProperties(buf, mediaType = sniffMediaType(buf)) {
  if (mediaType !== 'audio/mpeg') return null;
  let at = 0;
  let frames = 0;
  let samples = 0;
  let first = null;
  while (at < buf.length) {
    const h = mpegFrameHeader(buf, at);
    if (!h || at + h.length > buf.length) return null;
    if (first && (h.sampleRate !== first.sampleRate || h.channels !== first.channels || h.version !== first.version)) return null;
    first ??= h;
    frames++;
    samples += h.samples;
    at += h.length;
  }
  if (!first || frames < 2) return null;
  return { sampleRate: first.sampleRate, channels: first.channels, frames, durationSeconds: Math.round((samples / first.sampleRate) * 1000) / 1000 };
}

/**
 * Tags that must be stripped from an MP3 before approval: ID3v2 (start), ID3v1 (last 128 bytes),
 * APEv2 and Lyrics3. They can carry tool names, prompts, titles or identities.
 */
export function audioMetadataProblems(buf) {
  const problems = [];
  if (buf.length >= 3 && buf.toString('latin1', 0, 3) === 'ID3') problems.push('an ID3v2 tag');
  if (buf.length >= 128 && buf.toString('latin1', buf.length - 128, buf.length - 125) === 'TAG') problems.push('an ID3v1 tag');
  const latin = buf.toString('latin1');
  if (latin.includes('APETAGEX')) problems.push('an APE tag');
  if (latin.includes('LYRICSBEGIN')) problems.push('a Lyrics3 tag');
  return problems;
}

/** Metadata problems for any approvable type. */
export function metadataProblems(buf, mediaType = sniffMediaType(buf)) {
  return isAudioType(mediaType) ? audioMetadataProblems(buf) : imageMetadataProblems(buf, mediaType);
}

/** The properties recorded and re-checked for an approved file: dimensions or audio format. */
export function assetProperties(buf, mediaType = sniffMediaType(buf)) {
  if (isAudioType(mediaType)) {
    const a = audioProperties(buf, mediaType);
    return a && { sampleRate: a.sampleRate, channels: a.channels, durationSeconds: a.durationSeconds };
  }
  const d = imageDimensions(buf, mediaType);
  return d && { width: d.width, height: d.height };
}

/** Pixel dimensions for the approvable image types, or null if they cannot be read. */
export function imageDimensions(buf, mediaType = sniffMediaType(buf)) {
  try {
    if (mediaType === 'image/png') return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
    if (mediaType === 'image/jpeg') {
      let i = 2;
      while (i + 9 < buf.length) {
        if (buf[i] !== 0xff) return null;
        const marker = buf[i + 1];
        const len = buf.readUInt16BE(i + 2);
        if ((marker >= 0xc0 && marker <= 0xc3) || (marker >= 0xc5 && marker <= 0xc7) || (marker >= 0xc9 && marker <= 0xcb) || (marker >= 0xcd && marker <= 0xcf)) {
          return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
        }
        i += 2 + len;
      }
      return null;
    }
    if (mediaType === 'image/webp') {
      const chunk = buf.toString('latin1', 12, 16);
      if (chunk === 'VP8X') return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) };
      if (chunk === 'VP8 ') return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
      if (chunk === 'VP8L') {
        const b = buf.readUInt32LE(21);
        return { width: (b & 0x3fff) + 1, height: ((b >> 14) & 0x3fff) + 1 };
      }
      return null;
    }
    if (mediaType === 'image/avif') {
      const at = buf.indexOf('ispe', 0, 'latin1');
      if (at < 0) return null;
      return { width: buf.readUInt32BE(at + 8), height: buf.readUInt32BE(at + 12) };
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Embedded metadata that must be stripped before an image is approved: EXIF, XMP, IPTC,
 * textual chunks and comments. These can carry tool names, prompts, locations or identities.
 * Colour profiles are allowed (their printable text is still scanned by the gate).
 */
export function imageMetadataProblems(buf, mediaType = sniffMediaType(buf)) {
  const problems = [];
  const latin = buf.toString('latin1');
  if (latin.includes('<x:xmpmeta') || latin.includes('<?xpacket') || latin.includes('http://ns.adobe.com/xap/')) problems.push('XMP metadata');
  if (mediaType === 'image/png') {
    let i = 8;
    while (i + 8 <= buf.length) {
      const len = buf.readUInt32BE(i);
      const type = buf.toString('latin1', i + 4, i + 8);
      if (['tEXt', 'iTXt', 'zTXt'].includes(type)) problems.push(`PNG text chunk (${type})`);
      if (type === 'eXIf') problems.push('EXIF metadata');
      if (type === 'IEND') break;
      i += 12 + len;
    }
  } else if (mediaType === 'image/jpeg') {
    let i = 2;
    while (i + 4 <= buf.length && buf[i] === 0xff) {
      const marker = buf[i + 1];
      if (marker === 0xda || marker === 0xd9) break;
      const len = buf.readUInt16BE(i + 2);
      const head = buf.toString('latin1', i + 4, i + 4 + 30);
      if (marker === 0xe1 && head.startsWith('Exif')) problems.push('EXIF metadata');
      if (marker === 0xed) problems.push('IPTC / Photoshop metadata');
      if (marker === 0xfe) problems.push('JPEG comment');
      i += 2 + len;
    }
  } else if (mediaType === 'image/webp') {
    let i = 12;
    while (i + 8 <= buf.length) {
      const type = buf.toString('latin1', i, i + 4);
      const len = buf.readUInt32LE(i + 4);
      if (type === 'EXIF') problems.push('EXIF metadata');
      if (type === 'XMP ') problems.push('XMP metadata');
      i += 8 + len + (len % 2);
    }
  } else if (mediaType === 'image/avif') {
    if (/Exif\0\0|infe.{8,16}Exif/s.test(latin)) problems.push('EXIF metadata');
    if (latin.includes('application/rdf+xml')) problems.push('XMP metadata');
  }
  return [...new Set(problems)];
}

/* ------------------------------------------------------------------ */
/* Approved assets (images and audio): explicit, hash-based approval    */
/* ------------------------------------------------------------------ */

export const MANIFEST_FILE = 'approved-assets.json';
const ASSET_DIRS = ['public/', 'src/assets/'];
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const HEX64 = /^[0-9a-f]{64}$/;

/**
 * Validates the public approval manifest against the files it names. Returns a list of problems
 * (empty when valid) and maps of approved hashes and paths. Nothing is approved implicitly:
 * a file passes only if its path, SHA-256, size, media type and properties (image dimensions, or
 * audio sample rate, channels and duration) all match an entry that the owner added through
 * `npm run approve:asset`, and it carries no metadata.
 */
export function validateAssetManifest(manifest, root) {
  const problems = [];
  const byHash = new Map();
  const byPath = new Map();
  if (!manifest || manifest.schema !== 1 || !Array.isArray(manifest.assets)) {
    return { problems: [`${MANIFEST_FILE}: expected { "schema": 1, "assets": [...] }`], byHash, byPath };
  }
  manifest.assets.forEach((a, i) => {
    const at = `${MANIFEST_FILE} entry ${i + 1}`;
    const common = ['path', 'sha256', 'bytes', 'mediaType', 'kind', 'provenance', 'approvedOn', 'approvedBy'];
    const specific = isAudioType(a?.mediaType) ? ['sampleRate', 'channels', 'durationSeconds'] : ['width', 'height'];
    const missing = [...common, ...specific].filter((f) => a?.[f] === undefined || a?.[f] === '');
    if (missing.length) return problems.push(`${at}: missing ${missing.join(', ')}`);
    const path = normalize(a.path).split(sep).join('/');
    if (path !== a.path || path.includes('..') || !ASSET_DIRS.some((d) => path.startsWith(d))) {
      return problems.push(`${at}: path must be a normalised path under ${ASSET_DIRS.join(' or ')}`);
    }
    if (!HEX64.test(a.sha256)) return problems.push(`${at}: sha256 must be 64 lowercase hex characters`);
    if (!APPROVABLE_MEDIA_TYPES.includes(a.mediaType)) return problems.push(`${at}: media type ${a.mediaType} cannot be approved`);
    if (!DATE.test(a.approvedOn)) return problems.push(`${at}: approvedOn must be YYYY-MM-DD`);
    if (a.approvedBy !== 'owner') return problems.push(`${at}: approvedBy must be "owner"`);
    if (typeof a.provenance !== 'string' || a.provenance.trim().length < 10) return problems.push(`${at}: provenance statement is required`);
    if (byPath.has(path)) return problems.push(`${at}: duplicate path ${path}`);
    if (byHash.has(a.sha256)) return problems.push(`${at}: duplicate hash (same file approved twice)`);
    const full = join(root, path);
    if (!existsSync(full)) return problems.push(`${at}: ${path} does not exist (stale approval)`);
    const buf = readFileSync(full);
    if (sha256(buf) !== a.sha256) return problems.push(`${at}: ${path} has changed since approval (hash mismatch)`);
    if (buf.length !== a.bytes) return problems.push(`${at}: ${path} size differs from the approval`);
    if (sniffMediaType(buf) !== a.mediaType) return problems.push(`${at}: ${path} is not ${a.mediaType}`);
    const meta = metadataProblems(buf, a.mediaType);
    if (meta.length) return problems.push(`${at}: ${path} still carries ${meta.join(', ')}`);
    const props = assetProperties(buf, a.mediaType);
    if (!props) return problems.push(`${at}: ${path} cannot be parsed as a clean ${a.mediaType} file`);
    const differs = Object.entries(props).filter(([k, v]) => a[k] !== v).map(([k]) => k);
    if (differs.length) return problems.push(`${at}: ${path} ${isAudioType(a.mediaType) ? 'audio format' : 'dimensions'} differ from the approval (${differs.join(', ')})`);
    byPath.set(path, a);
    byHash.set(a.sha256, a);
  });
  return { problems, byHash, byPath };
}
