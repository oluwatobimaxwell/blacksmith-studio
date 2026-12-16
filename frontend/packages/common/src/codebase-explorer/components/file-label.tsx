import { Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import { FileIcon } from './file-icon'

/** A file named in a header: its icon and its path, cut short when the path is long. */
export function FileLabel({ path }: { path: string }) {
  return (
    <Flex align="center" gap="sm" minW={0}>
      <Flex as="span" color="ink.faint" flexShrink={0}>
        <FileIcon name={path} />
      </Flex>
      <Text variant="mono" fontSize="12px" color="ink.muted" noOfLines={1}>
        {path}
      </Text>
    </Flex>
  )
}
