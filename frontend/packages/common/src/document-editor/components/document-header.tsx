import type { ReactNode } from 'react'
import { Box, HStack } from '@chakra-ui/react'
import { X } from 'lucide-react'
import { Flex, IconButton, Text, Tooltip } from '@blacksmith/ui-kit'
import type { DocumentSaveState } from '../types'
import { DocumentSaveStatus } from './document-save-status'

/** How tall the header stands, so a panel beside the document can line its own header up with it. */
export const DOCUMENT_HEADER_HEIGHT = '56px'

interface DocumentHeaderProps {
  /** Where the document lives, before its name: "Sprints". */
  eyebrow: string
  /** The document's name as it reads now. */
  name: string
  status?: DocumentSaveState
  /** Beside the actions, such as the outline folded into a menu. */
  tools?: ReactNode
  actions?: ReactNode
  onClose?: () => void
  closeHint?: string
}

/** An editor's title bar: the way out, where the document is and whether it is saved, and what can be done with it. */
export function DocumentHeader({
  eyebrow,
  name,
  status,
  tools,
  actions,
  onClose,
  closeHint = 'Close',
}: DocumentHeaderProps) {
  return (
    <Flex
      as="header"
      align="center"
      justify="space-between"
      wrap={{ base: 'wrap', md: 'nowrap' }}
      columnGap="md"
      rowGap="xs"
      minH={DOCUMENT_HEADER_HEIGHT}
      py={{ base: 'sm', md: 'none' }}
      px={{ base: 'sm', md: 'md' }}
      borderBottom="1px solid"
      borderColor="border.subtle"
      bg="surface.canvas"
      flexShrink={0}
    >
      <Flex align="center" gap="sm" minW={0} flex={{ base: '1 1 100%', md: '0 1 auto' }}>
        {onClose && (
          <Tooltip label={closeHint} placement="bottom-start">
            <IconButton
              aria-label={closeHint}
              icon={<X size={16} />}
              variant="ghost"
              size="sm"
              onClick={onClose}
              color="ink.muted"
            />
          </Tooltip>
        )}
        <Box w="1px" h="20px" bg="border.subtle" display={onClose ? 'block' : 'none'} />
        <Flex as="nav" aria-label="Breadcrumb" align="center" gap="xs" minW={0}>
          <Text fontSize="13px" color="ink.muted" whiteSpace="nowrap" display={{ base: 'none', sm: 'block' }}>
            {eyebrow}
          </Text>
          <Text fontSize="13px" color="ink.faint" display={{ base: 'none', sm: 'block' }} aria-hidden>
            /
          </Text>
          <Text fontSize="13px" fontWeight={600} color="ink" noOfLines={1}>
            {name}
          </Text>
        </Flex>
        {status && <DocumentSaveStatus state={status} />}
      </Flex>
      <HStack
        spacing="sm"
        flexShrink={0}
        ml={{ base: 'auto', md: 'none' }}
        maxW="full"
        overflowX="auto"
        sx={{ '& > *': { flexShrink: 0 } }}
      >
        {tools}
        {actions}
      </HStack>
    </Flex>
  )
}
