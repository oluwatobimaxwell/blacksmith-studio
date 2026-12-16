import { useEffect } from 'react'
import { CoachMark } from '@blacksmith/ui-kit'
import type { ActiveTour } from './tour-context'
import { useAnchorElement } from './use-anchor-element'

interface TourHostProps {
  active: ActiveTour | null
  onNext: () => void
  onBack: () => void
  onSkip: () => void
  /** Called when the step's element never turns up. The provider
   *  decides where to go, because it is the one that knows which way
   *  the reader was travelling. */
  onAnchorMissing: () => void
}

/**
 * Draws the step that is current, wherever its element turns out to
 * be.
 *
 * Mounted once by the provider rather than at each anchor, so a step
 * can point at something rendered by a page that has never heard of
 * tours.
 *
 * A step whose element never appears moves on rather than waiting.
 * That is what makes a tour survive an app that keeps moving: a
 * control behind a feature flag, an empty list with no first row, a
 * pane somebody has collapsed. The reader sees a shorter tour instead
 * of a card pointing at the corner of the screen.
 */
export function TourHost({ active, onNext, onBack, onSkip, onAnchorMissing }: TourHostProps) {
  const search = useAnchorElement(active?.step.anchor ?? null, !!active)

  useEffect(() => {
    if (search.state === 'missing') onAnchorMissing()
  }, [search.state, onAnchorMissing])

  if (!active || search.state !== 'found') return null

  const isLast = active.stepIndex === active.total - 1

  return (
    <CoachMark
      anchorEl={search.element}
      isOpen
      title={active.step.title}
      body={active.step.body}
      side={active.step.side}
      step={{ index: active.stepIndex, total: active.total }}
      primaryLabel={isLast ? 'Done' : 'Next'}
      onPrimary={onNext}
      // Nothing behind the first step, so no control for it.
      onBack={active.canGoBack ? onBack : undefined}
      // No skip on the last step: "Done" and "Skip" side by side at
      // the end are two buttons for one outcome.
      onSkip={isLast ? undefined : onSkip}
    />
  )
}
