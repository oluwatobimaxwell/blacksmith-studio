/**
 * Drives the GitHub OAuth popup flow, end-to-end:
 *
 *  1. Caller invokes `start()`.
 *  2. We fetch a signed authorize URL from the backend, passing this
 *     app's callback URL so the popup round-trips inside our origin.
 *  3. We open a popup at that URL.
 *  4. The popup hits GitHub, GitHub redirects to `/auth/github/callback`
 *     on this origin, which posts `{ code, state }` to the backend
 *     and broadcasts a `postMessage` of shape
 *     `{ type: 'blacksmith:github-oauth', status }` before closing.
 *  5. We resolve / reject based on that message, or reject when the
 *     popup closes without sending one.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import {
  getErrorMessage,
  githubConnectionRetrieveQueryKey,
  githubConnectionStatusRetrieveQueryKey,
} from '@blacksmith/api'
import { useGithubOauthUrl } from './use-github-oauth-url'

export const GITHUB_OAUTH_MESSAGE = 'blacksmith:github-oauth'
export const GITHUB_CALLBACK_PATH = '/auth/github/callback'

export interface GithubOauthMessage {
  type: typeof GITHUB_OAUTH_MESSAGE
  status: 'success' | 'error'
  message?: string
}

interface UseGithubOAuthPopupResult {
  /** Opens GitHub's sign-in in a popup; how it went shows in `isConnecting` and `errorMessage`. */
  start: () => void
  isConnecting: boolean
  errorMessage: string | null
}

/** This app's full callback URL — used as the OAuth redirect_uri. */
function currentCallbackUrl(): string {
  if (typeof window === 'undefined') return ''
  return `${window.location.origin}${GITHUB_CALLBACK_PATH}`
}

/** `onConnected` runs once GitHub says the connection went through. */
export function useGithubOAuthPopup(onConnected?: () => void): UseGithubOAuthPopupResult {
  const queryClient = useQueryClient()
  const oauthUrl = useGithubOauthUrl()
  const popupRef = useRef<Window | null>(null)
  const pollRef = useRef<number | null>(null)
  const [isConnecting, setIsConnecting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const connected = useRef(onConnected)
  connected.current = onConnected

  const cleanup = useCallback(() => {
    if (pollRef.current !== null) {
      window.clearInterval(pollRef.current)
      pollRef.current = null
    }
    popupRef.current = null
    setIsConnecting(false)
  }, [])

  useEffect(() => {
    function onMessage(event: MessageEvent<unknown>) {
      // Same-origin only — the callback page lives on this app's
      // origin so the popup posts back from the same origin.
      if (event.origin !== window.location.origin) return
      const data = event.data as GithubOauthMessage | null
      if (!data || data.type !== GITHUB_OAUTH_MESSAGE) return
      if (data.status === 'success') {
        queryClient.invalidateQueries({
          queryKey: githubConnectionRetrieveQueryKey(),
        })
        queryClient.invalidateQueries({
          queryKey: githubConnectionStatusRetrieveQueryKey(),
        })
        connected.current?.()
      } else {
        setErrorMessage(data.message ?? 'GitHub connection failed.')
      }
      popupRef.current?.close()
      cleanup()
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [cleanup, queryClient])

  const start = useCallback(() => {
    // Guard against double-clicks while a popup is already in flight:
    // a second click would overwrite `pollRef.current` and leak the
    // previous interval.
    if (popupRef.current && !popupRef.current.closed) {
      popupRef.current.focus()
      return
    }
    setErrorMessage(null)
    setIsConnecting(true)
    const fail = (message: string) => {
      setErrorMessage(message)
      cleanup()
    }
    oauthUrl.mutate(
      { redirect_uri: currentCallbackUrl() },
      {
        onSuccess: ({ authorize_url }) => {
          const popup = window.open(
            authorize_url,
            'blacksmith-github-oauth',
            'width=720,height=820,menubar=no,toolbar=no,location=no,status=no',
          )
          if (!popup) return fail('Popup was blocked. Allow popups and try again.')
          popupRef.current = popup
          // The answer arrives as a message from the popup (above); this only notices it closed without one.
          pollRef.current = window.setInterval(() => {
            if (popup.closed) fail('GitHub window was closed.')
          }, 500)
        },
        onError: (error) => fail(getErrorMessage(error)),
      },
    )
  }, [cleanup, oauthUrl])

  return { start, isConnecting, errorMessage }
}
