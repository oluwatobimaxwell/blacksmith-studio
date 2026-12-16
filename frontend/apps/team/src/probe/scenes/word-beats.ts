import type { Beat } from './play'

/** How long a word takes to appear as a teammate writes. */
const WORD_MS = 50

/** A teammate writing `text` a word at a time: `show` is given it as far as it has got. */
export function wordBeats(text: string, show: (soFar: string) => void): Beat[] {
  const words = text.split(' ')
  return words.map((_, index): Beat => [WORD_MS, () => show(words.slice(0, index + 1).join(' '))])
}
