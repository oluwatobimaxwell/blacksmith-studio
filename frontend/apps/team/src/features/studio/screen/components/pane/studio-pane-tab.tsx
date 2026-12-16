import { X } from 'lucide-react'
import { Flex, IconButton, Text } from '@blacksmith/ui-kit'
import type { StudioOpenTab } from '../../hooks/use-studio-tabs'
import { ArtifactTypeIcon } from '@blacksmith/common/docs-screen'
import { useTabShows } from '../../hooks/use-tab-shows'
import { useTabDrag } from '../../hooks/use-tab-drag'

/** One tab open beside the chat: its page, or what it shows for a page open in more than one tab (an artifact with its
 *  type's icon), the one open marked,
 *  with its count, and the way to close it, shown while the tab is hovered or focused. */
export function StudioPaneTab({ tab }: { tab: StudioOpenTab }) {
  const shows = useTabShows(tab.copy?.chatId ?? '', tab.copy?.key ?? '')
  const label = shows.title ?? tab.label
  const drag = useTabDrag(tab.key, tab.value === 'step')
  return (
    <Flex
      ref={drag.ref}
      style={drag.style}
      {...drag.handle}
      role="group"
      userSelect="none"
      align="center"
      gap="2px"
      flexShrink={0}
      h="30px"
      pl="sm"
      pr="2px"
      borderRadius="md"
      bg={tab.isActive || drag.isDragging ? 'surface.raised' : 'transparent'}
      boxShadow={drag.isDragging ? 'md' : undefined}
      color={tab.isActive ? 'ink' : 'ink.muted'}
      _hover={{ color: 'ink' }}
    >
      <Flex
        as="button"
        type="button"
        onClick={tab.onOpen}
        aria-current={tab.isActive ? 'page' : undefined}
        align="center"
        gap="xs"
        fontSize="13px"
        fontWeight={500}
      >
        {shows.type ? <ArtifactTypeIcon type={shows.type} size={15} /> : tab.icon}
        <Text as="span" maxW="180px" noOfLines={1}>
          {label}
        </Text>
        {tab.badge && (
          <Text as="span" fontSize="11.5px" color="ink.faint">
            {tab.badge.count}
          </Text>
        )}
      </Flex>
      <IconButton
        onClick={tab.onClose}
        aria-label={`Close ${label}`}
        icon={<X size={13} />}
        variant="ghost"
        size="xs"
        color="ink.faint"
        opacity={0}
        transition="opacity 0.12s ease"
        _groupHover={{ opacity: 1 }}
        _groupFocusWithin={{ opacity: 1 }}
      />
    </Flex>
  )
}
