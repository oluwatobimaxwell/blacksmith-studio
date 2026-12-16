import { Box } from '@chakra-ui/react'
import { Flex, Text, Tooltip } from '@blacksmith/ui-kit'
import { ShortcutHint } from '@blacksmith/common/shortcuts'
import type { StudioLauncherItem } from '../../../hooks/use-studio-tabs'

/** One page the studio opens beside the chat, as a slim chip: its mark, its name, and its shortcut or how many it
 *  holds, with what it is for on hover. For a chat with few pages, in one row. */
export function LauncherPageChip({ item }: { item: StudioLauncherItem }) {
  return (
    <Tooltip label={item.hint} placement="bottom" openDelay={400}>
      <Flex
        as="button"
        type="button"
        onClick={item.onOpen}
        align="center"
        gap="sm"
        h="32px"
        px="md"
        borderRadius="full"
        border="1px solid"
        borderColor="border.subtle"
        color="ink.muted"
        transition="border-color 0.14s ease, color 0.14s ease, background-color 0.14s ease"
        _hover={{ borderColor: 'border', color: 'ink', bg: 'surface.raised' }}
        _focusVisible={{ outline: '2px solid', outlineColor: 'border.focus' }}
      >
        <Box as="span" display="inline-flex">
          {item.icon}
        </Box>
        <Text as="span" fontSize="13px" color="inherit" whiteSpace="nowrap">
          {item.label}
        </Text>
        {item.shortcut ? (
          <ShortcutHint combo={item.shortcut} />
        ) : (
          item.badge && (
            <Text as="span" fontFamily="mono" fontSize="11.5px" color="ink.faint">
              {item.badge.count}
            </Text>
          )
        )}
      </Flex>
    </Tooltip>
  )
}
