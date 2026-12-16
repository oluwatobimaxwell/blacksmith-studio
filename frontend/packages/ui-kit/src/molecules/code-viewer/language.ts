import type { CodeViewerLanguage } from './code-viewer'

/**
 * Fence aliases → the languages the viewer highlights. Markdown fences
 * are written by hand (and by models), so the same language arrives
 * spelled several ways — `ts`, `typescript`, `sh`, `bash`, `zsh`.
 */
const ALIASES: Record<string, CodeViewerLanguage> = {
  js: 'javascript',
  javascript: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  node: 'javascript',
  ts: 'typescript',
  typescript: 'typescript',
  jsx: 'jsx',
  tsx: 'tsx',
  json: 'json',
  jsonc: 'json',
  md: 'markdown',
  markdown: 'markdown',
  py: 'python',
  python: 'python',
  sh: 'bash',
  bash: 'bash',
  shell: 'bash',
  zsh: 'bash',
  console: 'bash',
  sql: 'sql',
  yml: 'yaml',
  yaml: 'yaml',
  diff: 'diff',
  patch: 'diff',
  html: 'html',
  htm: 'html',
  xml: 'html',
  svg: 'html',
  css: 'css',
  scss: 'scss',
  sass: 'scss',
  less: 'less',
  toml: 'toml',
  ini: 'ini',
  cfg: 'ini',
  conf: 'ini',
  env: 'bash',
  rb: 'ruby',
  ruby: 'ruby',
  php: 'php',
  go: 'go',
  golang: 'go',
  rs: 'rust',
  rust: 'rust',
  java: 'java',
  kt: 'kotlin',
  kotlin: 'kotlin',
  swift: 'swift',
  c: 'c',
  cpp: 'cpp',
  'c++': 'cpp',
  graphql: 'graphql',
  gql: 'graphql',
  docker: 'docker',
  dockerfile: 'docker',
  make: 'makefile',
  makefile: 'makefile',
  nginx: 'nginx',
}

/**
 * Anything unrecognised falls back to `plain` — monospaced, unhighlighted,
 * still readable. A language we don't tokenise is not a reason to refuse
 * to show the code.
 */
export function toCodeViewerLanguage(raw: string | undefined | null): CodeViewerLanguage {
  const key = (raw ?? '').trim().toLowerCase()
  return ALIASES[key] ?? 'plain'
}
