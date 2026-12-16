import type { ReactNode } from 'react'
import { Ellipsis } from 'lucide-react'
import { Flex, useDisclosure } from '@blacksmith/ui-kit'
import { useCloseOnNavigate } from '../hooks/use-close-on-navigate'
import { phoneRail, type RailEntry } from '../utils'
import { RailTab } from './rail-tab'
import { RailMoreSheet } from './rail-more-sheet'

interface Props {
  entries: readonly RailEntry[]
  label: string
  /** At the top of More, such as the project to switch from. */
  moreTop?: ReactNode
  /** At the foot of More, such as the account. */
  moreFoot?: ReactNode
}

/** A studio's pages on a phone: at most five tabs along the foot of the screen, the last of them More, a sheet with the
 *  rest. More reads open while one of its pages is, and carries a dot while one of them has something waiting. */
export function PhoneRailBar({ entries, label, moreTop, moreFoot }: Props) {
  const sheet = useDisclosure()
  useCloseOnNavigate(sheet.onClose)
  const { tabs, more, needsMore, isMoreActive, hasWaiting } = phoneRail(entries, !!(moreTop || moreFoot))
  return (
    <>
      <Flex
        as="nav"
        aria-label={label}
        w="full"
        align="stretch"
        px="xs"
        pt="xs"
        pb="calc(var(--chakra-space-xs) + env(safe-area-inset-bottom))"
        borderTopWidth="1px"
        borderColor="border.subtle"
        bg="surface.sunken"
      >
        {tabs.map((entry) => (
          <RailTab
            key={entry.key}
            label={entry.label}
            shortLabel={entry.shortLabel}
            icon={entry.icon}
            href={entry.href}
            isActive={entry.isActive}
            badge={entry.badge}
            mark={entry.mark}
            tourId={entry.tourId}
          />
        ))}
        {needsMore && (
          <RailTab
            label="More"
            icon={<Ellipsis size={18} aria-hidden />}
            isActive={isMoreActive || sheet.isOpen}
            mark={hasWaiting ? 'new' : undefined}
            said={hasWaiting ? 'More, something waiting' : 'More'}
            onClick={sheet.onOpen}
          />
        )}
      </Flex>
      <RailMoreSheet isOpen={sheet.isOpen} onClose={sheet.onClose} entries={more} top={moreTop} foot={moreFoot} />
    </>
  )
}
