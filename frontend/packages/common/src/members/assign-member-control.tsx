import { Button, Flex, SelectField } from '@blacksmith/ui-kit'

export interface AssignCandidate {
  value: string
  label: string
}

export interface AssignMemberControlProps {
  candidates: AssignCandidate[]
  value: string
  onChange: (value: string) => void
  onAssign: () => void
  isAssigning?: boolean
  label?: string
  emptyPlaceholder?: string
}

/**
 * Picker + button pair for assigning someone to a project roster.
 * Presentational — the caller supplies candidates and owns the
 * mutation.
 */
export function AssignMemberControl({
  candidates,
  value,
  onChange,
  onAssign,
  isAssigning,
  label = 'Assign a member',
  emptyPlaceholder = 'Everyone available is already on this project',
}: AssignMemberControlProps) {
  return (
    <Flex gap="sm" align="flex-end">
      <SelectField
        label={label}
        placeholder={candidates.length ? 'Pick a person' : emptyPlaceholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        isDisabled={!candidates.length}
        flex="1"
      >
        {candidates.map((c) => (
          <option key={c.value} value={c.value}>
            {c.label}
          </option>
        ))}
      </SelectField>
      <Button variant="primary" onClick={onAssign} isLoading={isAssigning} isDisabled={!value}>
        Assign
      </Button>
    </Flex>
  )
}
