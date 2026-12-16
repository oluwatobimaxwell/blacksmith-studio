/** GitHub's return from making the App: the code to trade and the state the wizard sent, when this load is one. */
export function githubReturn(search: string): { code: string; state: string } | null {
  const params = new URLSearchParams(search)
  const code = params.get('code')
  const state = params.get('state')
  return code && state ? { code, state } : null
}

/** The address without GitHub's return, so a reload does not trade the code twice. */
export function forgetGithubReturn(): void {
  window.history.replaceState(null, '', window.location.pathname)
}
