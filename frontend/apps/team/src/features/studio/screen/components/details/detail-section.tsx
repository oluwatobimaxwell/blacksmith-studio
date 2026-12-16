import type { ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { Box, Collapse } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import { foldActions, useFolded } from '@/stores'

interface Props {
  /** Which section it is, for staying folded or open between chats and visits. */
  id: string
  label: string
  /** At the header's end while folded: what is in it, in a few words. */
  summary?: ReactNode
  /** At the header's end while open: the one thing done with the section. */
  action?: ReactNode
  children: ReactNode
}

/** A section of the details: its name and a chevron folding it open or shut, a hairline above it, and while folded,
 *  what it holds in a few words. */
export function DetailSection({ id, label, summary, action, children }: Props) {
  const isFolded = useFolded(id)
  return (
    <Box as="section" aria-label={label} borderTopWidth="1px" borderColor="border.subtle" py="sm">
      <Flex align="center" gap="sm" minH="32px">
        <Flex
          as="button"
          type="button"
          onClick={() => foldActions.toggle(id)}
          aria-expanded={!isFolded}
          align="center"
          gap="xs"
          flex={1}
          minW={0}
          h="32px"
          textAlign="left"
          color="ink"
          _hover={{ '& > .fold-chevron': { color: 'ink.muted' } }}
          _focusVisible={{
            outline: '2px solid',
            outlineColor: 'border.focus',
            outlineOffset: '2px',
            borderRadius: 'sm',
          }}
        >
          <Text as="span" fontSize="13px" fontWeight={500} color="inherit">
            {label}
          </Text>
          <Box
            className="fold-chevron"
            color="ink.faint"
            transform={isFolded ? undefined : 'rotate(90deg)'}
            transition="transform 0.16s ease, color 0.12s ease"
            aria-hidden
          >
            <ChevronRight size={13} />
          </Box>
          {isFolded && summary && (
            <Flex
              as="span"
              ml="auto"
              align="center"
              gap="6px"
              minW={0}
              fontSize="12.5px"
              color="ink.muted"
              sx={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {summary}
            </Flex>
          )}
        </Flex>
        {!isFolded && action && <Flex flexShrink={0}>{action}</Flex>}
      </Flex>
      <Collapse in={!isFolded} animateOpacity>
        <Flex direction="column" gap="sm" pt="xs">
          {children}
        </Flex>
      </Collapse>
    </Box>
  )
}
