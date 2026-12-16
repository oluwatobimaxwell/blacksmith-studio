import { useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { parseApiError } from '@blacksmith/api'
import { useToast } from '@blacksmith/ui-kit'
import { useFinishConnectorSignIn } from '@/api/hooks/connectors'

const REFUSED = 'The sign-in was cancelled, or the service turned it down. Start it again from where you were.'

/** Back from a connector's sign-in: what the service gave is handed to the backend once, then the page the sign-in
 *  started from opens again, saying so. Why it did not work, when it did not. */
export function useConnectorCallback() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const toast = useToast()
  const finish = useFinishConnectorSignIn()
  const sent = useRef(false)
  const code = params.get('code') ?? ''
  const state = params.get('state') ?? ''

  useEffect(() => {
    if (sent.current || !code || !state) return
    sent.current = true
    finish.mutate(
      { body: { code, state } },
      {
        onSuccess: (done) => {
          toast({ intent: 'success', title: `Signed in to ${done.name}` })
          navigate(done.return_to, { replace: true })
        },
      },
    )
  }, [code, state, finish, navigate, toast])

  const error = !code || !state ? REFUSED : finish.error ? parseApiError(finish.error).message : ''
  return { error, goHome: () => navigate('/', { replace: true }) }
}
