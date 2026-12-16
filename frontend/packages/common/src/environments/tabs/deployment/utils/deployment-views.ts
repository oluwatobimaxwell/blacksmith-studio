import { Activity, Hammer, ScrollText, type LucideIcon } from 'lucide-react'
import type { DeploymentView } from '../hooks/use-deployment-view'

/** The deploy being served: how it runs, what its services print, and how it was built. */
export const DEPLOYMENT_VIEWS: { value: DeploymentView; label: string; icon: LucideIcon }[] = [
  { value: 'runtime', label: 'Runtime', icon: Activity },
  { value: 'logs', label: 'Logs', icon: ScrollText },
  { value: 'build', label: 'Build log', icon: Hammer },
]
