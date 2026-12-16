import { Badge, Flex, RadioField, Text } from '@blacksmith/ui-kit'
import { QaPerformedByEnum } from '@blacksmith/api'
import type { UseWorkFormResult } from '../hooks'
import { WorkSwitchCard } from './work-switch-card'

const PERFORMER_OPTIONS = [
  { value: QaPerformedByEnum.OWNER, label: 'Task owner' },
  {
    value: QaPerformedByEnum.AI,
    isDisabled: true,
    label: (
      <Flex as="span" align="center" gap="sm">
        <Text as="span">AI agent</Text>
        <Badge intent="neutral" size="sm">
          Coming soon
        </Badge>
      </Flex>
    ),
  },
]

/** QA on a teammate's ticket, and who runs its test cases. */
export function QaSettings({ form }: { form: UseWorkFormResult }) {
  return (
    <WorkSwitchCard
      id="qa-enabled"
      title="QA"
      description="A QA engineer writes a ticket's test cases when asked from its studio. The ticket only closes once every case has passed."
      isChecked={form.qaEnabled}
      onChange={form.setQaEnabled}
    >
      <RadioField
        label="Who runs the test cases"
        options={PERFORMER_OPTIONS}
        value={form.qaPerformedBy}
        onChange={(value) => form.setQaPerformedBy(value as typeof form.qaPerformedBy)}
      />
    </WorkSwitchCard>
  )
}
