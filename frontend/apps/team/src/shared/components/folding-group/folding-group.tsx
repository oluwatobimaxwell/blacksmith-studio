import type { ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { Box, Collapse } from '@chakra-ui/react'
import { Flex, Text, useDisclosure } from '@blacksmith/ui-kit'

interface Props {
  label: string
  /** Its mark, before the label. */
  icon?: ReactNode
  /** Beside the label: how many it holds, or how they stand. */
  count?: ReactNode
  /** Open to start; a group read less often starts folded. */
  defaultIsOpen?: boolean
  children: ReactNode
}

/** A group in a list, as the task list and the test cases draw one: a heading on a soft band with a chevron, its
 *  mark, name and count, which folds what is under it open or shut. */
export function FoldingGroup({ label, icon, count, defaultIsOpen = true, children }: Props) {
  const { isOpen, onToggle } = useDisclosure({ defaultIsOpen })
  return (
    <Box
      as="section"
      aria-label={label}
      borderTopWidth="1px"
      borderColor="border.subtle"
      _first={{ borderTopWidth: 0 }}
    >
      <Flex
        as="button"
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        align="center"
        gap="sm"
        w="full"
        px="lg"
        py="sm"
        bg="surface.subtle"
        textAlign="left"
        transition="background-color 0.12s ease"
        _hover={{ bg: 'surface.raised' }}
        _focusVisible={{ outline: '2px solid', outlineColor: 'accent', outlineOffset: '-2px' }}
      >
        <Box
          color="ink.faint"
          transform={isOpen ? 'rotate(90deg)' : undefined}
          transition="transform 0.16s ease"
          aria-hidden
        >
          <ChevronRight size={14} />
        </Box>
        {icon}
        <Text as="span" fontSize="12.5px" fontWeight={600} color="ink">
          {label}
        </Text>
        {count !== undefined && (
          <Text
            as="span"
            fontFamily="mono"
            fontSize="11px"
            color="ink.faint"
            sx={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {count}
          </Text>
        )}
      </Flex>
      <Collapse in={isOpen} animateOpacity>
        {children}
      </Collapse>
    </Box>
  )
}
