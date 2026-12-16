import type { CodeViewerLanguage } from '@blacksmith/ui-kit'
import { baseNameOf, extensionOf, fileNameOf } from './file-name'

/**
 * Which highlighter a file gets, from its name.
 *
 * `toCodeViewerLanguage` in the kit maps markdown fence names — the
 * word somebody typed after three backticks — which is a different
 * question from what a file on disk is. Several coincide (`ts`,
 * `json`), enough to look like it would work and not enough to rely
 * on: `.tsx`, `.py` and `.yml` all fall through it to plain.
 *
 * Anything unmapped renders as plain text rather than guessing, which
 * is legible and never wrong.
 */
const BY_EXTENSION: Record<string, CodeViewerLanguage> = {
  ts: 'typescript',
  mts: 'typescript',
  cts: 'typescript',
  tsx: 'tsx',
  js: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  jsx: 'jsx',

  py: 'python',
  rb: 'ruby',
  php: 'php',
  go: 'go',
  rs: 'rust',
  java: 'java',
  kt: 'kotlin',
  kts: 'kotlin',
  swift: 'swift',
  c: 'c',
  h: 'c',
  cpp: 'cpp',
  cc: 'cpp',
  hpp: 'cpp',

  html: 'html',
  htm: 'html',
  xml: 'html',
  svg: 'html',
  vue: 'html',
  css: 'css',
  scss: 'scss',
  sass: 'scss',
  less: 'less',

  json: 'json',
  jsonc: 'json',
  md: 'markdown',
  mdx: 'markdown',
  yml: 'yaml',
  yaml: 'yaml',
  toml: 'toml',
  ini: 'ini',
  cfg: 'ini',
  conf: 'nginx',

  sql: 'sql',
  graphql: 'graphql',
  gql: 'graphql',

  sh: 'bash',
  bash: 'bash',
  zsh: 'bash',

  diff: 'diff',
  patch: 'diff',
}

/** Files with no extension that are still worth highlighting. */
const BY_NAME: Record<string, CodeViewerLanguage> = {
  dockerfile: 'docker',
  '.dockerignore': 'bash',
  makefile: 'makefile',
  procfile: 'bash',
  '.env': 'bash',
  '.gitignore': 'bash',
  '.gitattributes': 'bash',
  gemfile: 'ruby',
  rakefile: 'ruby',
}

export function languageForPath(path: string): CodeViewerLanguage {
  // `.env.local` and `Dockerfile.dev` are the same kind of file as
  // the ones they are named after, which is what `baseNameOf` is
  // for. Shared with `iconForPath` so the two cannot disagree about
  // what a file is.
  return BY_NAME[fileNameOf(path)] ?? BY_NAME[baseNameOf(path)] ?? BY_EXTENSION[extensionOf(path)] ?? 'plain'
}
