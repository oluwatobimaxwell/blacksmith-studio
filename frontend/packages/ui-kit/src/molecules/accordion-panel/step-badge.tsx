import { Flex } from '@chakra-ui/react'
import { Check } from 'lucide-react'

interface StepBadgeProps {
  index: number
  isComplete: boolean
  isActive: boolean
}

export function StepBadge({ index, isComplete, isActive }: StepBadgeProps) {
  // Monochrome system — no `success` green. Complete reads as filled
  // ink (a closed/done shape), active reads as a thin ink ring (open
  // for attention), inactive is a quiet raised surface. The icon, not
  // the colour, carries the "done" signal.
  const styles = isComplete
    ? { bg: 'ink', color: 'surface.paper', border: 'none' }
    : isActive
      ? { bg: 'transparent', color: 'ink', border: '1.5px solid' }
      : { bg: 'surface.raised', color: 'ink.muted', border: 'none' }
  return (
    <Flex
      w="24px"
      h="24px"
      borderRadius="full"
      bg={styles.bg}
      color={styles.color}
      border={styles.border}
      borderColor="ink"
      align="center"
      justify="center"
      fontSize="11px"
      fontWeight={600}
      flexShrink={0}
    >
      {isComplete ? <Check size={12} strokeWidth={2.5} aria-hidden /> : index}
    </Flex>
  )
}
