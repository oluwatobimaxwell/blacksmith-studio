import { useCallback } from 'react'
import { useToast } from '@blacksmith/ui-kit'

/** Copies `value` and says so: `label` names what was copied, `preview` is what the toast shows back, the value itself
 *  unless given. */
export function useCopyWithToast() {
  const toast = useToast()
  return useCallback(
    (value: string, label: string, preview = value) => {
      navigator.clipboard.writeText(value).then(
        () => toast({ intent: 'success', title: `${label} copied`, description: preview }),
        () => toast({ intent: 'danger', title: `Couldn't copy ${label.toLowerCase()}` }),
      )
    },
    [toast],
  )
}
