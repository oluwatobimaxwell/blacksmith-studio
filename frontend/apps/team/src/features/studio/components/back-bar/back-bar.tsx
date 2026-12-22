import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Box, Flex } from '@chakra-ui/react'
import { IconButton } from '@blacksmith/ui-kit'
import { SUB_BAR_HEIGHT } from '@/shared/components/studio-frame'

interface Props {
  onBack: () => void
  /** Where back goes, said to a screen reader. */
  backLabel: string
  /** Beside the arrow: what is open, in a mark and words. */
  icon?: ReactNode
  children: ReactNode
  /** At its far end: what the opened thing's own controls are, such as its panel's toggle. */
  trailing?: ReactNode
}

/** The slim bar over something opened in place of a list or a panel: back at its start, where back lives, then what is
 *  open. It leaves where it was opened, so it is back rather than close. */
export function BackBar({ onBack, backLabel, icon, children, trailing }: Props) {
  return (
    <Flex
      h={SUB_BAR_HEIGHT}
      flexShrink={0}
      align="center"
      gap="xs"
      pl="xs"
      pr="md"
      borderBottom="1px solid"
      borderColor="border.subtle"
    >
      <IconButton aria-label={backLabel} icon={<ArrowLeft size={14} />} variant="ghost" size="xs" onClick={onBack} />
      {icon && (
        <Box color="ink.subtle" display="flex">
          {icon}
        </Box>
      )}
      {children}
      {trailing && <Box ml="auto">{trailing}</Box>}
    </Flex>
  )
}
