import { ShellSkeleton } from '@ui-kit/organisms'

/**
 * Shown while the auth adapter restores its session, so a reload of a
 * guarded page doesn't flash /login. The app's frame rather than a
 * spinner, so the wait reads as the app arriving instead of stuck.
 */
export function AuthLoadingScreen() {
  return <ShellSkeleton />
}
