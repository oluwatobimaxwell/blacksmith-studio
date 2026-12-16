import { Box } from '@chakra-ui/react'
import { UntrustedHtmlFrame } from '@blacksmith/ui-kit'
import { PageLoading } from './page-loading'
import { PageCommentLayer } from '../comments/components/page-comment-layer'
import type { PageEditorState } from '../hooks/use-page-editor'
import { ScreenFrame } from '@/shared/components/screen-frame'
import { screenWidthPx } from '@/shared/utils/screen-widths'
import { PageEmpty } from './page-empty'

/** The page running on the screen picked, a desktop filling the view on a web page's own white, its comments pinned over it; its outline while it
 *  first loads, and how to start it while it has nothing in it. */
export function PagePreview({ page }: { page: PageEditorState }) {
  return (
    <Box flex={1} minH={0} display="flex" flexDirection="column">
      {page.isLoading ? (
        <PageLoading />
      ) : !page.isEmpty ? (
        <ScreenFrame widthPx={screenWidthPx(page.viewport)}>
          <UntrustedHtmlFrame
            ref={page.frame.ref}
            onLoad={page.frame.onLoad}
            html={page.running}
            title={page.draft.title || 'The page'}
            flex={1}
            bg="white"
          />
          <PageCommentLayer page={page.comments} agent={page.agent} />
        </ScreenFrame>
      ) : (
        <PageEmpty page={page} />
      )}
    </Box>
  )
}
