import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { getErrorMessage } from '@blacksmith/api'
import { useDeveloperSignIn, useDeveloperSignInDecision } from '@/api/hooks/apps'
import { signInNotice, signInView, type SignInView } from '../utils/sign-in-view'

/** The CLI's sign-in named by `?code=`, the workspace it is to be approved for, the person's decision, and so what
 *  the page shows. */
export function useDeveloperSignInPage() {
  const [params] = useSearchParams()
  const code = params.get('code') ?? ''
  const signIn = useDeveloperSignIn(code)
  const { approve, deny } = useDeveloperSignInDecision()
  const [chosen, setChosen] = useState('')
  const [decided, setDecided] = useState<'approved' | 'denied' | null>(null)

  const workspaces = signIn.data?.workspaces ?? []
  const workspace = chosen || workspaces[0]?.id || ''
  const decision = approve.error ?? deny.error
  const view: SignInView = decided ?? signInView(code, signIn.isLoading, Boolean(signIn.data))
  const notice = signInNotice(view, view === 'unusable' ? getErrorMessage(signIn.error) : '')

  return {
    view,
    notice,
    signIn: signIn.data,
    workspaces,
    workspace,
    chooseWorkspace: setChosen,
    failed: decision ? getErrorMessage(decision) : '',
    isDeciding: approve.isPending || deny.isPending,
    approve: () => approve.mutate({ path: { code }, body: { workspace } }, { onSuccess: () => setDecided('approved') }),
    deny: () => deny.mutate({ path: { code } }, { onSuccess: () => setDecided('denied') }),
  }
}
