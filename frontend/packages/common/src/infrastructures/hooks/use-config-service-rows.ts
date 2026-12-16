import { useEffect } from 'react'
import type { UseFormReturn } from 'react-hook-form'
import type { OverridesDraft, ServiceTuning } from '../utils/environment-overrides-draft'
import { sameRows, withServiceRows } from '../utils/config-service-rows'

/** Keeps a row for each service of the Compose file in the form as the file's services load, or another file is
 *  picked, without taking an edit away: what was saved stays the form's starting point, what was changed stays
 *  changed. */
export function useConfigServiceRows(
  form: UseFormReturn<OverridesDraft>,
  names: readonly string[],
  savedRows: readonly ServiceTuning[],
) {
  const { getValues, resetField, setValue } = form
  useEffect(() => {
    const start = withServiceRows(savedRows, names)
    const now = withServiceRows(getValues('services') ?? [], names)
    resetField('services', { defaultValue: start })
    // Set even when unchanged: resetting the field alone does not redraw what watches the form.
    setValue('services', now, { shouldDirty: !sameRows(now, start) })
  }, [names, savedRows, getValues, resetField, setValue])
}
