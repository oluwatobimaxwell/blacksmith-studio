import { Box } from '@chakra-ui/react'
import type { WorkStep } from '../utils/work-steps'
import { ActivityLine } from './activity-line'
import { ActivityLogHeader } from './activity-log-header'
import { useScrollToLatest } from './use-scroll-to-latest'

interface Props {
  steps: WorkStep[]
  /** What the box is called. "Activity" everywhere so far; a surface
   *  with something more specific to say can say it. */
  title?: string
  /** Whether the work is still going: a live dot, and a spinner on the newest step. */
  isLive?: boolean
  /** How tall it may grow before it scrolls. For a surface listing
   *  several jobs, which can spare only so much each. */
  maxHeight?: string
  /** Take the whole of the parent instead, for a panel that owns its
   *  pane. Preferred over guessing a height in `calc`: the chrome
   *  above it is not this component's to know, and a guess is wrong
   *  the moment somebody adds a line to it. */
  fill?: boolean
}

/**
 * What a piece of agent work is actually doing, line by line.
 *
 * Whatever sits above this says work is happening and how long it has
 * been happening for. It cannot say whether the agent is three files
 * into a careful read or stuck on a container that never came up —
 * and those look identical from the outside for minutes at a time.
 * This is the difference: the files being opened, the searches being
 * run, the sandbox coming up, as they happen.
 *
 * Shared by the review drawer and the run studio, which watch
 * different flows and want the same thing from them. Nothing here
 * knows which it is showing.
 *
 * Capped in height and scrolled rather than allowed to grow: a
 * surface may be listing several of these, and one long job must not
 * push the others off the screen.
 */
export function ActivityLog({ steps, title = 'Activity', isLive = false, maxHeight = '220px', fill = false }: Props) {
  const scroller = useScrollToLatest(steps.length)
  const scrolls = fill || maxHeight !== 'none'

  if (steps.length === 0) return null

  return (
    <Box {...(fill && { flex: 1, minH: 0, display: 'flex', flexDirection: 'column' })}>
      <ActivityLogHeader title={title} count={steps.length} isLive={isLive} />
      <Box
        ref={scroller}
        {...(fill ? { flex: 1, minH: 0 } : { maxH: maxHeight })}
        overflowY="auto"
        // The drawer is narrow; a long path wraps rather than
        // dragging a horizontal scrollbar across every row.
        overflowX="hidden"
        // Earlier steps fade out under the header rather than being cut off by it.
        sx={scrolls ? { maskImage: 'linear-gradient(to bottom, transparent 0, black 12px)' } : undefined}
      >
        {steps.map((step, index) => (
          <ActivityLine
            key={`${step.seq}-${index}`}
            line={step.line}
            isLatest={index === steps.length - 1}
            isLive={isLive}
            hasNext={index < steps.length - 1}
          />
        ))}
      </Box>
    </Box>
  )
}
