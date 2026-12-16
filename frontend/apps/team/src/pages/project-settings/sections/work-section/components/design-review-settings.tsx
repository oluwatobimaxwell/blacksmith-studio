import { TextField } from '@blacksmith/ui-kit'
import type { UseWorkFormResult } from '../hooks'
import { WorkSwitchCard } from './work-switch-card'

/** Whether tickets go through design review: a person looks at how the change looks, after QA, before it closes; and
 *  the site they look at it on. */
export function DesignReviewSettings({ form }: { form: UseWorkFormResult }) {
  return (
    <WorkSwitchCard
      id="design-review-enabled"
      title="Design review"
      description="After QA, a person checks how the change looks and approves it or asks for changes. Tickets that change the UI need it; any ticket can be marked either way."
      isChecked={form.designReviewEnabled}
      onChange={form.setDesignReviewEnabled}
    >
      <TextField
        type="url"
        label="Test environment"
        placeholder="https://staging.example.com"
        helper="The site where the change can be seen, such as your staging site or a dev server. Every ticket's design review opens it in the studio."
        value={form.testEnvironmentUrl}
        error={form.testEnvironmentUrlError}
        onChange={(e) => form.setTestEnvironmentUrl(e.target.value)}
      />
    </WorkSwitchCard>
  )
}
