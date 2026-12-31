import { memo } from 'react'
import { CodeViewer, toCodeViewerLanguage } from '@blacksmith/ui-kit'

interface Props {
  preview: string
  maxH: string
}

/** An option's preview, code or a mockup, in a monospace box as Claude Code shows it. */
export const OptionPreview = memo(function OptionPreview({ preview, maxH }: Props) {
  return <CodeViewer code={preview} language={toCodeViewerLanguage('')} label="Preview" maxH={maxH} borderRadius="md" />
})
