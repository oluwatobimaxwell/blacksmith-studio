import { tokenAt } from '@blacksmith/ui-kit/theme'
import type { LogLevel } from './log-level'
import type { LogTokenKind } from './log-tokens'

/** Each part of a line's colour on the log's dark ground: the text in one calm grey, the build step's prefix quieter
 *  still, and colour kept for what carries meaning (a level, a request's method and status, an address). */
export const LOG_TOKEN_COLORS: Record<LogTokenKind, string> = {
  step: 'slate.500',
  'level-error': 'red.300',
  'level-warn': 'yellow.200',
  'level-info': 'blue.200',
  'level-debug': 'slate.500',
  method: 'purple.200',
  'status-ok': 'green.300',
  'status-redirect': 'cyan.200',
  'status-client': 'orange.200',
  'status-server': 'red.300',
  url: 'blue.200',
  plain: 'slate.300',
}

const SERVICE_COLORS = [
  'cyan.300',
  'purple.300',
  'orange.300',
  'pink.300',
  'teal.300',
  'yellow.300',
  'blue.300',
  'green.300',
]

/** A colour for each service, the same one wherever its lines show, by its place among them. */
export function serviceColor(service: string, services: readonly string[]): string {
  const index = services.indexOf(service)
  return index < 0 ? 'slate.400' : (SERVICE_COLORS[index % SERVICE_COLORS.length] ?? 'slate.400')
}

const tint = (color: string) => tokenAt(color, 10)

/** How a line of each level is marked: errors and warnings tinted, with a stripe at their edge. */
export const LOG_LEVEL_LOOKS: Record<LogLevel, { bg?: string; edge?: string }> = {
  error: { bg: tint('red.400'), edge: 'red.400' },
  warn: { bg: tint('yellow.400'), edge: 'yellow.400' },
  info: {},
}
