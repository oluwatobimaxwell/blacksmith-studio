import { GitBranch, Plug } from 'lucide-react'
import { Button } from '@blacksmith/ui-kit'
import { ConnectGithubButton } from '@/shared/components/connect-github-button'

interface Props {
  reason: string
  isDetecting: boolean
  onInstall: () => void
  onOpenLink: () => void
}

/** The one thing that fixes it: connecting GitHub, linking a repo, or installing the reviewer App. */
export function DisconnectedCta({ reason, isDetecting, onInstall, onOpenLink }: Props) {
  if (reason === 'oauth_missing' || reason === 'oauth_revoked') {
    return <ConnectGithubButton label={reason === 'oauth_revoked' ? 'Reconnect GitHub' : undefined} />
  }
  // A repo we can't reach any more gets pointed at one we can, rather than rewinding the whole project to nothing.
  if (reason === 'repo_missing' || reason === 'repo_inaccessible') {
    return (
      <Button variant="primary" size="sm" leftIcon={<GitBranch size={13} />} onClick={onOpenLink}>
        Link a repo
      </Button>
    )
  }
  return (
    <Button
      variant="primary"
      size="sm"
      leftIcon={<Plug size={13} />}
      isLoading={isDetecting}
      loadingText="Detecting…"
      onClick={onInstall}
    >
      {reason === 'app_uninstalled' ? 'Reinstall reviewer App' : 'Install reviewer App'}
    </Button>
  )
}
