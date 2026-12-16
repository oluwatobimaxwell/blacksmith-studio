import { getErrorMessage } from '@blacksmith/api'
import { useToast } from '@blacksmith/ui-kit'

/** A server action that did not take, said in a toast: `failed('Could not rename')` gives the `onError` to pass. */
export function useFailureToast() {
  const toast = useToast()
  return (title: string) => (error: Error) => toast({ intent: 'danger', title, description: getErrorMessage(error) })
}
