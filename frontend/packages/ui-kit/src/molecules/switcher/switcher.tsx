import { useMemo, useState, type KeyboardEvent, type ReactElement, type ReactNode } from 'react'
import { Box, Popover, PopoverContent, PopoverTrigger, Portal, type PlacementWithLogical } from '@chakra-ui/react'
import { ChevronsUpDown } from 'lucide-react'
import { Divider } from '../../atoms/divider'
import { Flex } from '../../atoms/flex'
import { Skeleton } from '../../atoms/skeleton'
import { Text } from '../../atoms/text'
import { SearchInput } from '../search-input'
import { useLayerStyle } from '../../hooks/use-theme-style'
import { SwitcherRow } from './switcher-row'
import { nextEnabledIndex } from './utils/next-enabled-index'

export interface SwitcherItem {
  id: string
  label: string
  /** Optional content rendered at the start of the row (e.g. an
   *  avatar dot, a workspace mark). */
  avatar?: ReactNode
  /** Optional badge rendered after the label (e.g. "Pro", "Archived"). */
  badge?: ReactNode
  /** Optional content at the row's far end, lined up down the list (e.g. a status dot). */
  trailing?: ReactNode
  /** Optional sub-line rendered below the label. */
  description?: string
  /** More words the search matches but nobody reads, e.g. a country's
   *  dialling code. */
  keywords?: string
  /** Shown but not pickable, dimmed, its `description` saying why.
   *  The keyboard steps over it. */
  isDisabled?: boolean
}

export interface SwitcherCreateAction {
  /** Icon rendered to the left of the create action label. */
  icon?: ReactElement
  label: string
  description?: string
  onClick: () => void
}

export interface SwitcherProps {
  /** Currently selected item — rendered in the default trigger button.
   *  Ignored when a custom {@link trigger} is supplied. */
  current: SwitcherItem
  /** All items the user can switch between. */
  items: SwitcherItem[]
  /** Fires when the user picks any row (including the current one). */
  onSelect: (item: SwitcherItem) => void
  /** When true, the body renders skeleton rows instead of items. */
  isLoading?: boolean
  /** Show the search input. Default: true. Turn it off for a short,
   *  fixed list — a filter over three options is furniture, and it
   *  steals the popover's autofocus from the list itself. */
  isSearchable?: boolean
  /** Placeholder shown in the search input. Default: "Find…". */
  searchPlaceholder?: string
  /** Empty state copy when the search filter has no matches. */
  emptyText?: string
  /** Optional block pinned above the search input — e.g. the current
   *  scope with its own quick actions. Rendered inside the popover,
   *  followed by a divider. Pass a function to receive a `close`
   *  callback (so header links can dismiss the popover on click). */
  header?: ReactNode | ((close: () => void) => ReactNode)
  /** Small label introducing the item list — e.g. "Switch to". Sits
   *  above the search so the list reads as a distinct group. */
  listLabel?: ReactNode
  /** Footer "create" action. Omit to hide the footer. */
  createAction?: SwitcherCreateAction
  /** Popover placement. Default: 'bottom-start'. */
  placement?: PlacementWithLogical
  /** Min width of the popover content. Default: '280px'. */
  minWidth?: string
  /** Max width of the popover content, so a long name truncates rather than stretching it. Unset: no cap. */
  maxWidth?: string
  /** Size the popover to the trigger, for a switcher standing in for
   *  a form field. `minWidth` is ignored. */
  matchWidth?: boolean
  /** Replace the default light pill trigger with a custom element —
   *  useful when the switcher sits on a dark rail or needs to collapse
   *  to an icon-only affordance. The element should be a single
   *  focusable node (Chakra's `PopoverTrigger` attaches refs/events
   *  to it). */
  trigger?: ReactElement
}

/**
 * Vercel-style scope switcher: a clickable trigger showing the current
 * scope, opening a popover with a search input, a list of pickable
 * items, and an optional "create" affordance at the foot.
 *
 * Generic over a minimal {@link SwitcherItem} shape — consumers
 * compose orgs / projects / workspaces / etc. into items and own the
 * data fetching + selection side effects.
 */
