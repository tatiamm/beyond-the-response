import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
// @ts-expect-error: plain ES modules shared with the publication gate; they have no type declarations.
import { genericPatterns } from '../scripts/publication-patterns.mjs';
import {
  audioMetadataProblems,
  audioProperties,
  extractDataUris,
  imageDimensions,
  imageMetadataProblems,
  isBinaryFile,
  sha256,
  sniffMediaType,
  validateAssetManifest,
  // @ts-expect-error: see above.
} from '../scripts/publication-scan.mjs';

/**
 * Regression coverage for the publication gate. Forbidden strings are assembled at runtime, so
 * this file itself contains nothing the gate would flag. Images are built in memory.
 */

const at = '@';
const sampleEmail = ['someone', at, 'example', '.org'].join('');
const emailPattern = (genericPatterns as [string, RegExp, string][]).find(([label]) => label === 'email address')![1];
const b64 = (s: string | Buffer) => Buffer.from(s).toString('base64');
/** Builds a data URI at runtime, so this source file holds no literal data URI for the gate to decode. */
const uri = (type: string, payload: string, base64 = true) => ['data', ':', type, base64 ? ';base64' : '', ',', payload].join('');
const svg = (body: string) => `<svg xmlns="http://www.w3.org/2000/svg"><text>${body}</text></svg>`;

const hits = (text: string) => {
  const r = extractDataUris(text);
  return [r.stripped, ...r.decoded.map((d: { text: string }) => d.text)].some((t) => emailPattern.test(t));
};

describe('embedded data URIs (formerly the base64 SVG exception)', () => {
  it('decodes a base64 SVG and exposes its text to the scan', () => {
    const css = `.x{background:url(${uri('image/svg+xml', b64(svg(sampleEmail)))})}`;
    expect(emailPattern.test(css)).toBe(false); // invisible to a plain text scan…
    expect(hits(css)).toBe(true); // …but caught once decoded
  });

  it('decodes a percent-encoded SVG', () => {
    const css = `.x{background:url("${uri('image/svg+xml', encodeURIComponent(svg(sampleEmail)), false)}")}`;
    expect(hits(css)).toBe(true);
  });

  it('decodes nested data URIs inside an SVG', () => {
    const inner = uri('text/plain', b64(sampleEmail));
    const outer = `url(${uri('image/svg+xml', b64(`<svg><image href="${inner}"/></svg>`))})`;
    expect(hits(outer)).toBe(true);
  });

  it('decodes other textual types (JSON, XML, plain text)', () => {
    for (const type of ['application/json', 'application/xml', 'text/plain']) {
      expect(hits(`"${uri(type, b64(sampleEmail))}"`)).toBe(true);
    }
  });

  it('hashes binary payloads so the gate can require an approved hash', () => {
    const bytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);
    const r = extractDataUris(`url(${uri('image/png', b64(bytes))})`);
    expect(r.binaries).toEqual([{ mediaType: 'image/png', sha256: sha256(bytes), bytes: bytes.length }]);
    expect(r.decoded).toEqual([]);
  });

  it('ignores minified code that only looks like "data:"', () => {
    const r = extractDataUris('const o={data:e,value:1};f({data:null})');
    expect(r.binaries).toEqual([]);
    expect(r.decoded).toEqual([]);
  });

  it('reports a payload that cannot be decoded', () => {
    expect(extractDataUris(`url(${uri('image/svg+xml', '%E0%A4%A', false)})`).problems.length).toBe(1);
  });
});

/* ------------------------------ images ------------------------------ */

function chunk(type: string, data: Buffer) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  return Buffer.concat([len, Buffer.from(type, 'latin1'), data, Buffer.alloc(4)]);
}
function png(width: number, height: number, extra: Buffer[] = []) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    ...extra,
    chunk('IDAT', Buffer.from([0])),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
