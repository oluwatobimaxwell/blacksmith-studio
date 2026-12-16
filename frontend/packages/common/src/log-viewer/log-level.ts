import { isErrorLine } from './is-error-line'

export type LogLevel = 'error' | 'warn' | 'info'

const WARN = /\b(warn|warning|deprecated)\b/i

/** How a log line reads: something going wrong, a warning, or ordinary output. */
export function logLevel(text: string): LogLevel {
  if (isErrorLine(text)) return 'error'
  return WARN.test(text) ? 'warn' : 'info'
}
