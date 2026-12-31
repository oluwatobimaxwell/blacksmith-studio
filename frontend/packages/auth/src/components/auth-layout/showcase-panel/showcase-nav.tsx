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
  /** What each dot stands for, in the buttons' and dots' labels. */
  itemLabel?: string
}

/** Back, where you are, and on: the panel’s scenes or stories, a dot each. */
export function ShowcaseNav({
  count,
  index,
  onPrev,
  onNext,
  onSelect,
  progressMs,
  itemLabel = 'screenshot',
}: ShowcaseNavProps) {
  if (count < 2) return null
  return (
    <Flex align="center" gap="sm">
      <IconButton
        aria-label={`Previous ${itemLabel}`}
        icon={<ChevronLeft size={16} />}
        variant="ghost"
        size="xs"
        borderRadius="full"
        onClick={onPrev}
        sx={nudge('-2px')}
      />
      <PageDots count={count} currentIndex={index} onSelect={onSelect} itemLabel={itemLabel} progressMs={progressMs} />
      <IconButton
        aria-label={`Next ${itemLabel}`}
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
