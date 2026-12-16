import { isErrorLine } from '../../../../log-viewer/is-error-line'

/** The log's last few lines that read as errors: what to quote beside why a deploy failed. */
export function errorLines(lines: string[], most = 4): string[] {
  return lines.filter(isErrorLine).slice(-most)
}
