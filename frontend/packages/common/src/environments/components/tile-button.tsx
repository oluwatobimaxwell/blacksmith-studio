import type { ReactNode } from 'react'
import { VStack } from '@chakra-ui/react'

interface Props {
  children: ReactNode
  'aria-label'?: string
  role?: string
  /** Without it the card is shown only. */
  onOpen?: () => void
  /** Its border, for one marked out among the others. */
  borderColor?: string
}

/** A card in a grid that opens to more about what it shows. */
export function TileButton({ children, onOpen, borderColor = 'border.subtle', ...rest }: Props) {
  return (
    <VStack
      as="button"
      type="button"
      disabled={!onOpen}
      align="stretch"
      spacing="sm"
      w="full"
      p="md"
      textAlign="left"
      borderRadius="lg"
      borderWidth="1px"
      borderColor={borderColor}
      bg="surface.paper"
      aria-label={rest['aria-label']}
      role={rest.role}
      onClick={onOpen}
      transition="border-color 120ms ease, box-shadow 120ms ease"
      _hover={onOpen ? { borderColor: 'border', boxShadow: 'sm' } : undefined}
      _disabled={{ cursor: 'default' }}
      _focusVisible={{ outline: 'none', boxShadow: 'ring' }}
      minW={0}
    >
      {children}
    </VStack>
  )
}
