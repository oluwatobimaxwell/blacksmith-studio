import type { DragEvent, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Flex, Text, type FlexProps } from '@blacksmith/ui-kit'
import { startDocDrag, type DocRef } from '../../utils'

interface Props {
  /** The doc it opens and drags as. */
  doc: DocRef
  /** Its picture on top: an image, or a mark for what kind of thing it is. */
  picture: ReactNode
  /** The line under the title. */
  subtitle: ReactNode
  /** In code, such as a path in the repository. */
  isSubtitleMono?: boolean
  /** No border or lift: a quiet fill that lightens under the pointer. */
  isFlat?: boolean
}

const FLAT: FlexProps = {
  borderWidth: 0,
  borderRadius: 'md',
  transition: 'background-color 0.12s ease',
  _hover: { bg: 'surface.subtle' },
}

/** A card in the docs grid: a picture on top, then the title and the line under it, shorter on a phone where two sit
 *  side by side. It drags onto a chat, to be asked about. */
export function DocCardFrame({ doc, picture, subtitle, isSubtitleMono = false, isFlat = false }: Props) {
  return (
    <Flex
      as={Link}
      to={doc.to}
      aria-label={doc.title}
      onDragStart={(event: DragEvent) => startDocDrag(event.dataTransfer, doc)}
      direction="column"
      borderWidth="1px"
      borderColor="border.subtle"
      borderRadius="xl"
      overflow="hidden"
      bg="surface.paper"
      transition="border-color 0.14s ease, transform 0.14s ease"
      _hover={{ borderColor: 'border', transform: 'translateY(-1px)' }}
      {...(isFlat && FLAT)}
    >
      <Flex h={{ base: '96px', md: '128px' }} align="center" justify="center" bg="surface.subtle" position="relative">
        {picture}
      </Flex>
      <Flex direction="column" gap="2px" px={{ base: 'sm', md: 'md' }} py="sm">
        <Text as="span" fontSize="13.5px" fontWeight={600} color="ink" noOfLines={1} title={doc.title}>
          {doc.title}
        </Text>
        <Text
          as="span"
          fontFamily={isSubtitleMono ? 'mono' : undefined}
          fontSize={isSubtitleMono ? '11px' : '11.5px'}
          color="ink.faint"
          noOfLines={1}
        >
          {subtitle}
        </Text>
      </Flex>
    </Flex>
  )
}
