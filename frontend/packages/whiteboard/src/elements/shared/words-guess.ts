import { LINE_HEIGHT } from './text-sizes'

/** About how much room words take before they are drawn: half their size a letter, and a line for each line, wrapped
 *  at `wrap` when given. The drawn words wrap and grow their box; this is only for placing. */
export function wordsGuess(text: string, size: number, wrap?: number) {
  const letter = size * 0.5
  const lines = text.split('\n').flatMap((line) => {
    const width = Math.max(1, line.length) * letter
    return wrap ? Array.from({ length: Math.max(1, Math.ceil(width / wrap)) }, () => Math.min(width, wrap)) : [width]
  })
  return { w: Math.ceil(Math.max(...lines)), h: Math.ceil(lines.length * size * LINE_HEIGHT) }
}
