import { Box } from '@chakra-ui/react'
import { useDocxRender } from './use-docx-render'
import { ViewerSheet } from './viewer-sheet'
import { UNREADABLE_FILE } from './viewer-problem'
import { ViewerSheetStatus } from './viewer-sheet-status'

/** A Word document, page by page, as it was laid out. */
export function WordViewer({ src }: { src: string }) {
  const { containerRef, state } = useDocxRender(src)
  return (
    <ViewerSheet isWide>
      {state.status !== 'ready' && (
        <ViewerSheetStatus problem={state.status === 'error' ? UNREADABLE_FILE : undefined} />
      )}
      <Box
        ref={containerRef}
        display={state.status === 'ready' ? 'block' : 'none'}
        sx={{
          '.docx-wrapper': { bg: 'surface.subtle', p: { base: 'sm', md: 'lg' } },
          '.docx-wrapper > section.docx': { mb: 'lg' },
        }}
      />
    </ViewerSheet>
  )
}
