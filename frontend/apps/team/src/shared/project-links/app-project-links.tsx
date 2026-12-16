import type { ReactNode } from 'react'
import { ProjectLinksProvider } from '@blacksmith/common/project-links'
import { useAppProjectLinks } from './use-app-project-links'

/** Hands this app's routes to the shared project surfaces inside it. */
export function AppProjectLinks({ children }: { children: ReactNode }) {
  return <ProjectLinksProvider useLinks={useAppProjectLinks}>{children}</ProjectLinksProvider>
}
