import { Fragment } from 'react'
import { ChevronRight, Home } from 'lucide-react'
import { Box, HStack } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import { crumbsFor } from '../../hooks/use-map-state'

/** One size for both marks and the text they sit beside. An 11px
 *  home next to a 12px chevron next to 11.5px text is three optical
 *  centres that never quite line up. */
const GLYPH = 12

interface Props {
  path: string
  onGoTo: (path: string) => void
}

/**
 * The way back, and the answer to "where am I".
 *
 * A trail rather than a single back button: three levels down, "back"
 * costs three presses and tells you nothing about where you started,
 * while a trail is both the history and the map legend.
 */
export function MapCrumbs({ path, onGoTo }: Props) {
  const crumbs = crumbsFor(path)

  return (
    <HStack spacing="xs" align="center" minW={0} overflowX="auto" py="2px">
      <Crumb isCurrent={crumbs.length === 0} onClick={() => onGoTo('')}>
        <Glyph>
          <Home size={GLYPH} aria-hidden />
        </Glyph>
        <Text as="span" fontSize="11.5px" lineHeight="1" color="inherit">
          Repository
        </Text>
      </Crumb>

      {crumbs.map((crumb, index) => (
        <Fragment key={crumb.path}>
          <Glyph color="ink.faint" aria-hidden>
            <ChevronRight size={GLYPH} />
          </Glyph>
          <Crumb isCurrent={index === crumbs.length - 1} onClick={() => onGoTo(crumb.path)}>
            <Text as="span" fontSize="11.5px" lineHeight="1" color="inherit">
              {crumb.name}
            </Text>
          </Crumb>
        </Fragment>
      ))}
    </HStack>
  )
}

function Crumb({
  isCurrent,
  onClick,
  children,
}: {
  isCurrent: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <Box
      as="button"
      type="button"
      // Flex, not the button's default inline layout: inside a
      // baseline-aligned button an icon sits on the text baseline with
      // its descender space below it, so the glyph rides high while
      // the box it is in looks centred.
      display="inline-flex"
      alignItems="center"
      gap="4px"
      lineHeight="1"
      flexShrink={0}
      px="xs"
      py="3px"
      borderRadius="sm"
      color={isCurrent ? 'ink' : 'ink.muted'}
      fontWeight={isCurrent ? 600 : 400}
      aria-current={isCurrent ? 'page' : undefined}
      // The current folder is where you are, not somewhere to go.
      disabled={isCurrent}
      _hover={isCurrent ? undefined : { bg: 'surface.subtle', color: 'ink' }}
      onClick={onClick}
    >
      {children}
    </Box>
  )
}

/**
 * An icon in a row of text.
 *
 * An inline `<svg>` sits on the baseline and carries the line's
 * descender space underneath it, which is what tilts a breadcrumb: the
 * wrapper centres, the mark inside it does not. Flex makes the mark
 * itself the thing being centred.
 */
function Glyph({ children, color }: { children: React.ReactNode; color?: string }) {
  return (
    <Flex as="span" align="center" flexShrink={0} color={color}>
      {children}
    </Flex>
  )
}
