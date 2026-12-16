import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import type { DocumentPresence } from '../types'
import { DocumentPresenceMarker } from './document-presence-marker'

interface DocumentPresenceFrameProps {
  /** Someone writing here now; absent, the frame is invisible. */
  presence?: DocumentPresence
  children: ReactNode
}

/** A part of the document someone else is writing in: an accent rule down its side and their marker above it, so the
 *  eye goes where the writing is. */
export function DocumentPresenceFrame({ presence, children }: DocumentPresenceFrameProps) {
  return (
    <Box position="relative">
      <Box
        position="absolute"
        top="none"
        bottom="none"
        left={{ base: '-sm', md: '-md' }}
        w="2px"
        borderRadius="full"
        bg="accent"
        opacity={presence ? 1 : 0}
        transition="opacity 200ms ease"
        aria-hidden
      />
      {presence && (
        <Box position="absolute" top="none" right="none" zIndex={1}>
          <DocumentPresenceMarker presence={presence} />
        </Box>
      )}
      {children}
    </Box>
  )
}
