import { useLayoutEffect, useState, type ReactNode } from 'react'
import { Box, Portal } from '@chakra-ui/react'
import { Button } from '../../atoms/button'
import { Flex } from '../../atoms/flex'
import { Surface } from '../../atoms/surface'
import { Text } from '../../atoms/text'
import { placeMark, MARK_GAP, type CoachMarkSide } from './place-mark'
import { useAnchorRect } from '../../hooks/use-anchor-rect'

export interface CoachMarkProps {
  /** The element this is about. `null` renders nothing, which is how
   *  a step whose target is not on this screen disappears rather than
   *  pointing at the corner. */
  anchorEl: HTMLElement | null
  isOpen: boolean
  title: string
  body: ReactNode
  /** Which side to try first. Flipped when it does not fit. */
  side?: CoachMarkSide
  /** `1 of 3`. Omitted for a hint that is not part of anything. */
  step?: { index: number; total: number }
  primaryLabel?: string
  onPrimary?: () => void
  /** Each rendered only when given, so a one-off hint has one button
   *  and the first step of a tour has no Back to press. */
  onBack?: () => void
  onSkip?: () => void
}

const WIDTH = 296

/**
 * A card pinned to something on the page, with the page still live
 * underneath it.
 *
 * No dimming overlay, on purpose. An overlay is the reason most
 * product tours have to be dismissed before you can do the thing they
 * just described, and in an app with panes and dark mode it is a
 * second surface to keep in step for no gain. What is left is a ring
 * around the target and a card beside it.
 *
 * It knows nothing about tours. Give it an element, a title and a
 * body and it is a single hint; add `step` and a primary label and it
 * is one page of something longer. The sequence lives in whatever
 * renders it.
 *
 * Positioned from the anchor's own rectangle rather than through a
 * trigger it wraps, so the target can be any element anywhere —
 * including one this component's owner does not render.
 */
export function CoachMark({
  anchorEl,
  isOpen,
  title,
  body,
  side = 'bottom',
  step,
  primaryLabel = 'Next',
  onPrimary,
  onBack,
  onSkip,
}: CoachMarkProps) {
  const rect = useAnchorRect(anchorEl, isOpen)
  // A callback ref rather than `useRef`, because the measurement has
  // to run when the card *appears*. It does not appear on the render
  // that opens the step: the anchor's rectangle arrives a beat later,
  // and until it does this returns null. An effect keyed on the step
  // never fired again after that, so the card was placed from a
  // height of zero — which fits anywhere, so it never flipped, and a
  // step near the foot of the screen put its buttons below the fold.
  const [card, setCard] = useState<HTMLDivElement | null>(null)
  const [size, setSize] = useState<{ width: number; height: number } | null>(null)

  // Measured rather than assumed: the body is free text, so the card
  // is two lines tall or six, and which side it fits on depends on
  // which. Layout effect so the correction lands before paint.
  useLayoutEffect(() => {
    if (!card) return

    const measure = () => {
      const box = card.getBoundingClientRect()
      setSize((previous) =>
        previous?.width === box.width && previous?.height === box.height
          ? previous
          : { width: box.width, height: box.height },
      )
    }

    measure()
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    observer?.observe(card)
    return () => observer?.disconnect()
  }, [card])

  if (!isOpen || !rect) return null

  const placement = placeMark({
    anchor: rect,
    mark: size ?? { width: WIDTH, height: 0 },
    viewport: { width: window.innerWidth, height: window.innerHeight },
    preferred: side,
  })

  return (
    <Portal>
      <Box
        position="fixed"
        top={`${rect.top - 4}px`}
        left={`${rect.left - 4}px`}
        w={`${rect.width + 8}px`}
        h={`${rect.height + 8}px`}
        borderRadius="md"
        borderWidth="2px"
        borderColor="brand"
        // The page underneath stays usable, so the ring must not be
        // the thing that swallows the click.
        pointerEvents="none"
        zIndex="popover"
        transition="top 120ms ease, left 120ms ease"
      />
      <Surface
        ref={setCard}
        tone="paper"
        size="lg"
        boxShadow="lg"
        role="dialog"
        aria-label={title}
        position="fixed"
        // Hidden for the one frame it takes to measure, rather than
        // drawn where an unmeasured card would land and then moved.
        visibility={size ? 'visible' : 'hidden'}
        top={`${placement.top}px`}
        left={`${placement.left}px`}
        w={`${WIDTH}px`}
        maxW={`calc(100vw - ${MARK_GAP * 2}px)`}
        zIndex="popover"
      >
        <Flex direction="column" gap="sm">
          <Text fontSize="14px" fontWeight={600} color="ink">
            {title}
          </Text>
          <Text fontSize="13px" color="ink.muted" lineHeight="1.6">
            {body}
          </Text>
          {/* Where you are and the way out on the left, the way
              through on the right. Three buttons in one group at this
              width reads as three equal choices, and leaving is not
              one of the two somebody is deciding between. */}
          <Flex align="center" justify="space-between" gap="sm" mt="sm">
            <Flex align="center" gap="sm" minW={0}>
              {step && (
                <Text fontSize="11.5px" color="ink.faint" whiteSpace="nowrap">
                  {step.index + 1} of {step.total}
                </Text>
              )}
              {onSkip && (
                <Button variant="ghost" size="sm" px="xs" color="ink.faint" onClick={onSkip}>
                  Skip
                </Button>
              )}
            </Flex>
            <Flex gap="xs">
              {onBack && (
                <Button variant="ghost" size="sm" onClick={onBack}>
                  Back
                </Button>
              )}
              <Button variant="primary" size="sm" onClick={onPrimary}>
                {primaryLabel}
              </Button>
            </Flex>
          </Flex>
        </Flex>
      </Surface>
    </Portal>
  )
}
