import { Markdown } from '@blacksmith/ui-kit'
import type { PreviewKind } from '../utils'
import { HtmlPreview } from './html-preview'
import { SvgPreview } from './svg-preview'
import { TablePreview } from './table-preview'

interface FilePreviewProps {
  kind: PreviewKind
  path: string
  content: string
}

/** The file as it reads rather than as it is written. */
export function FilePreview({ kind, path, content }: FilePreviewProps) {
  if (kind === 'markdown') {
    return (
      <Markdown px="sm" py="xs" maxW="760px">
        {content}
      </Markdown>
    )
  }

  if (kind === 'svg') return <SvgPreview path={path} content={content} />
  if (kind === 'table') return <TablePreview content={content} path={path} />
  return <HtmlPreview path={path} content={content} />
}
