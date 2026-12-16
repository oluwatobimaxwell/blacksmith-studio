import { ArrowRight, ListChecks } from 'lucide-react'
import { ChatCard, ChatCardAction, ChatCardRow } from '@blacksmith/ui-kit'
import { QaProgressBar, qaTally } from '@/shared/components/qa-checklist'
import type { StudioQa } from '../../qa/hooks/use-studio-qa'
import { useOpenStudioTab } from '../../screen/hooks/use-open-studio-tab'

/** How the chat's test cases stand, at a glance, and View to open them in their tab beside the chat. */
export function TestCasesSummary({ qa }: { qa: StudioQa }) {
  const openTests = useOpenStudioTab(qa.target, 'tests')
  return (
    <ChatCard
      icon={ListChecks}
      title="Test cases"
      description={qaTally(qa.progress)}
      footer={
        openTests && (
          <ChatCardAction onClick={openTests} rightIcon={<ArrowRight size={12} aria-hidden />}>
            View
          </ChatCardAction>
        )
      }
    >
      <ChatCardRow>
        <QaProgressBar progress={qa.progress} />
      </ChatCardRow>
    </ChatCard>
  )
}
