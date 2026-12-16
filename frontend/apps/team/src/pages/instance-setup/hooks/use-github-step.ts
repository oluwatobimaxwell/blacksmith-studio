import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useFinishGithubApp, useSetupStepValues, useStartGithubApp } from '@/api/hooks/instance'
import { forgetGithubReturn, githubReturn, submitManifest, type GithubAccount } from '../utils'

/** The GitHub step: off to GitHub to make the App, and, on the way back, the App saved and its install page. */
export function useGithubStep(code: string) {
  const values = useSetupStepValues(code, 'github')
  const start = useStartGithubApp(code)
  const finish = useFinishGithubApp(code)
  const [account, setAccount] = useState<GithubAccount>('personal')
  const [organization, setOrganization] = useState('')
  const traded = useRef(false)

  useEffect(() => {
    const returned = githubReturn(window.location.search)
    if (!returned || traded.current) return
    traded.current = true
    forgetGithubReturn()
    finish.mutate({ body: returned })
  }, [finish])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    start.mutate(
      { body: { organization: account === 'organization' ? organization : '' } },
      { onSuccess: (made) => submitManifest(made.post_url, made.manifest) },
    )
  }

  const slug = values.data?.find((row) => row.name === 'GITHUB_APP_SLUG')
  return {
    account,
    setAccount,
    organization,
    setOrganization,
    submit,
    isLeaving: start.isPending || start.isSuccess,
    isReturning: finish.isPending,
    appSlug: slug?.is_set ? slug.value : '',
    installUrl: finish.data?.install_url ?? '',
    error: start.errorMessage ?? finish.errorMessage,
  }
}
