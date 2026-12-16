import type { CodeViewerLanguage } from '../../code-viewer'

/** The viewer's languages as Monaco names them. Ones Monaco has no grammar for are plain text. */
const MONACO_LANGUAGE: Partial<Record<CodeViewerLanguage, string>> = {
  jsx: 'javascript',
  tsx: 'typescript',
  bash: 'shell',
  docker: 'dockerfile',
  toml: 'ini',
  plain: 'plaintext',
  makefile: 'plaintext',
  nginx: 'plaintext',
  diff: 'plaintext',
}

export function monacoLanguage(language: CodeViewerLanguage = 'plain'): string {
  return MONACO_LANGUAGE[language] ?? language
}
