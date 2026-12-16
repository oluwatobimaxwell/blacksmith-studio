import { lazy, Suspense, type ReactNode } from 'react'
import { ShellSkeleton } from '@blacksmith/ui-kit'
import { AuthProvider } from '@blacksmith/auth'
import { useInstanceBoot } from './use-instance-boot'

const InstanceSetupPage = lazy(() => import('@/pages/instance-setup'))

/** Every address shows the setup wizard while the instance is not set up, and the app, signed in, after. */
export function InstanceGate({ children }: { children: ReactNode }) {
  const boot = useInstanceBoot()
  if (boot.isLoading) return <ShellSkeleton />
  if (boot.needsSetup || !boot.authAdapter) {
    return (
      <Suspense fallback={<ShellSkeleton />}>
        <InstanceSetupPage />
      </Suspense>
    )
  }
  return (
    <AuthProvider adapter={boot.authAdapter} isSignUpInviteOnly={boot.isSignUpInviteOnly}>
      {children}
    </AuthProvider>
  )
}
