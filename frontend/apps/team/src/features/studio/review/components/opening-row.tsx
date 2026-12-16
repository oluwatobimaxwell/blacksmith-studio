import type { ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { Box, Flex, type FlexProps } from '@chakra-ui/react'

interface Props {
  /** How it looks: a line in the details, or a card in the chat. */
  look: FlexProps
  gap: FlexProps['gap']
  label: string
  /** What it opens; a plain row without it. */
  onOpen: (() => void) | null
  children: ReactNode
}

/** A row of the pull request that opens what it tells of, with a chevron saying so. */
export function OpeningRow({ look, gap, label, onOpen, children }: Props) {
  return (
    <Flex
      {...(onOpen ? { as: 'button', type: 'button', onClick: onOpen, textAlign: 'left', w: 'full' } : {})}
      {...look}
      align="center"
      gap={gap}
      transition="background 0.15s ease, border-color 0.15s ease"
      aria-label={label}
    >
      {children}
      {onOpen && (
        <Box color="ink.faint" display="inline-flex" flexShrink={0}>
          <ChevronRight size={14} aria-hidden />
        </Box>
      )}
    </Flex>
  )
}
