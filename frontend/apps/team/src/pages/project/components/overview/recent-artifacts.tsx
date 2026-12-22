import { RecordList } from '@blacksmith/ui-kit'
import type { ProjectDocument } from '@blacksmith/api'
import { DocRow } from '@blacksmith/common/docs-screen'
import { FoldingGroup, FoldingGroupLink } from '@blacksmith/common/folding-group'

interface Props {
  docs: ProjectDocument[]
  docsHref: string
}

/** The project's artifacts changed most lately, a line each as the Artifacts page lists them; all of them at the
 *  heading's end. */
export function RecentArtifacts({ docs, docsHref }: Props) {
  if (docs.length === 0) return null
  return (
    <FoldingGroup
      label="Recent artifacts"
      isOnPage
      action={<FoldingGroupLink to={docsHref}>All artifacts</FoldingGroupLink>}
    >
      <RecordList
        items={docs}
        getItemKey={(doc) => doc.id}
        renderItem={(doc) => <DocRow doc={doc} isOnPage />}
        isFrameless
      />
    </FoldingGroup>
  )
}
