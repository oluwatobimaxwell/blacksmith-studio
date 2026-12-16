import { ListTree, NotebookPen, ScrollText, Users } from 'lucide-react'
import { WRITE_ARTIFACT } from '@/features/studio/composer/utils/skill-commands'
import type { ArtifactStarter } from '../../../utils/artifact-starter'

const write = (what: string) => `${WRITE_ARTIFACT.command} ${what} `

/** The agent's ways to start an empty doc: each begins an ask that runs the artifact writer, for the rest to be said. */
export const DOC_STARTERS: readonly ArtifactStarter[] = [
  { icon: ScrollText, label: 'A spec', request: write('A spec') },
  { icon: ListTree, label: 'An outline', request: write('An outline') },
  { icon: NotebookPen, label: 'A how-to guide', request: write('A how-to guide') },
  { icon: Users, label: 'Meeting notes', request: write('Meeting notes') },
]
