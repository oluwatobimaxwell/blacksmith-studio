import { Link as RouterLink } from 'react-router-dom'
import { VStack } from '@chakra-ui/react'
import { Link } from '@blacksmith/ui-kit'
import type { ProjectDocument } from '@blacksmith/api'
import { DashboardCard } from '@/shared/components/dashboard-card'
import { RecentDocRow } from './recent-doc-row'
import { ARTIFACT_WORDS } from '@blacksmith/common/docs-screen'
import { ArtifactsIcon } from '@/features/docs/utils'

interface Props {
  docs: ProjectDocument[]
  docsHref: string
  docHref: (doc: ProjectDocument) => string
}

/** The project's docs changed most lately, for keeping up with the context the team works from. */
export function RecentDocsCard({ docs, docsHref, docHref }: Props) {
  if (docs.length === 0) return null
  return (
    <DashboardCard
      title={`Recently changed ${ARTIFACT_WORDS.docs}`}
      icon={<ArtifactsIcon size={13} strokeWidth={1.75} />}
      action={
        <Link as={RouterLink} to={docsHref} fontSize="12px" color="ink.muted">
          {ARTIFACT_WORDS.Docs}
        </Link>
      }
    >
      <VStack as="ul" align="stretch" spacing={0} listStyleType="none">
        {docs.map((doc) => (
          <RecentDocRow key={doc.id} doc={doc} href={docHref(doc)} />
        ))}
      </VStack>
    </DashboardCard>
  )
}
