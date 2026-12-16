import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { Tooltip } from '@blacksmith/ui-kit'

interface Props {
  label: string
  isOn: boolean
  onToggle: () => void
  children: ReactNode
}

/** A small switch inside the search box, as in an editor's find: `Aa` for case, `.*` for a pattern. */
export function SearchToggle({ label, isOn, onToggle, children }: Props) {
  return (
    <Tooltip label={label} placement="bottom" openDelay={300}>
      <Box
        as="button"
        type="button"
        aria-label={label}
        aria-pressed={isOn}
        onClick={onToggle}
        h="22px"
        minW="24px"
        px="4px"
        borderRadius="sm"
        fontFamily="mono"
        fontSize="11.5px"
        fontWeight={600}
        lineHeight="22px"
        color={isOn ? 'brand.contrast' : 'ink.muted'}
        bg={isOn ? 'brand' : 'transparent'}
        _hover={isOn ? undefined : { bg: 'surface.raised', color: 'ink' }}
        _focusVisible={{ outline: 'none', boxShadow: 'ring' }}
      >
        {children}
      </Box>
    </Tooltip>
  )
}
