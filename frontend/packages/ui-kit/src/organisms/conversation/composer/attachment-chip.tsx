import { Box, HStack } from '@chakra-ui/react'
import { File as FileIcon, X } from 'lucide-react'
import { Text } from '../../../atoms/text'
import type { InternalAttachment } from './types'

interface AttachmentChipProps {
  attachment: InternalAttachment
  onRemove: () => void
}

export function AttachmentChip({ attachment, onRemove }: AttachmentChipProps) {
  const { file, previewUrl } = attachment
  const isImage = previewUrl !== undefined

  return (
    <HStack
      gap="8px"
      bg="surface.canvas"
      border="1px solid"
      borderColor="border.subtle"
      borderRadius="md"
      pl={isImage ? '4px' : '8px'}
      pr="4px"
      py="4px"
      maxW="220px"
    >
      {isImage ? (
        <Box
          as="img"
          src={previewUrl}
          alt={file.name}
          w="24px"
          h="24px"
          borderRadius="sm"
          objectFit="cover"
          flexShrink={0}
        />
      ) : (
        <Box w="22px" h="22px" display="grid" placeItems="center" color="ink.muted" flexShrink={0}>
          <FileIcon size={14} />
        </Box>
      )}
      <Text
        as="span"
        fontSize="12px"
        color="ink"
        flex={1}
        overflow="hidden"
        whiteSpace="nowrap"
        textOverflow="ellipsis"
        title={file.name}
      >
        {file.name}
      </Text>
      <Box
        as="button"
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${file.name}`}
        w="18px"
        h="18px"
        borderRadius="full"
        display="grid"
        placeItems="center"
        bg="transparent"
        color="ink.faint"
        cursor="pointer"
        _hover={{ bg: 'surface.paper', color: 'ink' }}
        flexShrink={0}
      >
        <X size={11} />
      </Box>
    </HStack>
  )
}
