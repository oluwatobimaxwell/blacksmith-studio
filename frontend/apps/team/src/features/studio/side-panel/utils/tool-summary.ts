import { formatList } from '@blacksmith/common'
import { formatDuration } from '@/shared/utils'
import type { ToolStep } from '../../conversation/utils/timeline-types'

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

/** The work in one line: "Read 6 files, 2 searches, ran 1 command, changed 2 files". */
export function toolSummary(steps: readonly ToolStep[]): string {
  const count = (kind: ToolStep['kind']) => steps.filter((step) => step.kind === kind).length
  const read = new Set(steps.filter((step) => step.kind === 'read').map((step) => step.target?.full ?? step.line)).size
  const changed = changedFiles(steps).length
  const parts = [
    count('setup') && 'prepared the workspace',
    read && `read ${plural(read, 'file', 'files')}`,
    count('search') && plural(count('search'), 'search', 'searches'),
    count('command') && `ran ${plural(count('command'), 'command', 'commands')}`,
    changed && `changed ${plural(changed, 'file', 'files')}`,
    connectorsUsed(steps),
    count('tool') && `used ${plural(count('tool'), 'tool', 'tools')}`,
  ].filter(Boolean) as string[]
  const text = parts.join(', ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** How long a run of steps took, first to last, or null when they were not timed. */
export function toolSpan(steps: readonly ToolStep[]): string | null {
  const first = steps[0]?.at
  const last = steps[steps.length - 1]?.at
  if (!first || !last) return null
  const seconds = Math.round((Date.parse(last) - Date.parse(first)) / 1000)
  return seconds > 0 ? formatDuration(seconds) : null
}

/** Something a change was made to that reads as a file: a dot or a slash in it. Steps kept before
 *  changes were read by their path can name an argument instead, like `False`. */
const LOOKS_LIKE_A_FILE = /[./]/

/** A step that changed a file it names, and so has a diff to open. */
export function isFileChange(step: ToolStep): boolean {
  const path = step.target?.full
  return step.kind === 'change' && !!path && LOOKS_LIKE_A_FILE.test(path)
}

/** A command or a connector's call whose output was kept, and so has it to open. Commands kept before output was
 *  have no tool call to find it by. */
export function hasOutput(step: ToolStep): boolean {
  return (step.kind === 'command' || step.kind === 'connector') && Boolean(step.ref)
}

/** "used DeepWiki and Linear": the connectors the work called, each once, or '' for none. */
function connectorsUsed(steps: readonly ToolStep[]): string {
  const names = [...new Set(steps.flatMap((step) => (step.connector ? [step.connector.name] : [])))]
  return names.length ? `used ${formatList(names)}` : ''
}

/** Each file the work changed, once, in the order it was first touched. */
function changedFiles(steps: readonly ToolStep[]): ToolStep[] {
  const seen = new Set<string>()
  return steps.filter((step) => {
    const path = step.target?.full
    if (!path || !isFileChange(step) || seen.has(path)) return false
    seen.add(path)
    return true
  })
}