function jpeg(width: number, height: number, withExif: boolean) {
  const parts = [Buffer.from([0xff, 0xd8])];
  if (withExif) {
    const body = Buffer.from('Exif\0\0padding', 'latin1');
    const seg = Buffer.alloc(4);
    seg.writeUInt16BE(0xffe1, 0);
    seg.writeUInt16BE(body.length + 2, 2);
    parts.push(seg, body);
  }
  const sof = Buffer.alloc(19);
  sof.writeUInt16BE(0xffc0, 0);
  sof.writeUInt16BE(17, 2);
  sof[4] = 8;
  sof.writeUInt16BE(height, 5);
  sof.writeUInt16BE(width, 7);
  parts.push(sof, Buffer.from([0xff, 0xd9]));
  return Buffer.concat(parts);
}
function webp(width: number, height: number, withXmp: boolean) {
  const vp8x = Buffer.alloc(10);
  vp8x.writeUIntLE(width - 1, 4, 3);
  vp8x.writeUIntLE(height - 1, 7, 3);
  const chunks = [Buffer.from('VP8X', 'latin1'), Buffer.from([10, 0, 0, 0]), vp8x];
  if (withXmp) chunks.push(Buffer.from('XMP ', 'latin1'), Buffer.from([4, 0, 0, 0]), Buffer.from('meta'));
  const body = Buffer.concat([Buffer.from('WEBP', 'latin1'), ...chunks]);
  const size = Buffer.alloc(4);
  size.writeUInt32LE(body.length);
  return Buffer.concat([Buffer.from('RIFF', 'latin1'), size, body]);
}

describe('image inspection', () => {
  it('sniffs types from bytes and reads dimensions', () => {
    expect(sniffMediaType(png(1200, 1500))).toBe('image/png');
    expect(imageDimensions(png(1200, 1500))).toEqual({ width: 1200, height: 1500 });
    expect(sniffMediaType(jpeg(800, 1000, false))).toBe('image/jpeg');
    expect(imageDimensions(jpeg(800, 1000, false))).toEqual({ width: 800, height: 1000 });
    expect(sniffMediaType(webp(640, 800, false))).toBe('image/webp');
    expect(imageDimensions(webp(640, 800, false))).toEqual({ width: 640, height: 800 });
  });

  it('finds metadata that must be stripped before approval', () => {
    expect(imageMetadataProblems(png(10, 10))).toEqual([]);
    expect(imageMetadataProblems(png(10, 10, [chunk('tEXt', Buffer.from('parameters\0x'))]))).toContain('PNG text chunk (tEXt)');
    expect(imageMetadataProblems(png(10, 10, [chunk('eXIf', Buffer.from('MM'))]))).toContain('EXIF metadata');
    expect(imageMetadataProblems(jpeg(10, 10, true))).toContain('EXIF metadata');
    expect(imageMetadataProblems(jpeg(10, 10, false))).toEqual([]);
    expect(imageMetadataProblems(webp(10, 10, true))).toContain('XMP metadata');
  });
});

/* ------------------------- approval manifest ------------------------- */

describe('approved-assets manifest', () => {
  let dir = '';
  afterEach(() => dir && rmSync(dir, { recursive: true, force: true }));

  function setup(file: Buffer, entryOverrides: Record<string, unknown> = {}, path = 'public/presence/view.png') {
    dir = mkdtempSync(join(tmpdir(), 'btr-assets-'));
    mkdirSync(join(dir, 'public/presence'), { recursive: true });
    writeFileSync(join(dir, 'public/presence/view.png'), file);
    const entry = {
      path,
      sha256: sha256(file),
      bytes: file.length,
      mediaType: 'image/png',
      width: 1200,
      height: 1500,
      kind: 'character-illustration',
      provenance: 'AI-assisted character illustration under the author’s direction',
      approvedOn: '2026-12-07',
      approvedBy: 'owner',
      ...entryOverrides,
    };
    return validateAssetManifest({ schema: 1, assets: [entry] }, dir);
  }

  it('accepts a correctly approved, metadata-free image', () => {
    const r = setup(png(1200, 1500));
    expect(r.problems).toEqual([]);
    expect(r.byPath.size).toBe(1);
  });

  it('rejects a file that changed after approval', () => {
    expect(setup(png(1200, 1500), { sha256: sha256(Buffer.from('other')) }).problems[0]).toMatch(/hash mismatch/);
  });

  it('rejects a stale approval whose file is missing', () => {
    expect(setup(png(1200, 1500), { path: 'public/presence/missing.png' }).problems[0]).toMatch(/does not exist/);
  });

  it('rejects paths outside the asset folders', () => {
    expect(setup(png(1200, 1500), { path: 'tests/view.png' }).problems[0]).toMatch(/path must be/);
    expect(setup(png(1200, 1500), { path: 'public/../view.png' }).problems[0]).toMatch(/path must be/);
  });

  it('rejects approvals not made by the owner, or without provenance', () => {
    expect(setup(png(1200, 1500), { approvedBy: 'someone else' }).problems[0]).toMatch(/approvedBy/);
    expect(setup(png(1200, 1500), { provenance: 'x' }).problems[0]).toMatch(/provenance/);
  });

  it('rejects wrong dimensions or type', () => {
    expect(setup(png(1200, 1500), { width: 1000 }).problems[0]).toMatch(/dimensions/);
    expect(setup(png(1200, 1500), { mediaType: 'image/gif' }).problems[0]).toMatch(/cannot be approved/);
  });

  it('rejects an image that still carries metadata', () => {
    const tagged = png(1200, 1500, [chunk('tEXt', Buffer.from('Software\0tool'))]);
    expect(setup(tagged).problems[0]).toMatch(/still carries/);
  });

  it('rejects a malformed manifest', () => {
    expect(validateAssetManifest({ assets: 'none' }, tmpdir()).problems[0]).toMatch(/expected/);
  });
});

