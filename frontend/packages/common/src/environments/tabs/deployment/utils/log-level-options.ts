import type { LogLevelFilter } from '../hooks/use-log-search'

/** The level filter's choices: every line, warnings and errors, or errors alone, with how many read each way. */
export function logLevelOptions(counts: {
  warn: number
  error: number
}): { value: LogLevelFilter; label: string; count?: number }[] {
  return [
    { value: 'all', label: 'All' },
    { value: 'warn', label: 'Warnings', count: counts.warn + counts.error },
    { value: 'error', label: 'Errors', count: counts.error },
  ]
}
