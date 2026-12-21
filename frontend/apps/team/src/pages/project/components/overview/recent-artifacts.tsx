import { RecordList } from '@blacksmith/ui-kit'
import type { ProjectDocument } from '@blacksmith/api'
import { FoldingGroup, FoldingGroupLink } from '@blacksmith/common/folding-group'
import { RecentDocRow } from './recent-doc-row'

interface Props {
  docs: ProjectDocument[]
  docsHref: string
  docHref: (doc: ProjectDocument) => string
}

/** The project's artifacts changed most lately, for keeping up with the context the team works from; all of them at the
 *  heading's end. */
export function RecentArtifacts({ docs, docsHref, docHref }: Props) {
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
        renderItem={(doc) => <RecentDocRow doc={doc} href={docHref(doc)} />}
        isOnPage
      />
    </FoldingGroup>
  )
}
