import { HStack, type StackProps } from '@chakra-ui/react'
import { PageDot } from './page-dot'

export interface PageDotsProps extends Omit<StackProps, 'children' | 'onSelect'> {
  count: number
  currentIndex: number
  /** Jump to a page. Without it the dots only show where you are. */
  onSelect?: (index: number) => void
  /** What a page is called, for the dot's label: "Go to slide 2". */
  itemLabel?: string
  /** For pages that move on by themselves: how long the current one
   *  shows, which its dot fills across. */
  progressMs?: number
}

/**
 * Where you are in a short run of pages: a dot each, the current one
 * drawn long. For a carousel or a few slides; a wizard with named steps
 * wants `StepIndicator`.
 */
export function PageDots({ count, currentIndex, onSelect, itemLabel = 'slide', progressMs, ...rest }: PageDotsProps) {
  if (count < 2) return null
  return (
    <HStack spacing="6px" {...rest}>
      {Array.from({ length: count }, (_, index) => (
        <PageDot
          key={index}
          isCurrent={index === currentIndex}
          progressMs={progressMs}
          label={onSelect ? `Go to ${itemLabel} ${index + 1}` : undefined}
          onClick={onSelect ? () => onSelect(index) : undefined}
        />
      ))}
    </HStack>
  )
}
