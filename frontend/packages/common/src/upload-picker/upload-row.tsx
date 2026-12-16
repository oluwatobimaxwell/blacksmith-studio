import { CircleAlert, FileText, Film, Image as ImageIcon, RotateCcw, X } from 'lucide-react'
import { Box, Center, Flex } from '@chakra-ui/react'
import { formatBytes, IconButton, Progress, Text, Tooltip } from '@blacksmith/ui-kit'
import type { UploadItem } from './types'

interface Props {
  item: UploadItem
  onRetry: () => void
  onRemove: () => void
}

function iconFor(type: string) {
  if (type.startsWith('image/')) return ImageIcon
  if (type.startsWith('video/')) return Film
  return FileText
}

/** One picked file: what it is, how far it has gone, and what went wrong. */
export function UploadRow({ item, onRetry, onRemove }: Props) {
  const Icon = iconFor(item.file.type)
  const failed = item.status === 'failed'

  return (
    <Flex align="center" gap="sm" p="sm" borderRadius="md" bg="surface.paper" minW={0}>
      <Center
        boxSize="32px"
        borderRadius="md"
        bg="surface.raised"
        color={failed ? 'danger' : 'ink.subtle'}
        flexShrink={0}
      >
        {failed ? <CircleAlert size={15} aria-hidden /> : <Icon size={15} aria-hidden />}
      </Center>
      <Flex direction="column" gap="4px" flex={1} minW={0}>
        <Flex align="baseline" gap="xs" minW={0}>
          <Text fontSize="12.5px" color="ink" noOfLines={1} title={item.file.name}>
            {item.file.name}
          </Text>
          <Text fontSize="11px" color="ink.faint" flexShrink={0}>
            {formatBytes(item.file.size)}
          </Text>
        </Flex>
        {failed ? (
          <Text fontSize="11.5px" color="danger" noOfLines={2}>
            {item.error}
          </Text>
        ) : (
          <Box>
            <Progress
              size="xs"
              borderRadius="full"
              value={item.progress * 100}
              aria-label={`${item.file.name}, ${item.status === 'done' ? 'uploaded' : 'uploading'}`}
            />
          </Box>
        )}
      </Flex>
      {failed && (
        <Tooltip label="Try again">
          <IconButton
            size="xs"
            variant="subtle"
            icon={<RotateCcw size={13} />}
            aria-label={`Try ${item.file.name} again`}
            onClick={onRetry}
          />
        </Tooltip>
      )}
      <Tooltip label="Remove">
        <IconButton
          size="xs"
          variant="subtle"
          icon={<X size={13} />}
          aria-label={`Remove ${item.file.name}`}
          onClick={onRemove}
        />
      </Tooltip>
    </Flex>
  )
}
