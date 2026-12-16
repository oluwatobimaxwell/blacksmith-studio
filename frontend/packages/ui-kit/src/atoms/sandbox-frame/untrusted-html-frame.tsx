import { forwardRef } from 'react'
import { Box, type BoxProps } from '@chakra-ui/react'
import { UNTRUSTED_DOCUMENT_SANDBOX } from './constants'

export interface UntrustedHtmlFrameProps extends Omit<BoxProps, 'children' | 'title'> {
  /** A complete HTML document, from the repository, a person or an agent. */
  html: string
  /** Accessible name for the frame. */
  title: string
}

/**
 * A complete HTML document shown the way every untrusted document in the product is: `allow-scripts` with no
 * `allow-same-origin`, which forces an opaque origin even in this tab, so the document cannot reach the session,
 * storage or the DOM around it. `srcdoc` rather than a URL for the same reason: a URL would give it a real origin.
 */
export const UntrustedHtmlFrame = forwardRef<HTMLIFrameElement, UntrustedHtmlFrameProps>(function UntrustedHtmlFrame(
  { html, title, ...boxProps },
  ref,
) {
  return (
    <Box
      ref={ref}
      as="iframe"
      srcDoc={html}
      title={title}
      sandbox={UNTRUSTED_DOCUMENT_SANDBOX}
      referrerPolicy="no-referrer"
      w="100%"
      h="full"
      bg="white"
      border="none"
      {...boxProps}
    />
  )
})
