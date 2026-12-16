import { GithubAuthProvider, GoogleAuthProvider, type AuthProvider } from 'firebase/auth'
import type { SocialProvider } from '../../types'

/** Firebase's provider for a social sign-in we offer, or nothing for one
 *  we do not. */
export function socialAuthProvider(provider: SocialProvider): AuthProvider | undefined {
  if (provider === 'google') return new GoogleAuthProvider()
  // Its email reaches Firebase through the GitHub App's Email addresses
  // (read) permission, private or not.
  if (provider === 'github') return new GithubAuthProvider()
  return undefined
}
