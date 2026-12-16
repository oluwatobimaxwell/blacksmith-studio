import pluralize from 'pluralize'

const MARK = '⁣skipped:'

/** The line put where lines were let go before they were read, saying how many. */
export function skippedLine(count: number): string {
  return `${MARK}${count}`
}

/** How many lines a skipped line stands for, or null for any other line. */
export function skippedCount(text: string): number | null {
  return text.startsWith(MARK) ? Number(text.slice(MARK.length)) : null
}

/** What a skipped line says. */
export function skippedLabel(count: number): string {
  return `${pluralize('line', count, true)} skipped: they came faster than they were read`
}
