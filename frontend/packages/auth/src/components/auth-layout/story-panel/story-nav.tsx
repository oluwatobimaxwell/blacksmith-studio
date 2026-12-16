import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Flex, IconButton } from '@ui-kit/atoms'
import { PageDots } from '@ui-kit/molecules'
import { nudge } from './utils/nudge'

interface StoryNavProps {
  count: number
  index: number
  onPrev: () => void
  onNext: () => void
  onSelect: (index: number) => void
  /** How long the current story plays, which its dot fills across. */
  progressMs: number
}

/** Back, where you are, and on: the panel's stories, a dot each. */
export function StoryNav({ count, index, onPrev, onNext, onSelect, progressMs }: StoryNavProps) {
  if (count < 2) return null
  return (
    <Flex align="center" gap="sm">
      <IconButton
        aria-label="Previous story"
        icon={<ChevronLeft size={16} />}
        variant="ghost"
        size="xs"
        borderRadius="full"
        onClick={onPrev}
        sx={nudge('-2px')}
      />
      <PageDots count={count} currentIndex={index} onSelect={onSelect} itemLabel="story" progressMs={progressMs} />
      <IconButton
        aria-label="Next story"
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