describe('approve:asset command', () => {
  let dir = '';
  afterEach(() => dir && rmSync(dir, { recursive: true, force: true }));
  const script = resolve(__dirname, '../scripts/approve-asset.mjs');
  const run = (args: string[]) => {
    try {
      return { code: 0, out: execFileSync(process.execPath, [script, ...args, '--root', dir], { encoding: 'utf8', stdio: 'pipe' }) };
    } catch (e) {
      const err = e as { status: number; stdout: string; stderr: string };
      return { code: err.status, out: err.stdout + err.stderr };
    }
  };
  const provenance = ['--kind', 'character-illustration', '--provenance', 'AI-assisted character illustration under the author’s direction'];
  const manifest = () => JSON.parse(readFileSync(join(dir, 'approved-assets.json'), 'utf8'));
  function setup(files: Record<string, Buffer>) {
    dir = mkdtempSync(join(tmpdir(), 'btr-approve-'));
    mkdirSync(join(dir, 'src/assets/seq'), { recursive: true });
    writeFileSync(join(dir, 'approved-assets.json'), JSON.stringify({ schema: 1, assets: [] }));
    for (const [name, buf] of Object.entries(files)) writeFileSync(join(dir, 'src/assets/seq', name), buf);
  }

  it('writes nothing without --i-approve', () => {
    setup({ 'a.png': png(10, 20), 'b.png': png(10, 21) });
    const r = run(['src/assets/seq/a.png', 'src/assets/seq/b.png', ...provenance]);
    expect(r.code).toBe(0);
    expect(r.out).toMatch(/Dry run: nothing written/);
    expect(manifest().assets).toHaveLength(0);
  });

  it('approves a sequence in one explicit command, one entry per file and hash', () => {
    setup({ 'a.png': png(10, 20), 'b.png': png(10, 21), 'c.png': png(10, 22) });
    const r = run(['src/assets/seq/a.png', 'src/assets/seq/b.png', 'src/assets/seq/c.png', ...provenance, '--i-approve']);
    expect(r.code).toBe(0);
    const assets = manifest().assets;
    expect(assets.map((a: { path: string }) => a.path)).toEqual(['src/assets/seq/a.png', 'src/assets/seq/b.png', 'src/assets/seq/c.png']);
    expect(new Set(assets.map((a: { sha256: string }) => a.sha256)).size).toBe(3);
    expect(validateAssetManifest(manifest(), dir).problems).toEqual([]);
  });

  it('records nothing if any file in the batch fails its checks', () => {
    const marker = Buffer.concat([Buffer.from([0, 0, 0, 4]), Buffer.from('tEXt'), Buffer.from('a=b\0'), Buffer.alloc(4)]);
    setup({ 'a.png': png(10, 20), 'b.png': png(10, 21, [marker]) });
    const r = run(['src/assets/seq/a.png', 'src/assets/seq/b.png', ...provenance, '--i-approve']);
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/b\.png still carries/);
    expect(manifest().assets).toHaveLength(0);
  });

  it('refuses identical files under two paths, and files outside the asset folders', () => {
    setup({ 'a.png': png(10, 20), 'copy.png': png(10, 20) });
    expect(run(['src/assets/seq/a.png', 'src/assets/seq/copy.png', ...provenance, '--i-approve']).code).toBe(1);
    expect(manifest().assets).toHaveLength(0);
    writeFileSync(join(dir, 'elsewhere.png'), png(10, 20));
    expect(run(['elsewhere.png', ...provenance, '--i-approve']).out).toMatch(/must be inside public\/ or src\/assets\//);
  });

  it('revokes several approvals at once', () => {
    setup({ 'a.png': png(10, 20), 'b.png': png(10, 21) });
    run(['src/assets/seq/a.png', 'src/assets/seq/b.png', ...provenance, '--i-approve']);
    expect(run(['src/assets/seq/a.png', 'src/assets/seq/b.png', '--revoke', '--i-approve']).code).toBe(0);
    expect(manifest().assets).toHaveLength(0);
    expect(existsSync(join(dir, 'approved-assets.json'))).toBe(true);
  });
});

