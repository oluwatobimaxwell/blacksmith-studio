import { ChevronRight, Folder } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { FileIcon } from '@blacksmith/common/codebase-explorer'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { PathReference } from '../utils/code-references'
import { splitPath } from '../../utils/split-path'

interface Props {
  item: PathReference
  /** It is the folder being listed, offered whole. */
  isCurrent: boolean
}

/** One file or folder in the file picker: its icon and name, and for a folder a mark that Tab goes into it. */
export function FilePickerRow({ item, isCurrent }: Props) {
  const name = isCurrent ? 'This folder' : splitPath(item.path).name
  return (
    <Flex align="center" gap="sm" w="full" minW={0}>
      <Flex w="16px" justify="center" flexShrink={0} color="ink.muted">
        {item.isFolder ? <Folder size={14} aria-hidden /> : <FileIcon name={item.path} />}
      </Flex>
      <Text fontSize="13px" color="ink" noOfLines={1} minW={0} flex={1}>
        {name}
        {isCurrent && (
          <Text as="span" fontSize="11.5px" fontFamily="mono" color="ink.faint" ml="sm">
            {item.path}/
          </Text>
        )}
      </Text>
      {item.isFolder && !isCurrent && (
        <Box color="ink.faint" flexShrink={0} aria-hidden>
          <ChevronRight size={13} />
        </Box>
      )}
    </Flex>
  )
}
