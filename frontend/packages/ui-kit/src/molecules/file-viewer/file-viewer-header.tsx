import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { ExternalLink, FileText } from 'lucide-react'
import { Button, Flex, Text } from '../../atoms'

interface FileViewerHeaderProps {
  name: string
  url: string
  /** Beside the name, such as a badge. */
  meta?: ReactNode
}

/** The viewer's bar: the file's name and what is said about it, and the way to open it in its own tab. Leaves room on
 *  the right for the frame's own buttons. */
export function FileViewerHeader({ name, url, meta }: FileViewerHeaderProps) {
  return (
    <Flex
      align="center"
      gap="md"
      minH="60px"
      pl="lg"
      pr={{ base: '56px', md: '96px' }}
      py="sm"
      borderBottom="1px solid"
      borderColor="border.subtle"
      bg="surface.paper"
      flexShrink={0}
    >
      <Flex
        w="32px"
        h="32px"
        borderRadius="md"
        bg="surface.canvas"
        color="ink.muted"
        align="center"
        justify="center"
        flexShrink={0}
      >
        <FileText size={15} aria-hidden />
      </Flex>
      <Flex align="center" gap="sm" flex={1} minW={0}>
        <Text fontSize="14px" fontWeight={600} color="ink" noOfLines={1}>
          {name}
        </Text>
        {meta && <Box flexShrink={0}>{meta}</Box>}
      </Flex>
      <Button
        as="a"
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        size="sm"
        variant="subtle"
        leftIcon={<ExternalLink size={14} aria-hidden />}
        flexShrink={0}
      >
        Open in new tab
      </Button>
    </Flex>
  )
}
