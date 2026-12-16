import { Alert, Text } from '@blacksmith/ui-kit'
import type { CheckFinding } from '@blacksmith/api'

/** What a step's test found when it did not pass, and how to fix it. */
export function StepFinding({ finding }: { finding: CheckFinding }) {
  return (
    <Alert intent={finding.status === 'warning' ? 'warning' : 'danger'} title={finding.finding}>
      {finding.fix && (
        <Text variant="mono" fontSize="sm" whiteSpace="pre-wrap">
          {finding.fix}
        </Text>
      )}
    </Alert>
  )
}
