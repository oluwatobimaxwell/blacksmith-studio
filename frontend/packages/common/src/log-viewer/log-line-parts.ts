/** Docker starts a line with the container it came from, "web-1  | …", then, asked for them, an ISO time. */
const CONTAINER = /^([\w.-]+)\s+\|\s?/
const TIME = /^(\d{4}-\d{2}-\d{2}T(\d{2}:\d{2}:\d{2})(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2}))\s/

export interface LogLineParts {
  /** The container that printed it: "web-1". */
  container: string
  /** When, as hours, minutes and seconds: "18:12:03". */
  time: string
  /** What it printed. */
  message: string
}

/** A log line taken apart: the container that printed it and when, when it says, and what it printed. */
export function logLineParts(text: string): LogLineParts {
  const container = CONTAINER.exec(text)
  const rest = container ? text.slice(container[0].length) : text
  const time = TIME.exec(rest)
  return {
    container: container?.[1] ?? '',
    time: time?.[2] ?? '',
    message: time ? rest.slice(time[0].length) : rest,
  }
}
