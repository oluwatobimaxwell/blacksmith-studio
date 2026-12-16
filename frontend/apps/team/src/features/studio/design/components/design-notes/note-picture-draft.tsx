import { Box } from '@chakra-ui/react'
import { Pencil, X } from 'lucide-react'
import { Flex, IconButton, Tooltip } from '@blacksmith/ui-kit'
import type { NotePicture } from '../../hooks/use-note-picture'
import { ON_PICTURE } from '../../utils/on-picture'

/** The screenshot on the note being written, small, with drawing on it again and taking it off. */
export function NotePictureDraft({ picture }: { picture: NotePicture }) {
  if (!picture.preview) return null
  return (
    <Flex position="relative" alignSelf="flex-start" role="group">
      <Box
        as="img"
        src={picture.preview}
        alt="Screenshot for this note"
        maxH="96px"
        maxW="full"
        borderRadius="md"
        borderWidth="1px"
        borderColor="border.subtle"
        cursor="pointer"
        onClick={picture.draw}
      />
      {/* Shown on hover, as on a written note's picture: a picked element's picture is small enough to hide under them. */}
      <Flex
        position="absolute"
        top="4px"
        right="4px"
        gap="2px"
        opacity={0}
        transition="opacity 120ms ease"
        _groupHover={{ opacity: 1 }}
        _focusWithin={{ opacity: 1 }}
      >
        <Tooltip label="Draw on it" openDelay={300}>
          <IconButton
            aria-label="Draw on the screenshot"
            icon={<Pencil size={12} aria-hidden />}
            size="xs"
            variant="ghost"
            {...ON_PICTURE}
            onClick={picture.draw}
          />
        </Tooltip>
        <Tooltip label="Take it off" openDelay={300}>
          <IconButton
            aria-label="Remove the screenshot"
            icon={<X size={12} aria-hidden />}
            size="xs"
            variant="ghost"
            {...ON_PICTURE}
            onClick={picture.remove}
          />
        </Tooltip>
      </Flex>
    </Flex>
  )
}
