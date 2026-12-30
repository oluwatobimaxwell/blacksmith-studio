import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Flex, IconButton } from '@ui-kit/atoms'
import { PageDots } from '@ui-kit/molecules'
import { nudge } from './utils/nudge'

interface ShowcaseNavProps {
  count: number
  index: number
  onPrev: () => void
  onNext: () => void
  onSelect: (index: number) => void
  /** How long the current scene stays, which its dot fills across; none while it is held. */
  progressMs?: number
}

/** Back, where you are, and on: the panel’s scenes, a dot each. */
export function ShowcaseNav({ count, index, onPrev, onNext, onSelect, progressMs }: ShowcaseNavProps) {
  if (count < 2) return null
  return (
    <Flex align="center" gap="sm">
      <IconButton
        aria-label="Previous screenshot"
        icon={<ChevronLeft size={16} />}
        variant="ghost"
        size="xs"
        borderRadius="full"
        onClick={onPrev}
        sx={nudge('-2px')}
      />
      <PageDots count={count} currentIndex={index} onSelect={onSelect} itemLabel="screenshot" progressMs={progressMs} />
      <IconButton
        aria-label="Next screenshot"
        icon={<ChevronRight size={16} />}
        variant="ghost"
        size="xs"
        borderRadius="full"
        onClick={onNext}
        sx={nudge('2px')}
      />
    </Flex>
  )
}