export function Switcher({
  current,
  items,
  onSelect,
  isLoading = false,
  isSearchable = true,
  searchPlaceholder = 'Find…',
  emptyText = 'No matches.',
  header,
  listLabel,
  createAction,
  placement = 'bottom-start',
  minWidth = '280px',
  maxWidth,
  matchWidth = false,
  trigger,
}: SwitcherProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(-1)
  const menuPanel = useLayerStyle('menuPanel')

  const filtered = useMemo(() => {
    const q = isSearchable ? query.trim().toLowerCase() : ''
    if (!q) return items
    return items.filter((item) => `${item.label} ${item.keywords ?? ''}`.toLowerCase().includes(q))
  }, [items, query, isSearchable])

  const close = () => {
    setIsOpen(false)
    setQuery('')
    setActiveIndex(-1)
  }

  const handleSelect = (item: SwitcherItem) => {
    close()
    onSelect(item)
  }

  // Arrow keys walk the list and Enter picks, wherever focus is inside
  // the switcher. Escape is caught here too, so it closes the popover
  // from the trigger as well as from the list.
  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && isOpen) {
      event.preventDefault()
      close()
      return
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!isOpen) {
        setIsOpen(true)
        return
      }
      const step = event.key === 'ArrowDown' ? 1 : -1
      setActiveIndex((index) => nextEnabledIndex(filtered, index, step))
      return
    }
    if (event.key === 'Enter' && isOpen && filtered[activeIndex] && !filtered[activeIndex].isDisabled) {
      event.preventDefault()
      handleSelect(filtered[activeIndex])
    }
  }

  const handleCreate = () => {
    if (!createAction) return
    close()
    createAction.onClick()
  }

  return (
    <Box display="contents" onKeyDown={handleKeyDown}>
      <Popover
        placement={placement}
        isLazy
        isOpen={isOpen}
        onOpen={() => setIsOpen(true)}
        onClose={close}
        matchWidth={matchWidth}
      >
        <PopoverTrigger>
          {trigger ?? (
            <Flex
              as="button"
              type="button"
              align="center"
              gap="sm"
              px="md"
              py="sm"
              w="full"
              borderRadius="md"
              bg="surface.paper"
              border="1px solid"
              borderColor="border.subtle"
              _hover={{ borderColor: 'border.line', bg: 'surface.hover' }}
              textAlign="left"
              transition="background 0.14s ease, border-color 0.14s ease"
            >
              {current.avatar && <Box flexShrink={0}>{current.avatar}</Box>}
              <Flex direction="column" gap="2px" flex={1} minW={0}>
                <Flex align="center" gap="xs">
                  <Text fontSize="14px" fontWeight={600} lineHeight="1.2" noOfLines={1}>
                    {current.label}
                  </Text>
                  {current.badge}
                </Flex>
                {current.description && (
                  <Text variant="muted" fontSize="12px" noOfLines={1}>
                    {current.description}
                  </Text>
                )}
              </Flex>
              <Box color="ink.muted" flexShrink={0}>
                <ChevronsUpDown size={14} aria-hidden />
              </Box>
            </Flex>
          )}
        </PopoverTrigger>
        {/* In a portal, so a drawer, dialog or scrolling rail never clips it. */}
        <Portal>
          <PopoverContent
            sx={menuPanel}
            overflow="hidden"
            w={matchWidth ? 'full' : 'auto'}
            minW={matchWidth ? 0 : minWidth}
            maxW={matchWidth ? undefined : maxWidth}
          >
            <Flex direction="column">
              {header && (
                <>
                  <Box>{typeof header === 'function' ? header(close) : header}</Box>
                  <Divider />
                </>
              )}
              {listLabel && (
                <Box px="md" pt="sm" pb="2px">
                  <Text as="span" variant="eyebrow" color="ink.faint" fontSize="10px">
                    {listLabel}
                  </Text>
                </Box>
              )}
              {isSearchable && (
                <Box px="sm" pt="sm" pb="xs">
                  <SearchInput
                    size="sm"
                    autoFocus
                    placeholder={searchPlaceholder}
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value)
                      setActiveIndex(-1)
                    }}
                    onClear={() => setQuery('')}
                  />
                </Box>
              )}
              <Flex direction="column" maxH="320px" overflowY="auto" pb="xs">
                {isLoading ? (
                  <Flex direction="column" gap="xs" px="sm" py="sm">
                    <Skeleton height="28px" />
                    <Skeleton height="28px" />
                    <Skeleton height="28px" />
                  </Flex>
                ) : filtered.length === 0 ? (
                  <Text px="md" py="md" fontSize="13px" color="ink.muted">
                    {emptyText}
                  </Text>
                ) : (
                  filtered.map((item, index) => (
                    <SwitcherRow
                      key={item.id}
                      item={item}
                      isActive={item.id === current.id}
                      isHighlighted={index === activeIndex}
                      onSelect={() => handleSelect(item)}
                    />
                  ))
                )}
              </Flex>
              {createAction && (
                <>
                  <Divider />
                  {/* Inset like the rows above it, so the panel's foot has the same breathing room as its sides. */}
                  <Box py="6px">
                    <Flex
                      as="button"
                      type="button"
                      align="center"
                      gap="sm"
                      px="md"
                      py="sm"
                      textAlign="left"
                      layerStyle="menuRow"
                      onClick={handleCreate}
                    >
                      {createAction.icon && (
                        <Box color="ink.muted" flexShrink={0}>
                          {createAction.icon}
                        </Box>
                      )}
                      <Flex direction="column" gap="2px" minW={0}>
                        <Text fontSize="13px" fontWeight={500} lineHeight="1.2">
                          {createAction.label}
                        </Text>
                        {createAction.description && (
                          <Text variant="muted" fontSize="11.5px" lineHeight="1.4">
                            {createAction.description}
                          </Text>
                        )}
                      </Flex>
                    </Flex>
                  </Box>
                </>
              )}
            </Flex>
          </PopoverContent>
        </Portal>
      </Popover>
    </Box>
  )
}
