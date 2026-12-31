import { memo } from 'react'
import { Box } from '@chakra-ui/react'
import { Markdown } from '@blacksmith/ui-kit'
import { PROSE_SX } from '../../utils/prose-markdown'

/** The plan as the teammate wrote it, scrolling in place when it is long. */
export const PlanText = memo(function PlanText({ plan }: { plan: string }) {
  return (
    <Box maxH="420px" overflowY="auto" fontSize="13.5px" lineHeight="1.6">
      <Markdown sx={PROSE_SX}>{plan}</Markdown>
    </Box>
  )
})
