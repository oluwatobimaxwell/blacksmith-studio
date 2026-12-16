import { FileText, Folder } from 'lucide-react'
import { Flex, formatBytes, Text } from '@blacksmith/ui-kit'
import type { CodebaseProbeResult } from '@/api/hooks/projects'

/** One entry at the repository's root: a folder or a file, with a file's size. */
export function ProbeEntryRow({ entry, isLast }: { entry: CodebaseProbeResult['entries'][number]; isLast: boolean }) {
  const Icon = entry.type === 'dir' ? Folder : FileText
  return (
    <Flex
      align="center"
      gap="sm"
      px="md"
      py="sm"
      borderBottom={isLast ? 'none' : '1px solid'}
      borderColor="border.subtle"
    >
      <Icon size={13} aria-hidden />
      <Text fontSize="12.5px" color="ink" variant="mono" flex={1} minW={0} noOfLines={1}>
        {entry.name}
      </Text>
      {entry.type === 'file' && typeof entry.size_bytes === 'number' && (
        <Text fontSize="11px" color="ink.faint" flexShrink={0}>
          {formatBytes(entry.size_bytes)}
        </Text>
      )}
    </Flex>
  )
}
