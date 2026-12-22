import type { ReactNode } from 'react'
import { Box, Flex } from '@chakra-ui/react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { StepButton, Text } from '@blacksmith/ui-kit'
import { useDragToPan } from '../hooks/use-drag-to-pan'
import { useScrollAffordance } from '../hooks/use-scroll-affordance'
import { EdgeFade } from './edge-fade'
import { describeHiddenLanes } from './utils/describe-hidden-lanes'
import { LaneProgress } from './lane-progress'

interface LaneScrollerProps {
  /** Lane labels in track order, so the caption can name the columns
   *  that are off-screen instead of saying "there is more". */
  laneLabels?: string[]
  /** What the track is, said to a screen reader. */
  label?: string
  /** Over a row of cards rather than a board, as Claude heads its recent artifacts: the heading, with the arrows at
   *  its end and no caption. */
  heading?: ReactNode
  children: ReactNode
}

/**
 * Board navigation for a track that overflows its column.
 *
 * Five lanes never fit, and nothing said so: the app hides native
 * scrollbars globally (`ui-kit/theme/styles.ts`, a deliberate house
 * decision), so an overflowing region gives no sign that it
 * overflows. Anyone who does not already know the board scrolls will
 * not find out by accident.
 *
 * The controls sit *above* the board, which is the point — a control
 * you only discover after scrolling cannot be the thing that teaches
 * you to scroll. Beside them, a caption naming the columns currently
 * out of view, and at the end of the row a hairline showing how far
 * along the track you are.
 *
 * The track itself is focusable and labelled, so arrow keys scroll it
 * natively; the buttons are a second path, not the only one. Swiping,
 * shift-scroll, and dragging a card across the boundary all still
 * work — this adds a way in and removes nothing. With a mouse, the
 * track's empty space can be grabbed and dragged sideways too.
 */
export function LaneScroller({ laneLabels = [], label = 'Board columns', heading, children }: LaneScrollerProps) {
  const { ref, canScrollLeft, canScrollRight, scrollBy } = useScrollAffordance()
  const { isPanning } = useDragToPan(ref)
  const isScrollable = canScrollLeft || canScrollRight

  return (
    <Box>
      {(isScrollable || heading) && (
        <Flex align="center" gap="md" pb={heading ? 'sm' : 'md'}>
          {heading && (
            <Box flex={1} minW={0}>
              {heading}
            </Box>
          )}
          <Flex align="center" gap="xs" flexShrink={0} display={isScrollable ? 'flex' : 'none'}>
            <StepButton
              label={heading ? 'Show earlier' : 'Show earlier columns'}
              icon={<ChevronLeft size={16} aria-hidden />}
              onClick={() => scrollBy(-1)}
              isDisabled={!canScrollLeft}
            />
            <StepButton
              label={heading ? 'Show later' : 'Show later columns'}
              icon={<ChevronRight size={16} aria-hidden />}
              onClick={() => scrollBy(1)}
              isDisabled={!canScrollRight}
            />
          </Flex>

          {!heading && (
            <>
              <Text as="span" fontSize="13px" color="ink.muted" noOfLines={1}>
                {describeHiddenLanes(laneLabels, canScrollLeft, canScrollRight)}
              </Text>
              <LaneProgress trackRef={ref} />
            </>
          )}
        </Flex>
      )}

      <Box position="relative">
        <Box
          ref={ref}
          // Focusable and named: with the scrollbar gone, this is what
          // gives a keyboard user the region and its arrow keys. The
          // buttons above unmount when the track stops overflowing, so
          // they cannot be the only route in.
          tabIndex={0}
          role="group"
          aria-label={label}
          display="flex"
          gap={heading ? 'sm' : '16px'}
          alignItems="stretch"
          flexWrap="nowrap"
          overflowX="auto"
          cursor={isPanning ? 'grabbing' : isScrollable ? 'grab' : undefined}
          userSelect={isPanning ? 'none' : undefined}
          pb="xs"
          sx={{
            // `proximity`, not `mandatory`. Mandatory snapping treats
            // every programmatic scroll as a gesture to correct, which
            // fought the buttons; proximity still parks a swipe neatly
            // on a lane edge without overriding a deliberate jump.
            scrollSnapType: 'x proximity',
          }}
          _focusVisible={{
            outline: '2px solid',
            outlineColor: 'accent',
            outlineOffset: '4px',
            borderRadius: 'sm',
          }}
        >
          {children}
        </Box>

        {/* The board keeps 8px under its lanes; fading it would put a
            soft band across empty space. */}
        <EdgeFade side="left" show={canScrollLeft} bottom="8px" />
        <EdgeFade side="right" show={canScrollRight} bottom="8px" />
      </Box>
    </Box>
  )
}
