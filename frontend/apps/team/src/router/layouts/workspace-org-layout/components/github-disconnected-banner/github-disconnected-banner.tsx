import { useNavigate } from 'react-router-dom'
import { Button } from '@blacksmith/ui-kit'
import { GithubMark } from '@blacksmith/common'
import { DismissibleBanner } from '@blacksmith/common/banners'
import { useGithubNotice } from '@/router/layouts/components/notices'

/** Full-width strip over the workspace's pages while the caller's GitHub account is not connected. A project's pages
 *  say it as a chip in their bar instead. */
export function GithubDisconnectedBanner() {
  const navigate = useNavigate()
  const notice = useGithubNotice()
  if (!notice) return null

  return (
    <DismissibleBanner
      dismissKey={notice.dismissKey}
      surface="strip"
      variant="neutral"
      icon={<GithubMark size={16} aria-hidden />}
      title={notice.copy.title}
      description={notice.copy.description}
      action={
        <Button variant="ghost" size="sm" onClick={() => navigate(notice.target)}>
          {notice.copy.cta}
        </Button>
      }
    />
  )
}
