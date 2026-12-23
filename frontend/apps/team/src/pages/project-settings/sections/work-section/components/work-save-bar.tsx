import { SettingsSaveBar } from '@blacksmith/ui-kit'
import type { WorkSave } from '../hooks'

/** The Work page's one save bar, for whatever it has staged. */
export function WorkSaveBar({ save }: { save: WorkSave }) {
  return (
    <SettingsSaveBar
      isFloating
      isDirty={save.isDirty}
      isValid
      isSubmitting={save.isSubmitting}
      onSave={save.submit}
      onDiscard={save.discard}
    />
  )
}
