import { Center } from '@chakra-ui/react'
import { Code2 } from 'lucide-react'
import { Button } from '@blacksmith/ui-kit'
import { DocumentFormatEnum } from '@blacksmith/api'
import { ArtifactEmptyState } from '../../../components/empty/artifact-empty-state'
import type { PageEditorState } from '../hooks/use-page-editor'
import { PAGE_STARTERS } from '../utils/page-starters'

/** A page with no HTML yet: what the agent can make of it, or writing its HTML by hand. */
export function PageEmpty({ page }: { page: PageEditorState }) {
  return (
    <Center flex={1} p="lg">
      <ArtifactEmptyState
        format={DocumentFormatEnum.PAGE}
        title="An empty page"
        description="Describe it to the agent, or start from one of these."
        starters={PAGE_STARTERS}
        state={page.starters}
        action={
          <Button
            variant="subtle"
            size="sm"
            leftIcon={<Code2 size={14} aria-hidden />}
            onClick={() => page.setTab('code')}
          >
            Write the HTML
          </Button>
        }
      />
    </Center>
  )
}
