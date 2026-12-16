/** How a line of a command's output reads at a glance. */
export type LogTone = 'error' | 'warning' | 'success' | 'plain'

const ERROR = /\b(FAIL(ED|URE)?|ERROR|Error|error:|Traceback|Exception|npm ERR!)|✗|✕|×|\b[1-9]\d* (failed|errors?)\b/
const WARNING = /\b(WARN(ING)?|[Ww]arning:|deprecated)\b/
const SUCCESS = /\b(PASS(ED)?|passed|Successfully|OK)\b|✓|✔/

/** Failures first: "3 passed, 1 failed" is a failure. */
export function logLineTone(line: string): LogTone {
  if (ERROR.test(line)) return 'error'
  if (WARNING.test(line)) return 'warning'
  if (SUCCESS.test(line)) return 'success'
  return 'plain'
}
