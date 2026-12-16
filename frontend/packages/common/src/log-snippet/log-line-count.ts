import type { LogSnippet } from './log-snippet'

/** How many log lines snippets hold between them. */
export const logLineCount = (snippets: readonly LogSnippet[]): number =>
  snippets.reduce((sum, snippet) => sum + snippet.lines.length, 0)
