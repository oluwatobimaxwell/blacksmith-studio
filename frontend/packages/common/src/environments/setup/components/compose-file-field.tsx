import { ExternalLink, FileCode2, FolderOpen, X } from 'lucide-react'
import { HStack, VStack } from '@chakra-ui/react'
import { Button, Flex, IconButton, Text } from '@blacksmith/ui-kit'

interface Props {
  /** The path picked, empty for none. */
  path: string
  onBrowse: () => void
  /** The file on GitHub, once there is one. */
  url?: string | null
  error?: string
  /** What an empty field says, such as the file used when none is picked. */
  placeholder?: string
  /** Takes the file off, back to `placeholder`. */
  onClear?: () => void
  /** Its name over it and a line under it; off in a row that already names it. */
  label?: string
  helper?: string
}

/** A Compose file's path in the repository, picked from its tree rather than typed, shown as it was picked. */
export function ComposeFileField({
  path,
  onBrowse,
  url,
  error,
  placeholder = 'No file picked yet',
  onClear,
  label,
  helper,
}: Props) {
  return (
    <VStack align="stretch" spacing="xs">
      {label && (
        <Text fontSize="13px" fontWeight={500} color="ink">
          {label}
        </Text>
      )}
      <HStack spacing="sm" align="center">
        <Flex
          flex={1}
          minW={0}
          align="center"
          gap="sm"
          h="40px"
          px="md"
          borderRadius="md"
          borderWidth="1px"
          borderColor={error ? 'danger' : 'border.subtle'}
          bg="surface.canvas"
          aria-label={label ?? 'Compose file'}
        >
          <FileCode2 size={14} aria-hidden color="var(--chakra-colors-ink-faint)" />
          <Text
            fontFamily="mono"
            fontSize="13px"
            color={path ? 'ink' : 'ink.faint'}
            noOfLines={1}
            title={path || undefined}
            flex={1}
          >
            {path || placeholder}
          </Text>
          {path && onClear && (
            <IconButton
              aria-label="Take this file off"
              size="xs"
              variant="ghost"
              icon={<X size={13} />}
              onClick={onClear}
            />
          )}
        </Flex>
        <Button
          variant="secondary"
          size="md"
          leftIcon={<FolderOpen size={14} aria-hidden />}
          onClick={onBrowse}
          flexShrink={0}
        >
          {path ? 'Change' : 'Browse'}
        </Button>
        {url && (
          <Button
            as="a"
            href={url}
            target="_blank"
            rel="noreferrer"
            variant="subtle"
            size="md"
            leftIcon={<ExternalLink size={14} aria-hidden />}
            flexShrink={0}
          >
            GitHub
          </Button>
        )}
      </HStack>
      {error ? (
        <Text fontSize="12px" color="danger">
          {error}
        </Text>
      ) : (
        helper && (
          <Text fontSize="12px" color="ink.faint">
            {helper}
          </Text>
        )
      )}
    </VStack>
  )
}
