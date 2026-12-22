import type { ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { Box, Collapse } from '@chakra-ui/react'
import { Flex, Text, useDisclosure } from '@blacksmith/ui-kit'
import { BAND_LOOK, PAGE_LOOK } from './folding-group-looks'

interface Props {
  label: string
  /** Its mark, before the label. */
  icon?: ReactNode
  /** Beside the label: how many it holds, or how they stand. */
  count?: ReactNode
  /** Open to start; a group read less often starts folded. */
  defaultIsOpen?: boolean
  /** On the page itself, over a page's own rows: a grey label with no band. */
  isOnPage?: boolean
  /** At the heading's far end, for what the whole group answers to: "All logs". */
  action?: ReactNode
  children: ReactNode
}

/** A group in a list, as the task list, the test cases and an environment's services draw one: a heading on a soft band with a chevron, its
 *  mark, name and count, which folds what is under it open or shut. Over a page's own rows, a grey label with no
 *  band. */
export function FoldingGroup({ label, icon, count, defaultIsOpen = true, isOnPage = false, action, children }: Props) {
  const { isOpen, onToggle } = useDisclosure({ defaultIsOpen })
  const look = isOnPage ? PAGE_LOOK : BAND_LOOK
  return (
    <Box as="section" aria-label={label} {...look.section}>
      <Flex align="center" justify="space-between" gap="sm">
        <Flex
          as="button"
          type="button"
          onClick={onToggle}
          aria-expanded={isOpen}
          align="center"
          gap="sm"
          textAlign="left"
          transition="background-color 0.12s ease, color 0.12s ease"
          _focusVisible={{ outline: '2px solid', outlineColor: 'accent', outlineOffset: '-2px' }}
          {...look.heading}
        >
          <Box
            color="ink.faint"
            transform={isOpen ? 'rotate(90deg)' : undefined}
            transition="transform 0.16s ease"
            aria-hidden
            {...look.chevron}
          >
            <ChevronRight size={14} />
          </Box>
          {icon}
          <Text as="span" {...look.label}>
            {label}
          </Text>
          {count !== undefined && (
            <Text as="span" {...look.count} sx={{ fontVariantNumeric: 'tabular-nums' }}>
              {count}
            </Text>
          )}
        </Flex>
        {action}
      </Flex>
      <Box {...look.fold}>
        <Collapse in={isOpen} animateOpacity>
          <Box {...look.body}>{children}</Box>
        </Collapse>
      </Box>
    </Box>
  )
}
