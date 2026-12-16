import { Flex } from '@blacksmith/ui-kit'
import type { UseWorkFormResult } from '../hooks'
import { DesignReviewSettings } from './design-review-settings'
import { QaSettings } from './qa-settings'
import { WorkSwitchCard } from './work-switch-card'

/**
 * How work on the project is done, a card each: whether tickets can go to AI teammates, whether their work is tested,
 * and whether its design is reviewed. QA and design review only mean something while teammates are on, so they only
 * show then.
 */
export function WorkSettingsForm({ form }: { form: UseWorkFormResult }) {
  return (
    <Flex direction="column" gap="lg">
      <WorkSwitchCard
        id="ai-teammates-enabled"
        title="AI agent"
        description="A ticket can be worked with an agent in its studio, who writes the change on the ticket's branch: an agent writing into your repository."
        isChecked={form.aiTeammatesEnabled}
        onChange={form.setAiTeammatesEnabled}
      />
      {form.aiTeammatesEnabled && (
        <>
          <QaSettings form={form} />
          <DesignReviewSettings form={form} />
        </>
      )}
    </Flex>
  )
}
