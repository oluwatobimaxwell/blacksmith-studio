import { useState } from 'react'
import type { Project } from '@blacksmith/api'
import { useToast } from '@blacksmith/ui-kit'
import { useProjectInstallUrl } from '@blacksmith/common/github'
import { useDetectInstallation } from '@/api/hooks/projects'

/** Fixing a repository that is not ready: linking another, or installing the reviewer App, linked at once when it was
 *  installed before and otherwise opened on GitHub. */
export function useDisconnectedCard(project: Project) {
  const detect = useDetectInstallation(project.id)
  const installUrl = useProjectInstallUrl(project.id)
  const toast = useToast()
  const [isLinkOpen, setIsLinkOpen] = useState(false)
  const openInstall = () => window.open(installUrl, '_blank', 'noopener,noreferrer')

  return {
    isLinkOpen,
    openLink: () => setIsLinkOpen(true),
    closeLink: () => setIsLinkOpen(false),
    isDetecting: detect.isPending,
    install: () =>
      detect.mutate(
        { path: { id: project.id } },
        {
          onSuccess: (updated) => {
            if (!updated?.github_installation_id) return openInstall()
            toast({
              intent: 'success',
              title: 'Reviewer App linked',
              description: 'The App was already installed on your account.',
            })
          },
          onError: openInstall,
        },
      ),
  }
}
