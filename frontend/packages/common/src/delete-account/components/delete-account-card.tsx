import { Trash2 } from 'lucide-react'
import { Button, SettingsCard, Text } from '@blacksmith/ui-kit'

type DeleteAccountCardProps = { summary: string; graceDays: number; onDelete: () => void }

/** The way out: what deleting does in a line, and the button that starts it. */
export function DeleteAccountCard({ summary, graceDays, onDelete }: DeleteAccountCardProps) {
  return (
    <SettingsCard
      tone="danger"
      title="Delete your account"
      description={`${summary} You have ${graceDays} days to change your mind.`}
      footer={
        <>
          <Text fontSize="12.5px" color="ink.muted">
            Signing in within {graceDays} days keeps your account.
          </Text>
          <Button variant="danger" size="sm" leftIcon={<Trash2 size={14} aria-hidden />} onClick={onDelete}>
            Delete my account
          </Button>
        </>
      }
    />
  )
}