/* ------------------------------------------------------------------ */
/* Audio (MP3): detection, strict parsing, tags, approval              */
/* ------------------------------------------------------------------ */

/** One MPEG-1 Layer III frame: 128 kbps, 44.1 kHz, joint stereo, no padding (417 bytes). */
function mp3Frame(fill = 0, rateBits = 0) {
  const f = Buffer.alloc(417, fill);
  f[0] = 0xff;
  f[1] = 0xfb;
  f[2] = 0x90 | (rateBits << 2);
  f[3] = 0x40;
  return f;
}
const mp3 = (frames: number, fill = 0) => Buffer.concat(Array.from({ length: frames }, () => mp3Frame(fill)));
function id3v2(text: string) {
  const body = Buffer.from(`TSSE\0\0\0${String.fromCharCode(text.length + 1)}\0\0\u0003${text}`, 'latin1');
  const head = Buffer.from([0x49, 0x44, 0x33, 4, 0, 0, 0, 0, 0, body.length]);
  return Buffer.concat([head, body]);
}

describe('audio detection and parsing', () => {
  it('recognises MP3 by its bytes (frame header or ID3 tag), without mistaking a JPEG for it', () => {
    expect(sniffMediaType(mp3(3))).toBe('audio/mpeg');
    expect(sniffMediaType(Buffer.concat([id3v2('encoder'), mp3(3)]))).toBe('audio/mpeg');
    expect(sniffMediaType(jpeg(10, 10, false))).toBe('image/jpeg');
  });

  it('reads sample rate, channels, frame count and duration from a clean stream', () => {
    expect(audioProperties(mp3(100))).toEqual({ sampleRate: 44100, channels: 2, frames: 100, durationSeconds: 2.612 });
  });

  it('refuses anything but a gap-free sequence of complete frames', () => {
    expect(audioProperties(mp3(10).subarray(0, 417 * 10 - 5))).toBeNull(); // truncated last frame
    expect(audioProperties(Buffer.concat([Buffer.from('junk'), mp3(10)]))).toBeNull(); // leading bytes
    expect(audioProperties(Buffer.concat([mp3(10), Buffer.from('trailing')]))).toBeNull(); // trailing bytes
    expect(audioProperties(Buffer.concat([mp3(5), mp3Frame(0, 1), mp3(5)]))).toBeNull(); // sample rate changes
    const free = mp3(4);
    free[2] = 0x00; // free-format bitrate
    expect(audioProperties(free)).toBeNull();
    expect(audioProperties(Buffer.concat([id3v2('encoder'), mp3(10)]))).toBeNull(); // a tag is not a frame
  });

  it('finds ID3v1, ID3v2, APE and Lyrics3 tags', () => {
    expect(audioMetadataProblems(mp3(4))).toEqual([]);
    expect(audioMetadataProblems(Buffer.concat([id3v2('encoder'), mp3(4)]))).toContain('an ID3v2 tag');
    const v1 = Buffer.alloc(128);
    v1.write('TAG', 0, 'latin1');
    expect(audioMetadataProblems(Buffer.concat([mp3(4), v1]))).toContain('an ID3v1 tag');
    expect(audioMetadataProblems(Buffer.concat([mp3(4), Buffer.from('APETAGEX')]))).toContain('an APE tag');
    expect(audioMetadataProblems(Buffer.concat([mp3(4), Buffer.from('LYRICSBEGIN')]))).toContain('a Lyrics3 tag');
  });

  it('treats an MP3 as binary even when its first bytes contain no NUL (fail-closed)', () => {
    const noNul = mp3(30, 0x55);
    expect(noNul.subarray(0, 8000).includes(0)).toBe(false);
    expect(isBinaryFile(noNul)).toBe(true);
    expect(isBinaryFile(Buffer.from('plain text, no NUL bytes'))).toBe(false);
  });

  it('hashes an embedded audio data URI as a binary payload that needs an approved hash', () => {
    const audio = mp3(3);
    const r = extractDataUris(`const a = "${uri('audio/mpeg', b64(audio))}";`);
    expect(r.binaries).toEqual([{ mediaType: 'audio/mpeg', sha256: sha256(audio), bytes: audio.length }]);
    expect(r.decoded).toEqual([]);
  });
});

