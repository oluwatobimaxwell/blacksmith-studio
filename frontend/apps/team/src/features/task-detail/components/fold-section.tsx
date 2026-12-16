import { memo, type ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { Box, Collapse } from '@chakra-ui/react'
import { Flex, Text, useDisclosure } from '@blacksmith/ui-kit'

interface Props {
  title: string
  /** Beside the title, so the reader can tell there is something inside without opening it. */
  count?: number
  /** Unfolded from the start. */
  defaultIsOpen?: boolean
  children: ReactNode
}

/**
 * A section folded away under its name until someone opens it. `unmountOnExit`, because the saving is meant to be
 * real: what is folded away is not rendered.
 */
export const FoldSection = memo(function FoldSection({ title, count = 0, defaultIsOpen = false, children }: Props) {
  const { isOpen, onToggle } = useDisclosure({ defaultIsOpen })
  return (
    <Box as="section" borderTop="1px solid" borderColor="border.subtle">
      <Flex
        as="button"
        type="button"
        onClick={onToggle}
        align="center"
        gap="sm"
        w="full"
        py="md"
        color="ink.faint"
        transition="color 0.12s ease"
        _hover={{ color: 'ink.muted' }}
        _focusVisible={{ outline: 'none', boxShadow: 'ring' }}
        aria-expanded={isOpen}
      >
        <Box display="inline-flex" transform={isOpen ? 'rotate(90deg)' : 'none'} transition="transform 0.15s ease">
          <ChevronRight size={14} aria-hidden />
        </Box>
        <Text as="span" variant="eyebrow" color="inherit">
          {title}
        </Text>
        {count > 0 && (
          <Text as="span" fontFamily="mono" fontSize="11px" color="inherit">
            {count}
          </Text>
        )}
      </Flex>
      <Collapse in={isOpen} animateOpacity unmountOnExit>
        {children}
      </Collapse>
    </Box>
  )
})
