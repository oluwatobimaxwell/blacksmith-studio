import { Download, Maximize2 } from 'lucide-react'
import { HStack } from '@chakra-ui/react'
import { Button, fileTypeOf, Flex, formatBytes, Text } from '@blacksmith/ui-kit'
import type { ProjectDocument } from '@blacksmith/api'

interface Props {
  doc: ProjectDocument
  onFullScreen: () => void
}

/** Above the file: what it is and how large, and the ways to see it whole or keep a copy. */
export function DocFileToolbar({ doc, onFullScreen }: Props) {
  return (
    <Flex align="center" justify="space-between" gap="md" wrap="wrap">
      <HStack spacing="sm" minW={0}>
        <Text as="span" fontFamily="mono" fontSize="11px" fontWeight={600} letterSpacing="0.08em" color="ink.muted">
          {fileTypeOf(doc.original_name, doc.content_type).label}
        </Text>
        <Text as="span" fontSize="12.5px" color="ink.faint">
          {formatBytes(doc.size)}
        </Text>
      </HStack>
      <HStack spacing="sm">
        <Button
          as="a"
          href={doc.file_url}
          download={doc.original_name}
          target="_blank"
          rel="noopener noreferrer"
          variant="subtle"
          size="sm"
          leftIcon={<Download size={14} aria-hidden />}
        >
          Download
        </Button>
        <Button variant="secondary" size="sm" leftIcon={<Maximize2 size={14} aria-hidden />} onClick={onFullScreen}>
          Full screen
        </Button>
      </HStack>
    </Flex>
  )
}
