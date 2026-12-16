import type { ReactNode } from 'react'
import { Flex } from '@blacksmith/ui-kit'

interface Props {
  /** Opens what the chip stands for; without it the chip's contents are plain. */
  onOpen?: () => void
  /** What pressing it opens, for a screen reader. */
  label: string
  /** Its contents; the one marked `chip-name` is underlined on hover. */
  children: ReactNode
}

/** A chip's contents, pressed to open what it stands for. */
export function ChipOpener({ onOpen, label, children }: Props) {
  return (
    <Flex
      {...(onOpen ? { as: 'button' as const, type: 'button' as const } : {})}
      onClick={onOpen}
      aria-label={onOpen ? label : undefined}
      align="center"
      gap="xs"
      minW={0}
      borderRadius="sm"
      cursor={onOpen ? 'pointer' : undefined}
      _hover={onOpen ? { '& > .chip-name': { textDecoration: 'underline' } } : undefined}
      _focusVisible={{ outline: 'none', boxShadow: 'ring' }}
    >
      {children}
    </Flex>
  )
}
