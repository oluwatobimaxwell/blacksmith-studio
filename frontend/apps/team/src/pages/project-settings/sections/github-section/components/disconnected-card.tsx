import { SettingsCard, Text } from '@blacksmith/ui-kit'
import type { Project } from '@blacksmith/api'
import type { UseGithubStatusResult } from '@/api/hooks/github'
import { useDisconnectedCard } from '../hooks/use-disconnected-card'
import { disconnectCopy } from '../utils'
import { DisconnectedCta } from './disconnected-cta'
import { LinkRepoModal } from './link-repo-modal'

/** The repository card while something stops the team working in it: what, and the one thing that fixes it. */
export function DisconnectedCard({ project, status }: { project: Project; status: UseGithubStatusResult }) {
  const card = useDisconnectedCard(project)
  const copy = disconnectCopy(status.reason)
  return (
    <>
      <SettingsCard
        title={copy.title}
        description={copy.description}
        footer={
          <>
            <Text fontSize="12.5px" color="ink.muted">
              The team cannot work in the repo until this is fixed.
            </Text>
            <DisconnectedCta
              reason={status.reason}
              isDetecting={card.isDetecting}
              onInstall={card.install}
              onOpenLink={card.openLink}
            />
          </>
        }
      />
      <LinkRepoModal
        projectId={project.id}
        currentRepoFullName={project.repo_full_name ?? ''}
        isOpen={card.isLinkOpen}
        onClose={card.closeLink}
      />
    </>
  )
}
