import type { ReactNode } from 'react'
import { Flex } from '@chakra-ui/react'
import { Text } from '../../atoms'

interface CodeViewerHeaderProps {
  /** A filename, a path, a label. A string is styled as a mono caption; a node is the caller composing its own. */
  label: ReactNode
  /** The controls at its right. */
  children?: ReactNode
}

/**
 * The bar over a file: its name at the left, its controls at the right. `CodeViewer` draws its own with it, and an
 * editor showing the same file draws the same one, so opening the file to edit moves nothing. The controls' row is
 * as tall as the viewer's icon buttons whatever sits in it, so the bar keeps its height when they change.
 */
export function CodeViewerHeader({ label, children }: CodeViewerHeaderProps) {
  return (
    <Flex
      align="center"
      gap="md"
      px="md"
      py="xs"
      borderBottomWidth="1px"
      borderColor="border.subtle"
      // One step off the code, so the chrome reads as the frame around the file rather than as its first line.
      bg="surface.subtle"
      flexShrink={0}
    >
      <Flex flex={1} minW={0} align="center" gap="sm">
        {typeof label === 'string' ? (
          <Text variant="mono" fontSize="xs" color="ink.muted" noOfLines={1}>
            {label}
          </Text>
        ) : (
          label
        )}
      </Flex>
      {children && (
        <Flex gap="xs" flexShrink={0} align="center" minH="32px">
          {children}
        </Flex>
      )}
    </Flex>
  )
}
