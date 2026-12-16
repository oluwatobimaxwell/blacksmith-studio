import { ClipboardList, Gauge, LayoutTemplate, Tags } from 'lucide-react'
import type { ArtifactStarter } from '../../../utils/artifact-starter'

/** The agent's ways to start an empty page. */
export const PAGE_STARTERS: readonly ArtifactStarter[] = [
  { icon: LayoutTemplate, label: 'A landing page', request: 'Make this page a landing page for the project.' },
  { icon: Gauge, label: 'A dashboard', request: 'Make this page a dashboard with key figures, a chart and a table.' },
  { icon: Tags, label: 'A pricing page', request: 'Make this page a pricing page with three plans.' },
  { icon: ClipboardList, label: 'A form', request: 'Make this page a sign-up form with clear labels and checks.' },
]