describe('approved-assets manifest: audio', () => {
  let dir = '';
  afterEach(() => dir && rmSync(dir, { recursive: true, force: true }));
  function check(file: Buffer, overrides: Record<string, unknown> = {}) {
    dir = mkdtempSync(join(tmpdir(), 'btr-audio-'));
    mkdirSync(join(dir, 'src/assets/audio'), { recursive: true });
    writeFileSync(join(dir, 'src/assets/audio/loop.mp3'), file);
    const entry = {
      path: 'src/assets/audio/loop.mp3',
      sha256: sha256(file),
      bytes: file.length,
      mediaType: 'audio/mpeg',
      sampleRate: 44100,
      channels: 2,
      durationSeconds: 2.612,
      kind: 'ambient-music',
      provenance: 'AI-assisted procedural composition made for this section',
      approvedOn: '2026-12-07',
      approvedBy: 'owner',
      ...overrides,
    };
    return validateAssetManifest({ schema: 1, assets: [entry] }, dir);
  }

  it('accepts a clean, correctly approved MP3 and maps it by path and hash', () => {
    const r = check(mp3(100));
    expect(r.problems).toEqual([]);
    expect(r.byHash.size).toBe(1);
  });

  it('rejects tags, a changed format, missing audio fields and image fields in their place', () => {
    const tagged = Buffer.concat([id3v2('encoder'), mp3(100)]);
    expect(check(tagged).problems[0]).toMatch(/still carries an ID3v2 tag/);
    expect(check(mp3(100), { durationSeconds: 3 }).problems[0]).toMatch(/audio format differ.*durationSeconds/);
    expect(check(mp3(100), { channels: 1 }).problems[0]).toMatch(/channels/);
    expect(check(mp3(100), { sampleRate: undefined }).problems[0]).toMatch(/missing sampleRate/);
    expect(check(mp3(100), { sampleRate: undefined, channels: undefined, durationSeconds: undefined, width: 1, height: 1 }).problems[0]).toMatch(/missing sampleRate, channels, durationSeconds/);
    expect(check(Buffer.concat([mp3(100), Buffer.from('x')])).problems[0]).toMatch(/cannot be parsed as a clean audio\/mpeg file/);
  });

  it('still refuses media types outside the approvable list', () => {
    expect(check(mp3(100), { mediaType: 'audio/ogg' }).problems[0]).toMatch(/missing width, height|cannot be approved/);
  });
});

