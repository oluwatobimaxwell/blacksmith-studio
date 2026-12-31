import type { CodebaseFileContent } from '@blacksmith/api'
import { imageDataUrl } from '@blacksmith/common/codebase-explorer'

/** An image read from the codebase, as a data URL to draw it by; '' for a file that is not an image's bytes. */
export const dataUrlOf = (file: CodebaseFileContent | undefined): string =>
  file?.encoding === 'base64' ? imageDataUrl(file.media_type ?? 'image/png', file.content) : ''
