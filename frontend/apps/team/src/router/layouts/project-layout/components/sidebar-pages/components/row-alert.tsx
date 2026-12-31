import { Box } from '@chakra-ui/react'
import { Tooltip } from '@blacksmith/ui-kit'
import type { RailAlert } from '@/shared/components/studio-frame'

/** How a sidebar row's subject stands, at its end: a dot in its colour, its words on hover. The row's own label says
 *  them to a screen reader. */
export function RowAlert({ alert }: { alert: RailAlert }) {
  return (
    <Tooltip label={alert.text} placement="right" openDelay={200}>
      <Box as="span" display="inline-flex" w="8px" h="8px" borderRadius="full" bg={alert.tone} aria-hidden />
    </Tooltip>
  )
}