describe('approve:asset command: audio', () => {
  let dir = '';
  afterEach(() => dir && rmSync(dir, { recursive: true, force: true }));
  const script = resolve(__dirname, '../scripts/approve-asset.mjs');
  const run = (args: string[]) => {
    try {
      return { code: 0, out: execFileSync(process.execPath, [script, ...args, '--root', dir], { encoding: 'utf8', stdio: 'pipe' }) };
    } catch (e) {
      const err = e as { status: number; stdout: string; stderr: string };
      return { code: err.status, out: err.stdout + err.stderr };
    }
  };
  const meta = ['--kind', 'ambient-music', '--provenance', 'AI-assisted procedural composition made for this section'];
  function setup(files: Record<string, Buffer>) {
    dir = mkdtempSync(join(tmpdir(), 'btr-approve-audio-'));
    mkdirSync(join(dir, 'src/assets/audio'), { recursive: true });
    writeFileSync(join(dir, 'approved-assets.json'), JSON.stringify({ schema: 1, assets: [] }));
    for (const [name, buf] of Object.entries(files)) writeFileSync(join(dir, 'src/assets/audio', name), buf);
  }
  const manifest = () => JSON.parse(readFileSync(join(dir, 'approved-assets.json'), 'utf8'));

  it('records sample rate, channels and duration for a clean MP3, and the gate accepts the result', () => {
    setup({ 'loop.mp3': mp3(100) });
    const r = run(['src/assets/audio/loop.mp3', ...meta, '--i-approve']);
    expect(r.code).toBe(0);
    const [entry] = manifest().assets;
    expect(entry).toMatchObject({ mediaType: 'audio/mpeg', sampleRate: 44100, channels: 2, durationSeconds: 2.612, kind: 'ambient-music' });
    expect(entry.width).toBeUndefined();
    expect(validateAssetManifest(manifest(), dir).problems).toEqual([]);
  });

  it('refuses a tagged MP3, and a file that only pretends to be one', () => {
    setup({ 'tagged.mp3': Buffer.concat([id3v2('encoder'), mp3(100)]), 'fake.mp3': Buffer.concat([mp3(3), Buffer.from('not audio')]) });
    expect(run(['src/assets/audio/tagged.mp3', ...meta, '--i-approve']).out).toMatch(/still carries an ID3v2 tag/);
    expect(run(['src/assets/audio/fake.mp3', ...meta, '--i-approve']).out).toMatch(/not a clean sequence of MP3 audio frames/);
    expect(manifest().assets).toHaveLength(0);
  });

  it('approves images and audio together, all or nothing', () => {
    setup({ 'loop.mp3': mp3(100), 'tagged.mp3': Buffer.concat([id3v2('encoder'), mp3(100)]) });
    writeFileSync(join(dir, 'src/assets/audio/view.png'), png(10, 20));
    expect(run(['src/assets/audio/view.png', 'src/assets/audio/loop.mp3', 'src/assets/audio/tagged.mp3', ...meta, '--i-approve']).code).toBe(1);
    expect(manifest().assets).toHaveLength(0);
    expect(run(['src/assets/audio/view.png', 'src/assets/audio/loop.mp3', ...meta, '--i-approve']).code).toBe(0);
    expect(manifest().assets.map((a: { mediaType: string }) => a.mediaType)).toEqual(['image/png', 'audio/mpeg']);
  });
});

describe('shipped visual and audio assets', () => {
  const root = resolve(__dirname, '..');
  it('ships a clean, loop-ready MP3: no tags, a pure frame sequence, 44.1 kHz stereo, 72 s loop plus padding', () => {
    const buf = readFileSync(join(root, 'src/assets/audio/presence-threshold-a.mp3'));
    expect(sniffMediaType(buf)).toBe('audio/mpeg');
    expect(audioMetadataProblems(buf)).toEqual([]);
    const a = audioProperties(buf);
    expect(a).toMatchObject({ sampleRate: 44100, channels: 2 });
    // 72 s loop with about 1 s of padding on each side (plus the gapless Info frame).
    expect(a.durationSeconds).toBeGreaterThan(73.9);
    expect(a.durationSeconds).toBeLessThan(74.2);
  });

  it('ships 132 metadata-free 720x960 WebP frames', () => {
    const dirPath = join(root, 'src/assets/presence/frames');
    const names = readdirSync(dirPath).filter((n) => n.endsWith('.webp')).sort();
    expect(names).toHaveLength(132);
    for (const n of names) {
      const buf = readFileSync(join(dirPath, n));
      expect(sniffMediaType(buf)).toBe('image/webp');
      expect(imageDimensions(buf)).toEqual({ width: 720, height: 960 });
      expect(imageMetadataProblems(buf)).toEqual([]);
    }
  });
});
