import { FileText, X } from 'lucide-react'
import { Flex, formatBytes, IconButton, Text } from '@blacksmith/ui-kit'

interface Props {
  file: File
  onRemove: () => void
  isDisabled?: boolean
}

/** One picked file waiting to go up: its name and size, and the way to take it back out. */
export function PickedFileRow({ file, onRemove, isDisabled = false }: Props) {
  return (
    <Flex as="li" align="center" gap="sm" px="sm" py="xs" borderRadius="md" bg="surface.subtle">
      <Flex color="ink.faint" flexShrink={0}>
        <FileText size={15} aria-hidden />
      </Flex>
      <Text as="span" fontSize="13px" color="ink" flex={1} minW={0} noOfLines={1} title={file.name}>
        {file.name}
      </Text>
      <Text as="span" fontSize="12px" color="ink.faint" flexShrink={0}>
        {formatBytes(file.size)}
      </Text>
      <IconButton
        aria-label={`Remove ${file.name}`}
        icon={<X size={14} aria-hidden />}
        size="xs"
        variant="ghost"
        onClick={onRemove}
        isDisabled={isDisabled}
      />
    </Flex>
  )
}
