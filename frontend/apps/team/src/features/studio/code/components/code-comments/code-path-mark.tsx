import { Folder } from 'lucide-react'
import { Flex } from '@chakra-ui/react'
import { FileIcon } from '@blacksmith/common/codebase-explorer'

interface Props {
  path: string
  isFolder: boolean
}

/** A file's or folder's mark on a card, the codebase explorer's own icon on a quiet tile. */
export function CodePathMark({ path, isFolder }: Props) {
  return (
    <Flex
      align="center"
      justify="center"
      boxSize="40px"
      flexShrink={0}
      borderRadius="md"
      bg="surface.subtle"
      color="ink.muted"
      aria-hidden
    >
      {isFolder ? <Folder size={15} aria-hidden /> : <FileIcon name={path} />}
    </Flex>
  )
}
