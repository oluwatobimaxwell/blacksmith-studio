import { Globe } from 'lucide-react'
import { Box, Image } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import { useLinkPreview } from '../hooks/use-link-preview'

/** Under a message with a link: the page it points at, in the chat cards' style. The site, the page's title and a line
 *  of what it is about, with its picture small at the end; the whole card opens the page in a new tab. Nothing shows
 *  until the page is read. */
export function LinkPreviewCard({ text }: { text: string }) {
  const preview = useLinkPreview(text)
  if (!preview) return null
  return (
    <Flex
      as="a"
      href={preview.url}
      target="_blank"
      rel="noreferrer"
      align="center"
      gap="md"
      w="fit-content"
      minW="min(100%, 300px)"
      maxW="min(100%, 440px)"
      px="md"
      py="sm"
      borderRadius="lg"
      borderWidth="1px"
      borderColor="border.subtle"
      bg="surface.raised"
      transition="border-color 0.15s ease"
      _hover={{ borderColor: 'border' }}
      _focusVisible={{ outline: '2px solid', outlineColor: 'border.focus' }}
    >
      <Flex direction="column" gap="2px" flex={1} minW={0}>
        <Flex align="center" gap="sm" color="ink.faint">
          <Globe size={13} aria-hidden />
          <Text fontSize="11.5px" color="inherit" noOfLines={1}>
            {preview.site_name}
          </Text>
        </Flex>
        <Text fontSize="13.5px" color="ink" lineHeight="1.5" noOfLines={1} pl="21px">
          {preview.title}
        </Text>
        {preview.description && (
          <Text fontSize="12.5px" color="ink.muted" lineHeight="1.5" noOfLines={2} pl="21px">
            {preview.description}
          </Text>
        )}
      </Flex>
      {preview.image && (
        <Box
          flexShrink={0}
          w="64px"
          h="64px"
          borderRadius="md"
          overflow="hidden"
          borderWidth="1px"
          borderColor="border.subtle"
          bg="surface.subtle"
        >
          <Image
            src={preview.image}
            alt=""
            w="full"
            h="full"
            objectFit="cover"
            loading="lazy"
            referrerPolicy="no-referrer"
          />
        </Box>
      )}
    </Flex>
  )
}
