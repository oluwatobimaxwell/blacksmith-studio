import type { LiveDotIntent } from '@blacksmith/ui-kit'

/** What a service row says at its end: for how long it has run while all is well, its dot already saying so;
 *  otherwise the word for what is wrong, then the detail. */
export function serviceEndLine(shown: { label: string; detail: string }, dot: LiveDotIntent): string {
  if (dot === 'success' && shown.detail) return shown.detail
  return [shown.label, shown.detail].filter(Boolean).join(' · ')
}
