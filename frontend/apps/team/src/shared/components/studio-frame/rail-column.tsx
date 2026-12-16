import { Fragment, type ReactNode } from 'react'
import { Flex } from '@blacksmith/ui-kit'
import { Box } from '@chakra-ui/react'
import { useRailSidebars } from './inner-sidebar/hooks/use-rail-sidebars'
import type { RailEntry } from './utils'
import { RailButton } from './rail-button'
import { RailRule } from './rail-rule'

interface Props {
  entries: readonly RailEntry[]
  /** What the rail is called, for a screen reader. */
  label: string
  /** Above the first entry, at the very top: such as the project, to switch from. */
  header?: ReactNode
  /** Under the last entry, at the very foot: such as the account. */
  footer?: ReactNode
}

/** A studio's pages, one icon each, fixed down its left edge; while the inner sidebar is folded away, an entry's own
 *  page's sidebar shows on hover and stays open once the page is opened from it, grouped with a short rule between
 *  groups, and the ones at its foot apart from the rest. */
export function RailColumn({ entries, label, header, footer }: Props) {
  const firstAtFoot = entries.find((entry) => entry.atFoot)
  const sidebars = useRailSidebars()
  return (
    <Flex
      as="nav"
      aria-label={label}
      direction="column"
      align="center"
      gap="sm"
      flexShrink={0}
      w="56px"
      py="sm"
      borderColor="border.subtle"
      borderRightWidth="1px"
      bg="surface.sunken"
    >
      {header && (
        <>
          {header}
          <RailRule />
        </>
      )}
      {entries.map((entry) => (
        <Fragment key={entry.key}>
          {entry === firstAtFoot ? <Box flex={1} /> : entry.startsSection && <RailRule />}
          <RailButton
            label={entry.label}
            icon={entry.icon}
            href={entry.href}
            isActive={entry.isActive}
            badge={entry.badge}
            mark={entry.mark}
            tourId={entry.tourId}
            onMouseEnter={() => sidebars.hover(entry)}
            onClick={() => sidebars.open(entry)}
          />
        </Fragment>
      ))}
      {footer && (
        <>
          {!firstAtFoot && <Box flex={1} />}
          {footer}
        </>
      )}
    </Flex>
  )
}
