import { SettingsCard } from '@blacksmith/ui-kit'
import { IdentitySelect } from '@blacksmith/common/setup-flow'
import type { FocusField } from '../hooks/use-focus-field'

/** The part of the code this person works on here: what their reviews look at most. Their own, whoever owns the
 *  project. */
export function FocusCard({ field }: { field: FocusField }) {
  return (
    <SettingsCard
      title="Your focus"
      description="The part of the code you work on here. Your reviews look at it most, and it is only yours."
    >
      <IdentitySelect
        label="Focus"
        placeholder="Pick one"
        options={field.options}
        value={field.focus}
        onSelect={field.choose}
        isSearchable
      />
    </SettingsCard>
  )
}
