import type { BoxProps } from '@chakra-ui/react'
import type { CodeViewerLanguage } from '../code-viewer'

export interface SourceDiffProps extends BoxProps {
  /** The left side. */
  original: string
  /** The right side. */
  modified: string
  language?: CodeViewerLanguage
  path?: string
}
