import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { Flex, Heading, Text } from '@blacksmith/ui-kit'
import { useDocumentContext } from '../context'
import { DocumentPresenceFrame } from './document-presence-frame'

interface DocumentSectionProps {
  /** Matches the outline item that points at it. */
  id: string
  title: string
  /** A line under the title on what the section is for. */
  description?: ReactNode
  /** Beside the title, such as a button that adds to the section. */
  action?: ReactNode
  children: ReactNode
}

/** One part of the document: a heading the outline follows, a line on what it is for, and its content. */
export function DocumentSection({ id, title, description, action, children }: DocumentSectionProps) {
  const document = useDocumentContext()
  return (
    <Box as="section" id={id} ref={document?.register(id)} aria-labelledby={`${id}-title`}>
      <DocumentPresenceFrame presence={document?.presence?.sectionId === id ? document.presence : undefined}>
        <Flex align="flex-end" justify="space-between" gap="md" mb="md">
          <Box minW={0}>
            <Heading as="h2" size="lg" fontWeight={600} id={`${id}-title`}>
              {title}
            </Heading>
            {description && (
              <Text fontSize="13px" color="ink.muted" mt="xs">
                {description}
              </Text>
            )}
          </Box>
          {action}
        </Flex>
        <Box display="flex" flexDirection="column" gap="sm">
          {children}
        </Box>
      </DocumentPresenceFrame>
    </Box>
  )
}
