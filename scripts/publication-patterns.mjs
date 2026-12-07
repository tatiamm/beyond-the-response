/**
 * Generic patterns that must never appear in the published repository or build.
 *
 * Shared by the development test (tests/privacy.test.ts) and the mandatory publication gate
 * (scripts/verify-publication.mjs). Research-specific private terms are deliberately not listed
 * here, and neither are product, provider or model names: a public file must not spell out what
 * it protects. They live in an owner-held file outside the repository, passed to the gate
 * through BTR_PRIVATE_TERMS.
 *
 * Each entry: [label, pattern, scope]. Scope "all" covers source, documents and the build;
 * "authored" skips built bundles, whose base64 font data can contain any character sequence.
 */
export const genericPatterns = [
  ['absolute filesystem path', /\/home\/|\/Users\/|\/root\/|\/tmp\/|C:\\\\/, 'all'],
  ['API key or token marker', /api[_-]?key|sk-[A-Za-z0-9]{8,}|bearer\s+[A-Za-z0-9]|ghp_[A-Za-z0-9]{8,}|xox[bp]-/i, 'all'],
  ['email address', /[\w.+-]+@[\w-]+\.[a-z]{2,}/i, 'all'],
  ['git commit hash', /\b[0-9a-f]{40}\b/, 'all'],
  ['network call', /\bfetch\(|XMLHttpRequest|sendBeacon|new WebSocket|new EventSource/, 'all'],
  ['analytics', /google-analytics|googletagmanager|gtag\(|plausible|segment\.com|mixpanel|hotjar/i, 'all'],
  ['storage of visitor data', /localStorage|sessionStorage|document\.cookie|indexedDB/, 'all'],
  ['assistant session identifier', /\/code\/session_|session_[0-9A-Za-z]{12,}/i, 'all'],
  ['private document host', /drive\.google|docs\.google|dropbox\.com\/s\//i, 'all'],
  ['pull request number', /\bPR\s*#\s*\d/i, 'all'],
  ['environment file reference', /\.env\.local|process\.env\.[A-Z_]*(KEY|TOKEN|SECRET)/, 'all'],
  ['source map reference', /sourceMappingURL=/, 'all'],
];

/** Paths that must never be part of the public repository, whatever they contain. */
export const forbiddenPathPatterns = [
  ['environment file', /(^|\/)\.env(\.|$)/],
  ['local settings file', /\.local$/],
  ['source map', /\.map$/],
  ['archive', /\.(zip|tar|tgz|gz|7z|rar)$/i],
  ['private review or handoff document', /readiness|evidence-verification|handoff|private|disclosure-decision/i],
  ['change report from a review round', /^CHANGES-v[\d.]+\.md$/i],
  ['git metadata', /(^|\/)\.git(\/|$)/],
];

/**
 * Binary files allowed in the public tree, by SHA-256. These are the unmodified Latin subsets
 * from @fontsource 5.3.0 (SIL Open Font License 1.1). Anything else binary fails the gate.
 */
export const allowedBinaries = {
  '08949f728dc52d528e69b1667d15c89a5686a4ee9a296ff90983985f99c380f7': 'IBM Plex Mono 400 (Latin)',
  '01d285447409c8a588692162439a038b8cbd7871309ee20267b0d2d91c6e8e22': 'IBM Plex Mono 500 (Latin)',
  '3100e775e8616cd2611beecfa23a4263d7037586789b43f035236a2e6fbd4c62': 'Inter variable (Latin)',
  '48bc8861b9b2ca9300747cad4fd6a3b4ac3028d364df00bd1b72097baa75e509': 'Newsreader variable italic (Latin)',
  '62981321d9a3cc7a61a73792729043703fd6112da86e8ec848bb57f088578757': 'Newsreader variable (Latin)',
};
