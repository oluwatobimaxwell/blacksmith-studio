import { TerminalSquare } from 'lucide-react'
import { Skeleton } from '@blacksmith/ui-kit'
import { StandaloneCard } from '@/shared/components/standalone-card'
import { SignInApproval } from './components/sign-in-approval'
import { SignInNotice } from './components/sign-in-notice'
import { useDeveloperSignInPage } from './hooks/use-developer-sign-in-page'

export default function DeveloperSignInPage() {
  const page = useDeveloperSignInPage()

  return (
    <StandaloneCard icon={TerminalSquare}>
      {page.notice && <SignInNotice title={page.notice.title}>{page.notice.text}</SignInNotice>}
      {page.view === 'loading' && <Skeleton height="240px" w="full" borderRadius="md" />}
      {page.view === 'approve' && page.signIn && (
        <SignInApproval
          signIn={page.signIn}
          workspaces={page.workspaces}
          workspace={page.workspace}
          onChooseWorkspace={page.chooseWorkspace}
          failed={page.failed}
          isDeciding={page.isDeciding}
          onApprove={page.approve}
          onDeny={page.deny}
        />
      )}
    </StandaloneCard>
  )
}
