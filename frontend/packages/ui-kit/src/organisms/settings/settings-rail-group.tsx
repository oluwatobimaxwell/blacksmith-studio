import type { ReactNode } from 'react'
import { Flex } from '../../atoms/flex'
import { Text } from '../../atoms/text'
import type { LucideIcon } from 'lucide-react'
import { SettingsRailItem } from './settings-rail-item'

interface SettingsRailEntryBase {
  slug: string
  label: string
  /** A lucide component (rendered at 14px), or any node to use as the
   *  entry's mark — a numeral, a badge, an avatar. Accepting a node
   *  means callers never have to fabricate an icon type to fit. */
  icon: LucideIcon | ReactNode
  /** Group bucket name. Entries with the same `group` render under
   *  one heading in the rail (mono uppercase). Defaults to the
   *  rail's `configurationLabel`. */
  group?: string
  danger?: boolean
  /** Renders the row inset, as a child of the entry above it. For a
   *  rail that expands one section into its members — the hierarchy is
   *  visual only; the flat list keeps search and active state simple. */
  indent?: boolean
}

/**
 * Route-driven entry. `href` is already resolved by the consumer
 * (project-settings builds paths with a projectId; the user-settings
 * rail hands its enum paths in directly), so the primitive stays
 * generic — it never knows about route params. Active state is derived
 * from the URL.
 */
export interface SettingsRailLinkEntry extends SettingsRailEntryBase {
  href: string
  /** Stay active on the routes beneath `href`, for a section with tabs
   *  of its own. Exact by default. */
  matchNested?: boolean
  onClick?: never
  isActive?: never
}

/**
 * Selection-driven entry — for in-memory section switchers (e.g. a
 * guide that swaps panels without routing). The consumer owns the
 * active state via `isActive` and handles selection in `onClick`.
 */
export interface SettingsRailActionEntry extends SettingsRailEntryBase {
  onClick: () => void
  isActive?: boolean
  href?: never
  matchNested?: never
}

/**
 * A single entry rendered by the rail. Either a link (`href`, active
 * from the URL) or an action (`onClick` + `isActive`, active owned by
 * the consumer) — never both.
 */
export type SettingsRailEntry = SettingsRailLinkEntry | SettingsRailActionEntry

interface SettingsRailGroupProps {
  title?: string
  entries: SettingsRailEntry[]
  emptyHint?: string
}

export function SettingsRailGroup({ title, entries, emptyHint }: SettingsRailGroupProps) {
  if (entries.length === 0 && emptyHint) {
    return (
      <Text as="span" fontSize="12px" color="ink.faint" px="md" py="xs">
        {emptyHint}
      </Text>
    )
  }
  if (entries.length === 0) return null

  return (
    <Flex direction="column" gap="sm">
      {title && (
        <Text
          as="span"
          fontFamily="mono"
          fontSize="10px"
          fontWeight={700}
          letterSpacing="0.12em"
          textTransform="uppercase"
          color="ink.faint"
          px="md"
          display={{ base: 'none', md: 'block' }}
        >
          {title}
        </Text>
      )}
      <Flex direction="column" gap="xs">
        {entries.map((entry) => (
          <SettingsRailItem
            key={entry.slug}
            label={entry.label}
            icon={entry.icon}
            danger={entry.danger}
            indent={entry.indent}
            href={entry.href}
            matchNested={entry.matchNested}
            onClick={entry.onClick}
            isActive={entry.isActive}
          />
        ))}
      </Flex>
    </Flex>
  )
}
