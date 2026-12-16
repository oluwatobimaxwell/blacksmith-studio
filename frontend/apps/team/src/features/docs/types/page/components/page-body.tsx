import { Box, Center } from '@chakra-ui/react'
import { Alert } from '@blacksmith/ui-kit'
import type { PageEditorState } from '../hooks/use-page-editor'
import { PageCode } from './page-code'
import { PageCodeLoading } from './page-code-loading'
import { PagePreview } from './page-preview'

/** The page running, and its HTML, both kept mounted and one shown: switching keeps the editor's place and the
 *  running page as they were. Neither takes input before the HTML has arrived. */
export function PageBody({ page }: { page: PageEditorState }) {
  if (page.loadError) {
    return (
      <Center flex={1} p="lg">
        <Alert intent="danger">{page.loadError}</Alert>
      </Center>
    )
  }
  return (
    <>
      <Box display={page.tab === 'preview' ? 'flex' : 'none'} flexDirection="column" flex={1} minH={0}>
        <PagePreview page={page} />
      </Box>
      <Box display={page.tab === 'code' ? 'flex' : 'none'} flexDirection="column" flex={1} minH={0}>
        {page.isLoading ? <PageCodeLoading /> : <PageCode page={page} />}
      </Box>
    </>
  )
}
