import { useQueryClient, type DefaultError, type UseMutationOptions } from '@tanstack/react-query'
import { useApiMutation, type SprintStudio } from '@blacksmith/api'
import { sprintStudioKey } from './keys'
import { withVariables } from '../utils'

/**
 * A change to the sprint, through one of the generated studio mutations.
 * The server answers with the whole sprint, which replaces the cached one.
 */
export function useStudioMutation<TVariables, TOptions>(
  sprintId: string,
  generated: UseMutationOptions<SprintStudio, DefaultError, TOptions>,
  toOptions: (variables: TVariables) => TOptions,
  onSaved?: () => void,
) {
  const queryClient = useQueryClient()
  return useApiMutation<SprintStudio, TVariables>({
    mutationFn: withVariables(generated, toOptions),
    onSuccess: (snapshot) => {
      queryClient.setQueryData(sprintStudioKey(sprintId), snapshot)
      onSaved?.()
    },
  })
}
