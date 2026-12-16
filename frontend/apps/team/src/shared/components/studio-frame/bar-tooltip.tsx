import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { Tooltip } from '@blacksmith/ui-kit'

/** A control on a studio's bar, named on hover. The span lets a popover's trigger sit inside it. */
export function BarTooltip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Tooltip label={label} openDelay={300} placement="bottom">
      <Box as="span" display="inline-flex">
        {children}
      </Box>
    </Tooltip>
  )
}
