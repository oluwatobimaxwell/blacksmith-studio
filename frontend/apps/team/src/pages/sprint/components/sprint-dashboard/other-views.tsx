import { Box } from '@chakra-ui/react'
import type { CanvasAttachment } from '@blacksmith/api'
import { Flex, Text } from '@blacksmith/ui-kit'

/**
 * The rest of the views, as names under the one on screen.
 *
 * Picking one swaps what is running above rather than opening a second
 * thing — the reader is comparing drawings of the same sprint, and the
 * preview is already the place they are looking.
 */
export function OtherViews({
  attachments,
  selectedId,
  onSelect,
}: {
  attachments: CanvasAttachment[]
  selectedId?: string
  onSelect: (id: string) => void
}) {
  return (
    <Flex gap="xs" mt="sm" wrap="wrap">
      {attachments.map((attachment) => {
        const isActive = attachment.id === selectedId
        return (
          <Box
            key={attachment.id}
            as="button"
            type="button"
            onClick={() => onSelect(attachment.id)}
            px="sm"
            py="4px"
            borderRadius="sm"
            borderWidth="1px"
            borderColor={isActive ? 'accent' : 'border.subtle'}
            bg={isActive ? 'accent.soft' : 'transparent'}
            maxW="240px"
            _hover={{ borderColor: isActive ? 'accent' : 'border' }}
          >
            <Text fontSize="xs" color={isActive ? 'accent.text' : 'ink.muted'} noOfLines={1}>
              {attachment.canvas.title}
            </Text>
          </Box>
        )
      })}
    </Flex>
  )
}
