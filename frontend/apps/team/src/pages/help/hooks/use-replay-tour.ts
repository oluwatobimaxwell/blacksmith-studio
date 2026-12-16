import { useNavigate } from 'react-router-dom'
import { toursDestroyMutation, useApiMutation } from '@blacksmith/api'
import { useToast } from '@blacksmith/ui-kit'
import { FIRST_DAY_TOUR } from '@/shared/tour'

/**
 * Show me around, again.
 *
 * Help sits above any project and the tour points at things inside
 * one, so this cannot start it here. It forgets the tour instead and
 * sends them to their projects; opening one plays it from the top,
 * which is the same path a first arrival takes — and the provider,
 * which lives in the project shell, reads the cleared progress when
 * it mounts there.
 */
export function useReplayTour() {
  const navigate = useNavigate()
  const toast = useToast()
  const forget = useApiMutation(toursDestroyMutation())

  return {
    isPending: forget.isPending,
    replay: () => {
      forget.mutate(
        { path: { tour_key: FIRST_DAY_TOUR } },
        {
          onSuccess: () => navigate('/'),
          onError: () =>
            toast({
              intent: 'danger',
              title: "Couldn't restart the walkthrough",
              description: 'Try again in a moment.',
            }),
        },
      )
    },
  }
}
