import { useState } from 'react'
import { Box, Center } from '@chakra-ui/react'
import { FileQuestion } from 'lucide-react'
import { Flex, Spinner, Text } from '../../atoms'
import { fileKind, pdfSrc } from './utils'

interface FileViewerBodyProps {
  name: string
  url: string
}

/** The file itself, filling the viewer: a PDF in the browser's reader, an image fitted to the space, or a note that it
 *  can only be opened in its own tab. A spinner shows until it has loaded. */
export function FileViewerBody({ name, url }: FileViewerBodyProps) {
  const [isLoaded, setLoaded] = useState(false)
  const kind = fileKind(url)

  if (kind === 'other') {
    return (
      <Center flex={1} bg="surface.canvas" p="xl">
        <Flex direction="column" align="center" gap="sm" textAlign="center" maxW="360px">
          <Box color="ink.faint">
            <FileQuestion size={28} aria-hidden />
          </Box>
          <Text fontWeight={600} color="ink">
            This file can&apos;t be shown here
          </Text>
          <Text variant="muted" fontSize="13px">
            Open it in a new tab to read it.
          </Text>
        </Flex>
      </Center>
    )
  }

  return (
    <Box position="relative" flex={1} minH={0} bg="surface.canvas">
      {!isLoaded && (
        <Center position="absolute" inset={0}>
          <Spinner size="md" />
        </Center>
      )}
      {kind === 'pdf' ? (
        <Box
          as="iframe"
          src={pdfSrc(url)}
          title={name}
          w="full"
          h="full"
          border={0}
          display="block"
          onLoad={() => setLoaded(true)}
        />
      ) : (
        <Center h="full" p="lg" overflow="auto">
          <Box
            as="img"
            src={url}
            alt={name}
            maxW="full"
            maxH="full"
            objectFit="contain"
            borderRadius="md"
            boxShadow="md"
            onLoad={() => setLoaded(true)}
          />
        </Center>
      )}
    </Box>
  )
}
