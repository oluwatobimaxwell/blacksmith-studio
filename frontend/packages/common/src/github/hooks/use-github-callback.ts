import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useConnectGithub } from './use-connect-github'
import { GITHUB_CALLBACK_PATH, GITHUB_OAUTH_MESSAGE } from './use-github-oauth-popup'

export type CallbackStatus = 'pending' | 'success' | 'error'

export interface UseGithubCallbackResult {
  status: CallbackStatus
  message: string
}

/**
 * The codes already sent for exchange, once each.
 *
 * A GitHub code is single-use, and in development every effect runs
 * twice: the page asked for the same code twice, the second request was
 * refused as expired, and whichever landed last is what the reader was
 * told. The first call's answer always arrives (`useApiMutation` tells
 * every call its own), and the second run is the same page, so the
 * answer reaches it without the second asking at all.
 */
const exchanged = new Set<string>()

/**
 * Drives the GitHub OAuth callback popup. Reads `?code` + `?state`
 * from the URL, finishes the handshake with the backend (passing the
 * same redirect_uri the popup was opened with — required by GitHub
 * for strict-match), posts the result back to the opener, then
 * closes itself.
 */
export function useGithubCallback(): UseGithubCallbackResult {
  const [params] = useSearchParams()
  const code = params.get('code')
  const state = params.get('state')
  const oauthError = params.get('error_description') ?? params.get('error') ?? null

  const connect = useConnectGithub()
  const [outcome, setOutcome] = useState<CallbackStatus>('pending')
  const [failure, setFailure] = useState('')

  useEffect(() => {
    if (oauthError || !code || !state) return
    // The token exchange needs the *same* redirect_uri the
    // authorize call used. This page lives at the canonical
    // callback path on this origin, so we can reconstruct it here.
    const redirect_uri = `${window.location.origin}${GITHUB_CALLBACK_PATH}`

    if (exchanged.has(code)) return
    exchanged.add(code)
    connect.mutate(
      { body: { code, state, redirect_uri } },
      {
        onSuccess: () => setOutcome('success'),
        onError: (error) => {
          setFailure(error.message)
          setOutcome('error')
        },
      },
    )
    // connect.mutate is stable; deps deliberately limited to inputs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, state, oauthError])

  const { status, message } = deriveStatus({
    oauthError,
    hasParams: !!code && !!state,
    outcome,
    failure,
  })

  useEffect(() => {
    if (status === 'pending') return
    window.opener?.postMessage(
      {
        type: GITHUB_OAUTH_MESSAGE,
        status,
        message: status === 'error' ? message : undefined,
      },
      window.location.origin,
    )
    const closeDelay = status === 'success' ? 400 : 6000
    const timer = window.setTimeout(() => window.close(), closeDelay)
    return () => window.clearTimeout(timer)
  }, [status, message])

  return { status, message }
}

interface DeriveInput {
  oauthError: string | null
  hasParams: boolean
  outcome: CallbackStatus
  failure: string
}

function deriveStatus({ oauthError, hasParams, outcome, failure }: DeriveInput) {
  if (oauthError) {
    return { status: 'error' as const, message: oauthError }
  }
  if (!hasParams) {
    return {
      status: 'error' as const,
      message: 'Missing OAuth code or state in the callback URL.',
    }
  }
  if (outcome === 'success') {
    return {
      status: 'success' as const,
      message: 'Connected! Closing window…',
    }
  }
  if (outcome === 'error') {
    return { status: 'error' as const, message: failure }
  }
  return {
    status: 'pending' as const,
    message: 'Finishing GitHub connection…',
  }
}
