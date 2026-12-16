import { Box } from '@chakra-ui/react'
import { Flex, Text, Tooltip } from '@blacksmith/ui-kit'
import { ShortcutHint } from '@blacksmith/common/shortcuts'
import type { StudioLauncherItem } from '../../../hooks/use-studio-tabs'

/** One page the studio opens beside the chat, as a quiet line: its mark, its name, how many it holds and its shortcut,
 *  with what it is for on hover; `onPicked` after it opens. */
export function LauncherPageLink({ item, onPicked }: { item: StudioLauncherItem; onPicked?: () => void }) {
  return (
    <Tooltip label={item.hint} placement="bottom-start" openDelay={400}>
      <Flex
        as="button"
        type="button"
        onClick={() => {
          item.onOpen()
          onPicked?.()
        }}
        w="full"
        minW={0}
        align="center"
        gap="sm"
        px="sm"
        py="6px"
        textAlign="left"
        borderRadius="md"
        color="ink.muted"
        transition="background-color 0.12s ease, color 0.12s ease"
        _hover={{ bg: 'surface.raised', color: 'ink' }}
        _focusVisible={{ outline: '2px solid', outlineColor: 'border.focus' }}
      >
        <Box as="span" display="inline-flex" flexShrink={0}>
          {item.icon}
        </Box>
        <Text as="span" fontSize="13.5px" color="inherit" flex={1} minW={0} noOfLines={1}>
          {item.label}
        </Text>
        {item.badge && (
          <Text as="span" fontFamily="mono" fontSize="11.5px" color="ink.faint">
            {item.badge.count}
          </Text>
        )}
        {item.shortcut && <ShortcutHint combo={item.shortcut} />}
      </Flex>
    </Tooltip>
  )
}
