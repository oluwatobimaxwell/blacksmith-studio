import { Box } from '@chakra-ui/react'

interface Props {
  /** How full, 0 to 1. */
  ratio: number
  isOver: boolean
}

/** How much of a budget is gone. */
export function BudgetMeter({ ratio, isOver }: Props) {
  return (
    <Box h="4px" bg="surface.subtle" borderRadius="full" overflow="hidden">
      <Box
        h="100%"
        w={`${Math.round(ratio * 100)}%`}
        bg={isOver ? 'danger' : 'ink'}
        transition="width 240ms ease-out"
      />
    </Box>
  )
}
