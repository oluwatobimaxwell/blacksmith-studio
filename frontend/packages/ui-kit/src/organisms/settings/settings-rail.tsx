import { useState, type ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { Divider } from '../../atoms/divider'
import { Flex } from '../../atoms/flex'
import { SearchInput } from '../../molecules/search-input'
import { SettingsRailGroup, type SettingsRailEntry } from './settings-rail-group'

export interface SettingsRailProps {
  entries: SettingsRailEntry[]
  /** Slot rendered above the search input — e.g. a brand mark or a
   *  page title in full-screen settings. */
  header?: ReactNode
  /** Slot rendered at the very bottom — e.g. a back/close affordance. */
  footer?: ReactNode
  /** Label shown above the non-danger entries. Defaults to "Configuration". */
  configurationLabel?: string
  /** Label shown above the danger entries. Defaults to "Danger zone". */
  dangerLabel?: string
  /** Group names that should be pinned to the bottom of the rail
   *  (above the danger group). Use this when a non-danger group —
   *  e.g. "Settings" inside a project shell — should sit at the foot
   *  of the rail. Danger entries belonging to a pinned group stay
   *  with that group (and keep their per-entry styling). */
  pinBottomGroups?: string[]
  /** Width of the rail (at `md`+). Defaults to 220px. */
  width?: string
  /** Width when collapsed to icons (below `md`). Defaults to 64px. */
  collapsedWidth?: string
  /** Placeholder text in the search input. */
  searchPlaceholder?: string
  /** Render the search input. Turn it off for a short, fixed rail —
   *  a filter over eight entries is a control that never earns its
   *  row, and it competes with any search the section itself owns. */
  showSearch?: boolean
  /** Background token. Defaults to `surface.subtle` so the rail
   *  respects the current color mode. Override with `surface.rail`
   *  for the always-dark nav-rail look. */
  bg?: string
  /** Right border color. Defaults to `border.subtle`. */
  borderColor?: string
  /** Minimum height. Full-screen shells pass `100%` so the rail's
   *  background and border reach the bottom of the viewport even when
   *  the entries don't fill it. `minH` rather than `h` so a long rail
   *  can still outgrow its container and scroll. */
  minH?: string
}

/**
 * Generic settings-rail: search input + two grouped sections. Both
 * project-settings and user-settings consume this — each computes its
 * own entries (with hrefs already resolved) and passes them in.
 *
 * Rows are full-bleed — the active highlight and its left accent bar
 * reach the rail's edges, with labels inset from the left (padding
 * starts at the rail edge, matching the app's main sidebar). Below the
 * `md` breakpoint the rail collapses to an icon-only strip
 * (`collapsedWidth`): search, header, and group titles hide and each
 * row shows just its icon (the label stays the accessible name).
 */
export function SettingsRail({
  entries,
  header,
  footer,
  configurationLabel = 'Configuration',
  dangerLabel = 'Danger zone',
  pinBottomGroups = [],
  width = '220px',
  collapsedWidth = '64px',
  searchPlaceholder = 'Search settings',
  showSearch = true,
  bg = 'surface.subtle',
  borderColor = 'border.subtle',
  minH,
}: SettingsRailProps) {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const isSearching = showSearch && q.length > 0
  const filtered = isSearching ? entries.filter((s) => s.label.toLowerCase().includes(q)) : entries

  const isPinned = (g: string | undefined) => g != null && pinBottomGroups.includes(g)

  const topEntries = filtered.filter((s) => !s.danger && !isPinned(s.group))
  const pinnedEntries = filtered.filter((s) => isPinned(s.group))
  const danger = filtered.filter((s) => s.danger && !isPinned(s.group))

  const hasBottom = pinnedEntries.length > 0 || danger.length > 0

  return (
    <Flex
      direction="column"
      w={{ base: collapsedWidth, md: width }}
      minH={minH}
      flexShrink={0}
      borderRight="1px solid"
      borderColor={borderColor}
      bg={bg}
      px={0}
      py="lg"
      gap="lg"
      overflowX="hidden"
      transition="width 0.18s cubic-bezier(0.16, 1, 0.3, 1)"
    >
      {header && <Box display={{ base: 'none', md: 'block' }}>{header}</Box>}
      {showSearch && (
        <Box px="md" display={{ base: 'none', md: 'block' }}>
          <SearchInput
            size="sm"
            placeholder={searchPlaceholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onClear={() => setQuery('')}
          />
        </Box>
      )}

      {isSearching ? (
        <SettingsRailGroup entries={filtered} emptyHint="No matches" />
      ) : (
        <Flex direction="column" flex={1} justify="space-between" gap="lg">
          <Flex direction="column" gap="lg">
            {bucketByGroup(topEntries, configurationLabel).map((bucket) => (
              <SettingsRailGroup
                key={bucket.title}
                title={bucket.isFallback ? undefined : bucket.title}
                entries={bucket.entries}
              />
            ))}
          </Flex>
          {hasBottom && (
            <Flex direction="column" gap="md">
              <Divider />
              {bucketByGroup(pinnedEntries, configurationLabel).map((bucket) => (
                <SettingsRailGroup key={bucket.title} title={bucket.title} entries={bucket.entries} />
              ))}
              {danger.length > 0 && <SettingsRailGroup title={dangerLabel} entries={danger} />}
            </Flex>
          )}
        </Flex>
      )}
      {footer}
    </Flex>
  )
}

interface GroupBucket {
  title: string
  isFallback: boolean
  entries: SettingsRailEntry[]
}

/**
 * Bucket entries by their `group` field, preserving the order each
 * group first appears in. Entries without a group fall into the
 * `fallbackTitle` bucket (typically "Configuration"), marked so the
 * rail can render it without a heading.
 */
function bucketByGroup(entries: SettingsRailEntry[], fallbackTitle: string): GroupBucket[] {
  const byTitle = new Map<string, SettingsRailEntry[]>()
  for (const entry of entries) {
    const title = entry.group ?? fallbackTitle
    const existing = byTitle.get(title)
    if (existing) existing.push(entry)
    else byTitle.set(title, [entry])
  }
  return Array.from(byTitle.entries()).map(([title, items]) => ({
    title,
    isFallback: !items.some((item) => item.group != null),
    entries: items,
  }))
}
