/** Off to a service's sign-in page, which sends the browser back to the team app's callback when it is done. */
export function leaveForSignIn(authorizeUrl: string): void {
  window.location.assign(authorizeUrl)
}
